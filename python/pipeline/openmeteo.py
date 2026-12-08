"""Open-Meteo historical weather (ERA5 reanalysis) -> environmental_observations, monthly per region.

Data: Weather data by Open-Meteo.com (https://open-meteo.com), CC BY 4.0. Reanalysis = modelled, so
the classification is ESTIMATED. One sample point per region (the capital), not an area mean.
"""
from __future__ import annotations
import csv, time
from calendar import monthrange
from collections import defaultdict
from datetime import date
from pathlib import Path
from .provenance import QualityReport, canonical_json, run_import, save_raw

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
# Variable and model names follow the Open-Meteo documentation; humidity and `models=era5` are not
# verified from this sandbox. Units are checked on every response (see check_units).
DAILY_VARS = ["temperature_2m_max", "temperature_2m_min", "temperature_2m_mean",
              "precipitation_sum", "relative_humidity_2m_mean"]
MIN_COVERAGE = 0.9   # a month needs at least 90% of its days, otherwise it is not loaded
POINTS_FILE = Path(__file__).resolve().parents[2] / "data" / "reference" / "region_sample_points.csv"


def read_points(path=POINTS_FILE):
    with open(path, newline="") as f:
        rows = [ln for ln in f if not ln.startswith("#")]
    return list(csv.DictReader(rows))


def fetch_point(lat, lon, start: date, end: date, retries=4):
    import requests
    params = {"latitude": lat, "longitude": lon, "start_date": start.isoformat(), "end_date": end.isoformat(),
              "daily": ",".join(DAILY_VARS), "timezone": "GMT", "models": "era5"}
    for attempt in range(retries):
        r = requests.get(ARCHIVE_URL, params=params, timeout=60)
        if r.status_code == 429:
            time.sleep(2 ** attempt * 5); continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError("Open-Meteo rate limit: gave up after retries")


def check_units(region, payload, report):
    u = payload.get("daily_units", {})
    if u.get("precipitation_sum") != "mm":
        report.error(f"{region}: precipitation unit is {u.get('precipitation_sum')!r}, expected 'mm'")
    for v in ("temperature_2m_mean", "temperature_2m_max", "temperature_2m_min"):
        if u.get(v) != "°C":
            report.error(f"{region}: {v} unit is {u.get(v)!r}, expected '°C'")


def aggregate_monthly(region, payload, report):
    """Daily -> monthly. Rainfall is summed, temperatures and humidity averaged, missing days ignored."""
    check_units(region, payload, report)
    d = payload["daily"]
    buckets = defaultdict(lambda: defaultdict(list))
    ndays = defaultdict(int)
    for i, day in enumerate(d["time"]):
        ym = day[:7]
        ndays[ym] += 1
        for v in DAILY_VARS:
            x = d.get(v, [None] * len(d["time"]))[i]
            if x is not None:
                buckets[ym][v].append(x)
    out = []
    for ym, vals in sorted(buckets.items()):
        report.total += 1
        y, m = int(ym[:4]), int(ym[5:])
        full = monthrange(y, m)[1]
        rain = vals.get("precipitation_sum", [])
        if len(rain) < MIN_COVERAGE * full or len(vals.get("temperature_2m_mean", [])) < MIN_COVERAGE * full:
            report.warn(f"{region} {ym}: {len(rain)}/{full} days of data, month not loaded")
            continue
        if any(x < 0 for x in rain):
            report.error(f"{region} {ym}: negative rainfall"); continue
        hum = vals.get("relative_humidity_2m_mean", [])
        mean = lambda xs: round(sum(xs) / len(xs), 2) if xs else None
        row = {"region": region, "period": ym, "year": y, "month": m,
               "rainfall_mm": round(sum(rain) * full / len(rain), 2),   # scale up if up to 10% of days missing
               "temp_min_c": mean(vals.get("temperature_2m_min", [])),
               "temp_max_c": mean(vals.get("temperature_2m_max", [])),
               "temp_mean_c": mean(vals["temperature_2m_mean"]),
               "humidity_percent": mean(hum)}
        if not (0 <= (row["humidity_percent"] or 0) <= 100) or not (10 <= row["temp_mean_c"] <= 45):
            report.error(f"{region} {ym}: implausible values {row}"); continue
        report.valid += 1
        out.append(row)
    return out


def write(cur, import_id, rows):
    cur.execute("SELECT id FROM data_sources WHERE slug='open-meteo-era5'")
    src = cur.fetchone()[0]
    for r in rows:
        cur.execute(
            """INSERT INTO environmental_observations
                 (source_id, import_id, region_name, period, period_year, period_month, rainfall_mm,
                  temp_min_c, temp_max_c, temp_mean_c, humidity_percent, spatial_resolution, classification)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'ERA5 0.25 degree, one point per region','ESTIMATED')
               ON CONFLICT (source_id, region_name, period) DO UPDATE SET
                 import_id=EXCLUDED.import_id, rainfall_mm=EXCLUDED.rainfall_mm, temp_min_c=EXCLUDED.temp_min_c,
                 temp_max_c=EXCLUDED.temp_max_c, temp_mean_c=EXCLUDED.temp_mean_c,
                 humidity_percent=EXCLUDED.humidity_percent""",
            (src, import_id, r["region"], r["period"], r["year"], r["month"], r["rainfall_mm"],
             r["temp_min_c"], r["temp_max_c"], r["temp_mean_c"], r["humidity_percent"]))
    return len(rows)


def load(conn, payloads: dict[str, dict], start: date, end: date):
    """payloads maps region name -> Open-Meteo JSON response."""
    report, rows = QualityReport(), []
    for region, p in payloads.items():
        rows += aggregate_monthly(region, p, report)
    path, digest = save_raw("open-meteo-era5", canonical_json(payloads))
    return run_import(
        conn, slug="open-meteo-era5", checksum=digest, raw_path=path, report=report,
        dataset=dict(name="Open-Meteo ERA5 daily, regional capitals", version=f"{start}_{end}",
                     source_url="https://open-meteo.com/en/docs/historical-weather-api",
                     license="CC BY 4.0"),
        notes="Weather data by Open-Meteo.com. Existing months are updated in place by a newer import.",
        write_rows=lambda cur, imp: write(cur, imp, rows), period=(start, end))
