"""Tests use FIXTURE payloads shaped like the WHO and Open-Meteo responses. They are not real data
and exist only to exercise parsing, quality checks and provenance. Live calls are not tested here."""
import copy
from datetime import date
import pytest
from pipeline import who, openmeteo, population
from pipeline.provenance import QualityReport

# ---------- WHO ----------
def who_payload(code, name, rows):
    return {"code": code, "meta": [{"IndicatorCode": code, "IndicatorName": name}], "rows": rows}

def who_rows(vals):
    return [{"SpatialDim": "GHA", "TimeDim": y, "NumericValue": v, "Low": v * .8, "High": v * 1.2} for y, v in vals]

def good_who():
    return {"who_estimated_cases": who_payload("X_CASES", "Estimated number of malaria cases",
                                               who_rows([(2020, 1000.0), (2021, 1100.0)])),
            "who_estimated_deaths": who_payload("X_DEATHS", "Estimated number of malaria deaths",
                                                who_rows([(2020, 10.0), (2021, 9.0)]))}

def test_who_loads_as_estimated_with_provenance(conn):
    res = who.load(conn, good_who(), date(2026, 1, 1))
    assert res.status == "completed" and res.rows_written == 4
    with conn.cursor() as cur:
        cur.execute("""SELECT i.code, i.classification, v.value, v.lower_bound, v.upper_bound, v.region_id
                       FROM indicator_values v JOIN indicators i ON i.id=v.indicator_id ORDER BY 1, v.period_start""")
        rows = cur.fetchall()
        assert {r[1] for r in rows} == {"ESTIMATED"} and all(r[5] is None for r in rows)
        cur.execute("SELECT checksum_sha256, pipeline_version, import_status, valid_count FROM data_imports")
        cs, pv, st, vc = cur.fetchone()
    assert len(cs) == 64 and pv and st == "completed" and vc == 4

def test_who_reimport_of_identical_payload_is_a_noop(conn):
    who.load(conn, good_who()); second = who.load(conn, good_who())
    assert second.status == "unchanged" and second.rows_written == 0
    with conn.cursor() as cur:
        cur.execute("SELECT count(*) FROM indicator_values"); assert cur.fetchone()[0] == 4

def test_who_refuses_wrong_indicator_name(conn):
    p = good_who(); p["who_estimated_deaths"]["meta"][0]["IndicatorName"] = "Malaria incidence per 1000"
    res = who.load(conn, p)
    assert res.status == "failed" and any("does not look like" in e for e in res.report.errors)
    with conn.cursor() as cur:
        cur.execute("SELECT count(*) FROM indicator_values"); assert cur.fetchone()[0] == 0
        cur.execute("SELECT import_status FROM data_imports"); assert cur.fetchone()[0] == "failed"

def test_who_duplicate_year_and_negative_are_errors():
    r = QualityReport(); p = who_payload("C", "x", who_rows([(2020, 5.0), (2020, 6.0)]))
    who.parse_rows("who_estimated_cases", p, r); assert any("more than one row" in e for e in r.errors)
    r = QualityReport(); p = who_payload("C", "x", who_rows([(2020, -5.0)]))
    who.parse_rows("who_estimated_cases", p, r); assert r.errors

def test_who_bad_interval_dropped_with_warning():
    r = QualityReport(); p = who_payload("C", "x", [{"SpatialDim": "GHA", "TimeDim": 2020, "NumericValue": 10, "Low": 20, "High": 30}])
    out = who.parse_rows("who_estimated_cases", p, r)
    assert out[0]["lower"] is None and r.warnings and not r.errors

# ---------- Open-Meteo ----------
def om_payload(year=2022, drop_days=0, rain=3.0, units=None):
    days = [f"{year}-{m:02d}-{d:02d}" for m in range(1, 13) for d in range(1, [31,28,31,30,31,30,31,31,30,31,30,31][m-1] + 1)]
    n = len(days)
    daily = {"time": days, "temperature_2m_max": [32.0]*n, "temperature_2m_min": [22.0]*n, "temperature_2m_mean": [27.0]*n,
             "precipitation_sum": [rain]*n, "relative_humidity_2m_mean": [80.0]*n}
    if drop_days:
        for k in daily:
            if k != "time": daily[k][:drop_days] = [None]*drop_days   # first month loses days
    return {"daily": daily, "daily_units": units or {"precipitation_sum": "mm", "temperature_2m_mean": "°C",
            "temperature_2m_max": "°C", "temperature_2m_min": "°C"}}

def test_climate_monthly_aggregation_and_load(conn):
    res = openmeteo.load(conn, {"Ashanti": om_payload(), "Northern": om_payload(rain=1.0)}, date(2022,1,1), date(2022,12,31))
    assert res.status == "completed" and res.rows_written == 24
    with conn.cursor() as cur:
        cur.execute("""SELECT rainfall_mm, temp_mean_c, humidity_percent, classification, region_id IS NOT NULL
                       FROM environmental_observations WHERE region_name='Ashanti' AND period='2022-01'""")
        assert cur.fetchone() == (pytest.approx(93.0), pytest.approx(27.0), pytest.approx(80.0), "ESTIMATED", True)

def test_climate_months_with_too_few_days_are_not_loaded(conn):
    res = openmeteo.load(conn, {"Ashanti": om_payload(drop_days=10)}, date(2022,1,1), date(2022,12,31))
    assert res.rows_written == 11 and any("2022-01" in w for w in res.report.warnings)

def test_climate_wrong_units_fail_import(conn):
    res = openmeteo.load(conn, {"Ashanti": om_payload(units={"precipitation_sum": "inch"})}, date(2022,1,1), date(2022,12,31))
    assert res.status == "failed"
    with conn.cursor() as cur:
        cur.execute("SELECT count(*) FROM environmental_observations"); assert cur.fetchone()[0] == 0

def test_sample_points_cover_all_regions(conn):
    with conn.cursor() as cur:
        cur.execute("SELECT name FROM regions"); regions = {r[0] for r in cur.fetchall()}
    assert {p["region"] for p in openmeteo.read_points()} == regions

# ---------- population ----------
def test_population_loads_regions_and_national_total(conn):
    res = population.load(conn)
    assert res.status == "completed" and res.rows_written == 17
    with conn.cursor() as cur:
        cur.execute("SELECT population, classification FROM population_observations WHERE region_id IS NULL")
        assert cur.fetchone() == (30_832_019, "OBSERVED")

def test_population_total_mismatch_is_rejected(conn, tmp_path):
    f = tmp_path / "p.csv"
    f.write_text(population.DEFAULT_FILE.read_text().replace("Ahafo,564668", "Ahafo,564669"))
    res = population.load(conn, f)
    assert res.status == "failed" and any("sum to" in e for e in res.report.errors)
    with conn.cursor() as cur:
        cur.execute("SELECT count(*) FROM population_observations"); assert cur.fetchone()[0] == 0

def test_population_unknown_region_rejected(conn, tmp_path):
    f = tmp_path / "p.csv"; f.write_text(population.DEFAULT_FILE.read_text().replace("Ahafo,", "Atlantis,"))
    assert population.load(conn, f).status == "failed"
