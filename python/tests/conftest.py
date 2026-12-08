"""Builds a scratch database from the real migrations. Skipped when no local PostgreSQL is available.
Set TEST_PG_ADMIN_URL, e.g. postgresql://postgres@/postgres?host=/tmp&port=5499"""
import os, subprocess, sys
from pathlib import Path
import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "python"))
ADMIN = os.environ.get("TEST_PG_ADMIN_URL", "postgresql://postgres@/postgres?host=/tmp&port=5499")
DB = "pipeline_test"


@pytest.fixture(scope="session")
def dburl(tmp_path_factory):
    psycopg = pytest.importorskip("psycopg")
    try:
        admin = psycopg.connect(ADMIN, autocommit=True)
    except Exception as e:
        pytest.skip(f"no local PostgreSQL: {e}")
    admin.execute(f"DROP DATABASE IF EXISTS {DB}"); admin.execute(f"CREATE DATABASE {DB}")
    url = ADMIN.replace("/postgres?", f"/{DB}?")
    os.environ["RAW_DATA_DIR"] = str(tmp_path_factory.mktemp("raw"))
    for f in ["tests/00_supabase_stub.sql", "schema.sql", "migrations/001_intelligence_schema.sql",
              "migrations/002_security_and_provenance_fixes.sql", "migrations/003_geography_indicators_provenance.sql",
              "migrations/004_real_data_sources.sql"]:
        subprocess.run(["psql", "-q", "-v", "ON_ERROR_STOP=1", url, "-f", str(ROOT / "supabase" / f)],
                       check=True, capture_output=True)
    yield url
    admin.execute(f"DROP DATABASE IF EXISTS {DB} WITH (FORCE)")


@pytest.fixture
def conn(dburl):
    import psycopg
    c = psycopg.connect(dburl)
    with c.cursor() as cur:
        cur.execute("TRUNCATE indicator_values, population_observations, environmental_observations, data_imports CASCADE")
    c.commit()
    yield c
    c.close()
