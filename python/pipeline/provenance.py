"""Import records, checksums and raw-file preservation shared by all loaders."""
from __future__ import annotations
import hashlib, json, os
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from . import PIPELINE_VERSION

RAW_DIR = Path(os.environ.get("RAW_DATA_DIR", Path(__file__).resolve().parents[2] / "data" / "raw"))


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def canonical_json(obj) -> bytes:
    """Stable serialisation so the same payload always gives the same checksum."""
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def save_raw(source_slug: str, payload: bytes, suffix: str = "json") -> tuple[Path, str]:
    """Write the exact bytes we parsed. Returns (path, sha256)."""
    digest = sha256_bytes(payload)
    d = RAW_DIR / source_slug
    d.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    path = d / f"{stamp}_{digest[:12]}.{suffix}"
    path.write_bytes(payload)
    return path, digest


@dataclass
class QualityReport:
    total: int = 0
    valid: int = 0
    warnings: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    def warn(self, msg): self.warnings.append(msg)
    def error(self, msg): self.errors.append(msg)


@dataclass
class ImportResult:
    import_id: str | None
    status: str            # 'completed' | 'unchanged' | 'failed'
    rows_written: int
    report: QualityReport


def source_id(cur, slug: str) -> str:
    cur.execute("SELECT id FROM data_sources WHERE slug = %s", (slug,))
    row = cur.fetchone()
    if not row:
        raise RuntimeError(f"data_sources row '{slug}' missing; apply the migrations first")
    return row[0]


def find_completed_import(cur, src_id, checksum):
    cur.execute("SELECT id FROM data_imports WHERE source_id=%s AND checksum_sha256=%s AND import_status='completed'",
                (src_id, checksum))
    r = cur.fetchone()
    return r[0] if r else None


def begin_import(cur, src_id, dataset_id, checksum, file_path, notes):
    cur.execute(
        """INSERT INTO data_imports (source_id, dataset_id, import_status, file_path, checksum_sha256,
                                     pipeline_version, notes)
           VALUES (%s,%s,'processing',%s,%s,%s,%s) RETURNING id""",
        (src_id, dataset_id, str(file_path), checksum, PIPELINE_VERSION, notes))
    return cur.fetchone()[0]


def finish_import(cur, import_id, status, report: QualityReport, period=(None, None)):
    cur.execute(
        """UPDATE data_imports SET import_status=%s, record_count=%s, valid_count=%s, warning_count=%s,
                  error_count=%s, data_period_start=%s, data_period_end=%s, completed_at=now(),
                  error_log=%s::jsonb WHERE id=%s""",
        (status, report.total, report.valid, len(report.warnings), len(report.errors),
         period[0], period[1],
         json.dumps({"warnings": report.warnings[:200], "errors": report.errors[:200]}), import_id))


def get_or_create_dataset(cur, src_id, name, version, source_url=None, methodology=None, license=None):
    cur.execute(
        """INSERT INTO datasets (source_id, name, version, source_url, methodology, license)
           VALUES (%s,%s,%s,%s,%s,%s)
           ON CONFLICT (source_id, name, version) DO UPDATE SET name = EXCLUDED.name RETURNING id""",
        (src_id, name, version, source_url, methodology, license))
    return cur.fetchone()[0]


def run_import(conn, *, slug, dataset, checksum, raw_path, notes, write_rows, report, period):
    """Common flow: skip identical payloads, log an import, write rows atomically, record outcome.

    write_rows(cur, import_id) -> int is called inside the transaction. If the report has errors
    nothing is written and the import is recorded as failed.
    """
    with conn.cursor() as cur:
        src = source_id(cur, slug)
        ds = get_or_create_dataset(cur, src, **dataset)
        existing = find_completed_import(cur, src, checksum)
        if existing:
            conn.commit()
            return ImportResult(str(existing), "unchanged", 0, report)
        imp = begin_import(cur, src, ds, checksum, raw_path, notes)
    conn.commit()  # the 'processing' row survives a later failure
    try:
        with conn.cursor() as cur:
            if report.errors:
                raise ValueError("; ".join(report.errors[:5]))
            written = write_rows(cur, imp)
            finish_import(cur, imp, "completed", report, period)
        conn.commit()
        return ImportResult(str(imp), "completed", written, report)
    except Exception as exc:
        conn.rollback()
        if not report.errors:
            report.error(f"{type(exc).__name__}: {exc}")
        with conn.cursor() as cur:
            finish_import(cur, imp, "failed", report, period)
        conn.commit()
        return ImportResult(str(imp), "failed", 0, report)
