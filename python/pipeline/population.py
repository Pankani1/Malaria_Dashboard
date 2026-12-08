"""Census regional population CSV -> population_observations (OBSERVED, one census year)."""
from __future__ import annotations
import csv
from datetime import date
from pathlib import Path
from .provenance import QualityReport, run_import, save_raw

DEFAULT_FILE = Path(__file__).resolve().parents[2] / "data" / "reference" / "ghana_phc_2021_regions.csv"
CENSUS_YEAR = 2021
NATIONAL_TOTAL = 30_832_019   # published national total; the regional rows must add up to it


def parse(raw: bytes, report: QualityReport, known_regions: set[str]):
    lines = [ln for ln in raw.decode().splitlines() if not ln.startswith("#")]
    rows, seen = [], set()
    for r in csv.DictReader(lines):
        report.total += 1
        name = r["region"].strip()
        try:
            pop = int(r["population"])
        except ValueError:
            report.error(f"{name}: population {r['population']!r} is not an integer"); continue
        if pop <= 0:
            report.error(f"{name}: population must be positive"); continue
        if name not in known_regions:
            report.error(f"'{name}' is not a region in the regions table"); continue
        if name in seen:
            report.error(f"{name} appears twice"); continue
        seen.add(name); report.valid += 1
        rows.append((name, pop))
    missing = known_regions - seen
    if missing:
        report.error(f"regions missing from the file: {sorted(missing)}")
    total = sum(p for _, p in rows)
    if not missing and total != NATIONAL_TOTAL:
        report.error(f"regions sum to {total:,}, published national total is {NATIONAL_TOTAL:,}")
    return rows


def write(cur, import_id, rows):
    cur.execute("SELECT id FROM countries WHERE iso3='GHA'")
    country = cur.fetchone()[0]
    cur.execute("SELECT name, id FROM regions")
    rid = dict(cur.fetchall())
    for name, pop in rows:
        cur.execute("""INSERT INTO population_observations
                       (import_id, country_id, region_id, year, population, classification)
                       VALUES (%s,%s,%s,%s,%s,'OBSERVED')""", (import_id, country, rid[name], CENSUS_YEAR, pop))
    cur.execute("""INSERT INTO population_observations (import_id, country_id, year, population, classification)
                   VALUES (%s,%s,%s,%s,'OBSERVED')""", (import_id, country, CENSUS_YEAR, sum(p for _, p in rows)))
    return len(rows) + 1


def load(conn, path: Path = DEFAULT_FILE):
    raw = Path(path).read_bytes()
    report = QualityReport()
    with conn.cursor() as cur:
        cur.execute("SELECT name FROM regions")
        known = {r[0] for r in cur.fetchall()}
    conn.commit()
    rows = parse(raw, report, known)
    saved, digest = save_raw("ghana-phc-2021", raw, "csv")
    return run_import(
        conn, slug="ghana-phc-2021", checksum=digest, raw_path=saved, report=report,
        dataset=dict(name="Ghana 2021 PHC regional totals", version="2021"),
        notes=f"File: {Path(path).name}. Values need checking against the GSS publication.",
        write_rows=lambda cur, imp: write(cur, imp, rows),
        period=(date(CENSUS_YEAR, 1, 1), date(CENSUS_YEAR, 12, 31)))
