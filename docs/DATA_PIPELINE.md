# Data pipeline (WHO, climate, population)

Code: `python/pipeline/`. Run from `python/` with `DATABASE_URL` set (Supabase: Project Settings > Database >
connection string; server-side only, never in the browser or committed). Apply migrations 001–004 first.

| Command | Loads | Table | Classification |
|---|---|---|---|
| `python -m pipeline.cli population` | 2021 census regional totals from `data/reference/ghana_phc_2021_regions.csv` | `population_observations` | OBSERVED |
| `python -m pipeline.cli who list-indicators` | prints WHO malaria indicator codes (check before loading) | – | – |
| `python -m pipeline.cli who` | WHO estimated cases and deaths, Ghana, with 95% bounds | `indicator_values` | ESTIMATED |
| `python -m pipeline.cli climate --start 2015-01-01` | ERA5 monthly rainfall/temperature/humidity, one point per region | `environmental_observations` | ESTIMATED (reanalysis) |

Every run: saves the exact raw payload under `data/raw/` (git-ignored), computes a SHA-256, creates a `data_imports`
row (`processing` → `completed`/`failed`) with record, valid, warning and error counts and `pipeline_version`, and writes
rows in one transaction. An identical payload is skipped (`unchanged`). Any quality error fails the whole import.

Quality checks: WHO indicator name must match the expected meaning; one row per year; no negatives; bounds must
bracket the estimate. Climate: units verified, months need ≥90% of days, plausible ranges. Population: known regions,
no duplicates, regions must sum to the published national total 30,832,019.

## Not verified yet (the build environment could not reach these APIs)
- WHO GHO indicator codes `MALARIA_EST_CASES` / `MALARIA_EST_DEATHS` are defaults taken from memory; the loader refuses
  a code whose WHO name does not match, and `list-indicators` shows the real ones. Pass `--cases-code/--deaths-code`.
- Open-Meteo `relative_humidity_2m_mean` and `models=era5` follow the docs but were not called live.
- Population figures were transcribed from a secondary listing: verify against the GSS publication.
- Climate is the regional capital's grid cell, not a regional average.
- Tests use fixtures shaped like the real responses; no live call has been tested.
Attribution required on any page showing climate data: "Weather data by Open-Meteo.com" (CC BY 4.0).
