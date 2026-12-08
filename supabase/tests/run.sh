#!/usr/bin/env bash
# Applies all SQL to a scratch database and runs the security tests.
# Needs a local PostgreSQL superuser with PostGIS available (standard PG* variables).
# Never point this at a Supabase project.
set -euo pipefail
cd "$(dirname "$0")/.."
DB=malaria_rls_test
dropdb --if-exists "$DB"; createdb "$DB"
run() { psql -q -v ON_ERROR_STOP=1 -d "$DB" "$@" >/dev/null; }
run -f tests/00_supabase_stub.sql
run -f schema.sql
run --single-transaction -f migrations/001_intelligence_schema.sql
run --single-transaction -f migrations/002_security_and_provenance_fixes.sql
run --single-transaction -f migrations/002_security_and_provenance_fixes.sql   # re-run must work
run --single-transaction -f migrations/003_geography_indicators_provenance.sql
run --single-transaction -f migrations/003_geography_indicators_provenance.sql   # re-run must work
psql -v ON_ERROR_STOP=1 -d "$DB" -f tests/01_security_test.sql
psql -v ON_ERROR_STOP=1 -d "$DB" -f tests/02_schema_test.sql
dropdb "$DB"
