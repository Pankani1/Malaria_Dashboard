"""WHO Global Health Observatory (GHO) OData loader: modelled malaria estimates for Ghana.

Classification: ESTIMATED. Loaded into indicator_values, never into malaria_observations.
Ghana's own reported counts (OBSERVED) are a different indicator and a different source.
"""
from __future__ import annotations
import json
from datetime import date
from .provenance import QualityReport, canonical_json, run_import, save_raw, sha256_bytes

GHO_BASE = "https://ghoapi.azureedge.net/api"
COUNTRY = "GHA"

# UNVERIFIED defaults: the sandbox this was written in could not reach the GHO API.
# `pipeline who list-indicators` prints the real codes; override with --cases-code/--deaths-code.
# validate_indicator_meta() refuses to load a code whose WHO name does not match.
DEFAULT_CODES = {"who_estimated_cases": "MALARIA_EST_CASES", "who_estimated_deaths": "MALARIA_EST_DEATHS"}
NAME_MUST_CONTAIN = {"who_estimated_cases": ("malaria", "estimated", "cases"),
                     "who_estimated_deaths": ("malaria", "estimated", "deaths")}


def _get(url, params=None):
    import requests
    r = requests.get(url, params=params, timeout=60)
    r.raise_for_status()
    return r.json()


def list_malaria_indicators():
    data = _get(f"{GHO_BASE}/Indicator", {"$filter": "contains(IndicatorName,'alaria')"})
    return [(v["IndicatorCode"], v["IndicatorName"]) for v in data.get("value", [])]


def fetch_indicator(code: str) -> dict:
    meta = _get(f"{GHO_BASE}/Indicator", {"$filter": f"IndicatorCode eq '{code}'"}).get("value", [])
    rows = _get(f"{GHO_BASE}/{code}", {"$filter": f"SpatialDim eq '{COUNTRY}'"}).get("value", [])
    return {"code": code, "meta": meta, "rows": rows}


def validate_indicator_meta(our_code: str, payload: dict, report: QualityReport):
    names = [m.get("IndicatorName", "") for m in payload["meta"]]
    if not names:
        report.error(f"WHO has no indicator with code {payload['code']}")
        return
    low = names[0].lower()
    missing = [w for w in NAME_MUST_CONTAIN[our_code] if w not in low]
    if missing:
        report.error(f"WHO indicator {payload['code']} is named '{names[0]}', which does not look like "
                     f"{our_code} (missing {missing}); not loading it")


def parse_rows(our_code: str, payload: dict, report: QualityReport) -> list[dict]:
    out, seen = [], set()
    for r in payload["rows"]:
        report.total += 1
        if r.get("SpatialDim") != COUNTRY:
            report.warn(f"{our_code}: skipped row for {r.get('SpatialDim')}")
            continue
        try:
            year = int(r["TimeDim"])
        except (KeyError, TypeError, ValueError):
            report.error(f"{our_code}: row without a usable year: {r!r}"[:300]); continue
        val = r.get("NumericValue")
        if val is None:
            report.warn(f"{our_code} {year}: no numeric value, skipped"); continue
        val, lo, hi = float(val), r.get("Low"), r.get("High")
        lo = None if lo is None else float(lo)
        hi = None if hi is None else float(hi)
        if val < 0:
            report.error(f"{our_code} {year}: negative value {val}"); continue
        if lo is not None and lo > val or hi is not None and hi < val:
            report.warn(f"{our_code} {year}: uncertainty interval does not contain the estimate; bounds dropped")
            lo = hi = None
        if year in seen:  # extra dimensions (sex, age) would make this ambiguous
            report.error(f"{our_code} {year}: more than one row for the year; check the indicator's dimensions")
            continue
        seen.add(year)
        report.valid += 1
        out.append({"indicator": our_code, "year": year, "value": val, "lower": lo, "upper": hi})
    if not out:
        report.error(f"{our_code}: no usable rows")
    return out


def write(cur, import_id, rows) -> int:
    cur.execute("SELECT id FROM countries WHERE iso3=%s", (COUNTRY,))
    country = cur.fetchone()[0]
    cur.execute("SELECT code, id FROM indicators WHERE code = ANY(%s)", (list(DEFAULT_CODES),))
    ind = dict(cur.fetchall())
    n = 0
    for r in rows:
        cur.execute(
            """INSERT INTO indicator_values (indicator_id, import_id, country_id, period_start, period_end,
                                             value, lower_bound, upper_bound, quality_status)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,'valid')""",
            (ind[r["indicator"]], import_id, country, date(r["year"], 1, 1), date(r["year"], 12, 31),
             r["value"], r["lower"], r["upper"]))
        n += 1
    return n


def load(conn, payloads: dict[str, dict], retrieved: date | None = None):
    """payloads maps our indicator code -> {code, meta, rows} (from fetch_indicator or a fixture)."""
    report = QualityReport()
    rows = []
    for our_code, p in payloads.items():
        validate_indicator_meta(our_code, p, report)
        rows += parse_rows(our_code, p, report)
    raw = canonical_json(payloads)
    path, digest = save_raw("who-world-malaria-report", raw)
    years = [r["year"] for r in rows]
    retrieved = retrieved or date.today()
    return run_import(
        conn, slug="who-world-malaria-report", checksum=digest, raw_path=path, report=report,
        dataset=dict(name="WHO GHO estimated malaria cases and deaths, Ghana", version=f"gho-{retrieved.isoformat()}",
                     source_url="https://www.who.int/data/gho/data/themes/malaria"),
        notes="Indicator codes: " + ", ".join(f"{k}={v['code']}" for k, v in payloads.items()),
        write_rows=lambda cur, imp: write(cur, imp, rows),
        period=(date(min(years), 1, 1), date(max(years), 12, 31)) if years else (None, None))
