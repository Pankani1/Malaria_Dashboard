# Data dictionary

Defined in `supabase/schema.sql` and `supabase/migrations/`. "Public" means readable without signing in; only staff or the service role can write.

| Table | One row is | Access |
|---|---|---|
| `countries`, `regions`, `districts`, `health_facilities` | A place. Districts and facilities are empty | Public |
| `data_sources` | A provider of data | Public (active) |
| `datasets` | A named, versioned dataset from a source | Public |
| `data_imports` | One load of a dataset: file, checksum, counts, errors | Staff |
| `import_provenance` (view) | The publishable part of a completed import | Public |
| `indicators` | A measure with a unit and one classification | Public |
| `indicator_values` | One value for an indicator, place, period and import | Public unless invalid |
| `population_observations` | Population of a place in a year (census or projection) | Public |
| `malaria_observations` | Monthly surveillance counts (wide format) | Public unless invalid |
| `environmental_observations` | Monthly rainfall (mm), temperature (°C), humidity (%), NDVI | Public |
| `model_runs`, `model_metrics`, `predictions` | A fitted model, its scores and forecasts | Public |
| `anomalies` | A statistical signal, not an outbreak declaration | Public |
| `alerts` | Follow-up on a signal | Staff |
| `profiles` | A user's role | Own row |
| `case_reports`, `alert_logs`, `diagnosis_logs`, `patient_risk_logs`, `drug_stocks`, `interventions` | Original record tables | Staff |

Storage buckets, all private: `raw-data`, `geospatial`, `model-artifacts`, `documents`.

## Not yet connected
The app and pipeline do not write to or read from the tables added in 003.
`types/database.ts` does not describe them yet.
