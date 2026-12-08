"""python -m pipeline.cli <who|climate|population|who list-indicators> ..."""
from __future__ import annotations
import argparse, time
from datetime import date, timedelta
from . import who, openmeteo, population
from .db import connect


def show(res):
    print(f"{res.status}: import {res.import_id}, rows written {res.rows_written}, "
          f"valid {res.report.valid}/{res.report.total}, warnings {len(res.report.warnings)}, "
          f"errors {len(res.report.errors)}")
    for m in res.report.errors[:10]: print("  ERROR  ", m)
    for m in res.report.warnings[:10]: print("  warning", m)
    return 0 if res.status != "failed" else 1


def main(argv=None):
    ap = argparse.ArgumentParser(prog="pipeline")
    sub = ap.add_subparsers(dest="cmd", required=True)
    w = sub.add_parser("who"); w.add_argument("action", nargs="?", default="load", choices=["load", "list-indicators"])
    w.add_argument("--cases-code", default=who.DEFAULT_CODES["who_estimated_cases"])
    w.add_argument("--deaths-code", default=who.DEFAULT_CODES["who_estimated_deaths"])
    c = sub.add_parser("climate")
    c.add_argument("--start", default="2015-01-01"); c.add_argument("--end", default=None)
    sub.add_parser("population").add_argument("--file", default=str(population.DEFAULT_FILE))
    a = ap.parse_args(argv)

    if a.cmd == "who" and a.action == "list-indicators":
        for code, name in who.list_malaria_indicators(): print(f"{code}\t{name}")
        return 0
    conn = connect()
    if a.cmd == "who":
        payloads = {"who_estimated_cases": who.fetch_indicator(a.cases_code),
                    "who_estimated_deaths": who.fetch_indicator(a.deaths_code)}
        return show(who.load(conn, payloads))
    if a.cmd == "climate":
        start = date.fromisoformat(a.start)
        # default: last day of the previous month, so only complete months are loaded
        end = date.fromisoformat(a.end) if a.end else date.today().replace(day=1) - timedelta(days=1)
        payloads = {}
        for p in openmeteo.read_points():
            payloads[p["region"]] = openmeteo.fetch_point(float(p["latitude"]), float(p["longitude"]), start, end)
            time.sleep(1)
        return show(openmeteo.load(conn, payloads, start, end))
    if a.cmd == "population":
        return show(population.load(conn, a.file))


if __name__ == "__main__":
    raise SystemExit(main())
