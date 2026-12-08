-- ============================================================
-- Ghana Malaria Intelligence Dashboard
-- Migration: 001_intelligence_schema.sql
--
-- INSTRUCTIONS:
--   Run in Supabase Dashboard SQL Editor:
--   https://supabase.com/dashboard/project/zsstgwvgxdvbfdzuunmk/editor
--
-- This migration:
--   1. Enables PostGIS extension
--   2. Adds all intelligence platform tables
--   3. Adds indexes
--   4. Seeds data sources registry
--   5. Seeds Ghana regions reference data
--   6. Sets up Row Level Security policies
-- ============================================================

-- ─── Enable Extensions ───────────────────────────────────────────────────────
-- PostGIS for geographic spatial queries
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Profiles ────────────────────────────────────────────────────────────────
-- Extends auth.users with application-specific role and profile data.
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'public' CHECK (role IN ('public', 'analyst', 'admin')),
  organization TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─── Data Sources Registry ───────────────────────────────────────────────────
-- Every data value must be traceable to a source.
CREATE TABLE IF NOT EXISTS data_sources (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,        -- machine-readable identifier e.g. "ghs-surveillance"
  name TEXT NOT NULL,               -- human-readable name
  organization TEXT NOT NULL,
  data_type TEXT NOT NULL CHECK (data_type IN ('OBSERVED', 'ESTIMATED', 'CALCULATED', 'PREDICTED')),
  geographic_level TEXT NOT NULL,   -- "National" | "Regional" | "District" | "Facility"
  temporal_resolution TEXT NOT NULL,-- "Monthly" | "Annual" | "Weekly"
  geographic_coverage TEXT NOT NULL,-- "Ghana" | "Sub-Saharan Africa" etc.
  time_period_start DATE,
  time_period_end DATE,
  source_url TEXT,
  api_url TEXT,
  methodology TEXT,
  license TEXT,
  limitations TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Data Import Audit Log ───────────────────────────────────────────────────
-- Every import must be logged for reproducibility.
CREATE TABLE IF NOT EXISTS data_imports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  source_id UUID NOT NULL REFERENCES data_sources(id),
  import_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (import_status IN ('pending', 'processing', 'completed', 'failed')),
  file_path TEXT,
  record_count INTEGER,
  valid_count INTEGER,
  warning_count INTEGER,
  error_count INTEGER,
  retrieval_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data_period_start DATE,
  data_period_end DATE,
  notes TEXT,
  error_log JSONB,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ─── Geographic Reference: Regions ──────────────────────────────────────────
-- Ghana 16 administrative regions.
-- geometry column added for PostGIS when GeoJSON boundaries are loaded.
CREATE TABLE IF NOT EXISTS regions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  code TEXT UNIQUE NOT NULL,
  capital TEXT,
  population_2021 INTEGER,
  area_km2 NUMERIC(10, 2),
  zone TEXT CHECK (zone IN ('Northern', 'Southern', 'Middle')),
  geometry GEOMETRY(MULTIPOLYGON, 4326),  -- PostGIS boundary polygon
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Malaria Observations ────────────────────────────────────────────────────
-- Unified table for all malaria surveillance/reported/estimated data.
-- NEVER mix OBSERVED and ESTIMATED rows — use classification column.
CREATE TABLE IF NOT EXISTS malaria_observations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  source_id UUID NOT NULL REFERENCES data_sources(id),
  import_id UUID REFERENCES data_imports(id),
  region_name TEXT NOT NULL,
  period TEXT NOT NULL,            -- "YYYY-MM"
  period_year INTEGER NOT NULL,
  period_month INTEGER NOT NULL CHECK (period_month BETWEEN 1 AND 12),

  -- Case counts (nullable — store only what the source provides)
  reported_cases INTEGER,
  confirmed_cases INTEGER,
  suspected_cases INTEGER,
  tested_cases INTEGER,
  malaria_deaths INTEGER,
  admissions INTEGER,

  -- Denominator
  population INTEGER,

  -- Stratification (optional)
  age_group TEXT,                  -- "under_5" | "5_to_14" | "over_15" | "all"
  sex TEXT CHECK (sex IN ('male', 'female', 'all')),
  parasite_species TEXT,           -- "P.falciparum" | "P.vivax" | "mixed" | "unspecified"
  reporting_completeness NUMERIC(5, 2), -- 0.0 to 100.0

  -- Provenance
  classification TEXT NOT NULL CHECK (classification IN ('OBSERVED', 'ESTIMATED', 'CALCULATED', 'PREDICTED')),
  quality_status TEXT NOT NULL DEFAULT 'valid'
    CHECK (quality_status IN ('valid', 'warning', 'invalid', 'missing', 'estimated')),
  quality_notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Uniqueness: one row per source + region + period + classification + age_group
  UNIQUE (source_id, region_name, period, classification, age_group, sex)
);

-- ─── Environmental Observations ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS environmental_observations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  source_id UUID NOT NULL REFERENCES data_sources(id),
  import_id UUID REFERENCES data_imports(id),
  region_name TEXT,               -- NULL = national
  period TEXT NOT NULL,           -- "YYYY-MM"
  period_year INTEGER NOT NULL,
  period_month INTEGER NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  rainfall_mm NUMERIC(8, 2),
  temp_min_c NUMERIC(6, 2),
  temp_max_c NUMERIC(6, 2),
  temp_mean_c NUMERIC(6, 2),
  humidity_percent NUMERIC(5, 2),
  ndvi NUMERIC(6, 4),             -- -1.0 to 1.0
  spatial_resolution TEXT,        -- e.g. "0.25°×0.25°"
  classification TEXT NOT NULL DEFAULT 'OBSERVED'
    CHECK (classification IN ('OBSERVED', 'ESTIMATED', 'CALCULATED', 'PREDICTED')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (source_id, region_name, period)
);

-- ─── ML Model Runs ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS model_runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_type TEXT NOT NULL,        -- "GradientBoosting" | "SARIMA" | "SeasonalNaive" etc.
  model_name TEXT NOT NULL,
  dataset_version TEXT NOT NULL,   -- e.g. "ghana_malaria_monthly_v1"
  training_period_start DATE NOT NULL,
  training_period_end DATE NOT NULL,
  features TEXT[] NOT NULL DEFAULT '{}',
  hyperparameters JSONB NOT NULL DEFAULT '{}',
  metrics JSONB NOT NULL DEFAULT '{}', -- { r2, mae, rmse, mape }
  is_active BOOLEAN DEFAULT FALSE,  -- only one model per type should be active
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Predictions ─────────────────────────────────────────────────────────────
-- ML forecast outputs. Always linked to a model_run.
CREATE TABLE IF NOT EXISTS predictions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_run_id UUID NOT NULL REFERENCES model_runs(id),
  region_name TEXT NOT NULL,
  period TEXT NOT NULL,            -- forecast period "YYYY-MM"
  predicted_cases INTEGER NOT NULL,
  lower_bound INTEGER,
  upper_bound INTEGER,
  risk_level TEXT CHECK (risk_level IN ('Low', 'Moderate', 'High', 'Severe')),
  classification TEXT NOT NULL DEFAULT 'PREDICTED',
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (model_run_id, region_name, period)
);

-- ─── Anomaly Detection ───────────────────────────────────────────────────────
-- Statistical anomalies in surveillance data.
-- Language: "potential anomaly detected" — NOT "outbreak declared"
CREATE TABLE IF NOT EXISTS anomalies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  region_name TEXT NOT NULL,
  period TEXT NOT NULL,
  observed_cases INTEGER NOT NULL,
  expected_cases INTEGER NOT NULL,
  z_score NUMERIC(6, 3),
  deviation_percent NUMERIC(8, 2),
  method TEXT NOT NULL,            -- "z_score" | "rolling_mean" | "seasonal_baseline"
  severity TEXT NOT NULL CHECK (severity IN ('minor', 'moderate', 'major')),
  description TEXT NOT NULL,       -- Must use "potential anomaly" language
  is_confirmed BOOLEAN DEFAULT FALSE,
  confirmed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Indexes ─────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_malaria_obs_region ON malaria_observations(region_name);
CREATE INDEX IF NOT EXISTS idx_malaria_obs_period ON malaria_observations(period DESC);
CREATE INDEX IF NOT EXISTS idx_malaria_obs_year ON malaria_observations(period_year);
CREATE INDEX IF NOT EXISTS idx_malaria_obs_source ON malaria_observations(source_id);
CREATE INDEX IF NOT EXISTS idx_malaria_obs_classification ON malaria_observations(classification);
CREATE INDEX IF NOT EXISTS idx_malaria_obs_region_period ON malaria_observations(region_name, period);

CREATE INDEX IF NOT EXISTS idx_env_obs_region ON environmental_observations(region_name);
CREATE INDEX IF NOT EXISTS idx_env_obs_period ON environmental_observations(period DESC);
CREATE INDEX IF NOT EXISTS idx_env_obs_source ON environmental_observations(source_id);

CREATE INDEX IF NOT EXISTS idx_predictions_region ON predictions(region_name);
CREATE INDEX IF NOT EXISTS idx_predictions_period ON predictions(period);
CREATE INDEX IF NOT EXISTS idx_predictions_model ON predictions(model_run_id);

CREATE INDEX IF NOT EXISTS idx_anomalies_region ON anomalies(region_name);
CREATE INDEX IF NOT EXISTS idx_anomalies_period ON anomalies(period DESC);

CREATE INDEX IF NOT EXISTS idx_data_imports_source ON data_imports(source_id);
CREATE INDEX IF NOT EXISTS idx_data_imports_status ON data_imports(import_status);

-- PostGIS spatial index on region boundaries
CREATE INDEX IF NOT EXISTS idx_regions_geometry ON regions USING GIST(geometry);

-- ─── Row Level Security ──────────────────────────────────────────────────────
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE malaria_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE environmental_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE model_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE anomalies ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only read/update their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Data sources: public read, admin write
CREATE POLICY "Public can read data sources"
  ON data_sources FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

CREATE POLICY "Admins can manage data sources"
  ON data_sources FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'analyst')
    )
  );

-- Regions: public read
CREATE POLICY "Public can read regions"
  ON regions FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Malaria observations: public read (OBSERVED/ESTIMATED), admin write
CREATE POLICY "Public can read malaria observations"
  ON malaria_observations FOR SELECT
  TO anon, authenticated
  USING (quality_status != 'invalid');

CREATE POLICY "Admins can write malaria observations"
  ON malaria_observations FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'analyst')
    )
  );

-- Environmental observations: public read
CREATE POLICY "Public can read environmental data"
  ON environmental_observations FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Model runs: public read
CREATE POLICY "Public can read model runs"
  ON model_runs FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Admins can manage model runs"
  ON model_runs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Predictions: public read
CREATE POLICY "Public can read predictions"
  ON predictions FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Anomalies: public read
CREATE POLICY "Public can read anomalies"
  ON anomalies FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Data imports: analysts and admins only
CREATE POLICY "Analysts can read data imports"
  ON data_imports FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'analyst')
    )
  );

-- ─── Seed: Data Sources Registry ─────────────────────────────────────────────

INSERT INTO data_sources (
  slug, name, organization, data_type, geographic_level, temporal_resolution,
  geographic_coverage, time_period_start, time_period_end,
  source_url, methodology, license, limitations
) VALUES
(
  'ghs-surveillance-synthetic',
  'Ghana Health Service Malaria Surveillance (Synthetic)',
  'Ghana Health Service (GHS)',
  'OBSERVED',
  'Regional',
  'Monthly',
  'Ghana — All 16 Regions',
  '2018-01-01',
  '2026-07-31',
  'https://www.ghanahealthservice.org',
  'Synthetically generated monthly case data based on realistic Ghana epidemiological parameters (seasonal rainfall patterns, regional population, historical incidence rates). Created for development/demonstration. Actual HMIS/DHIS2 data to replace this when authorized access is obtained.',
  'Development/Research Use Only',
  'SYNTHETIC DATA — NOT real Ghana Health Service surveillance data. Actual GHS HMIS data requires authorized access through official DHIS2 channels. Numbers do not represent real case counts.'
),
(
  'who-world-malaria-report',
  'WHO World Malaria Report',
  'World Health Organization (WHO)',
  'ESTIMATED',
  'National',
  'Annual',
  'Ghana (National)',
  '2000-01-01',
  '2023-12-31',
  'https://www.who.int/teams/global-malaria-programme/reports/world-malaria-report-2023',
  'WHO estimated malaria cases and deaths using modelling approaches combining national surveillance data, household survey data, and statistical models. Estimates may differ substantially from reported surveillance counts.',
  'CC BY-NC-SA 3.0 IGO',
  'WHO estimates are modelled values, not direct surveillance counts. There can be significant uncertainty ranges. National reported data and WHO estimates serve different analytic purposes and should not be added together.'
),
(
  'synthetic-climate-chirps-like',
  'Synthetic Climate Data (CHIRPS-like)',
  'Climate Hazards Group InfraRed Precipitation with Station data (synthetic)',
  'OBSERVED',
  'Regional',
  'Monthly',
  'Ghana — All 16 Regions',
  '2018-01-01',
  '2026-07-31',
  'https://www.chc.ucsb.edu/data/chirps',
  'Synthetically generated monthly rainfall and temperature data using Ghana seasonal climate patterns (two rainy seasons: April–July and September–November; Harmattan dry season December–February). For production, replace with actual CHIRPS 0.05° data.',
  'Development/Research Use Only',
  'SYNTHETIC DATA — generated to approximate Ghana climate patterns for development purposes. For production use, integrate actual CHIRPS (rainfall) and ERA5 (temperature) datasets.'
),
(
  'gss-population-projection',
  'Ghana Population Projection',
  'Ghana Statistical Service (GSS)',
  'ESTIMATED',
  'Regional',
  'Annual',
  'Ghana — All 16 Regions',
  '2021-01-01',
  '2026-12-31',
  'https://statsghana.gov.gh/',
  'Population projections based on Ghana 2021 Population and Housing Census with standard demographic projection methods.',
  'Public Domain',
  'Projections carry inherent uncertainty and may not reflect actual population movements, especially in rapidly urbanizing regions.'
)
ON CONFLICT (slug) DO NOTHING;

-- ─── Seed: Ghana 16 Regions Reference ────────────────────────────────────────

INSERT INTO regions (name, code, capital, population_2021, area_km2, zone) VALUES
  ('Ashanti',       'AS', 'Kumasi',         3872074,  24389.00, 'Southern'),
  ('Greater Accra', 'GA', 'Accra',           5444512,   3245.00, 'Southern'),
  ('Eastern',       'EA', 'Koforidua',       2633154,  19323.00, 'Southern'),
  ('Central',       'CE', 'Cape Coast',      2859251,   9826.00, 'Southern'),
  ('Western',       'WE', 'Sekondi-Takoradi',2165359,  23921.00, 'Southern'),
  ('Northern',      'NR', 'Tamale',          1708827,  70384.00, 'Northern'),
  ('Upper East',    'UE', 'Bolgatanga',      1197273,   8842.00, 'Northern'),
  ('Upper West',    'UW', 'Wa',               901418,  18476.00, 'Northern'),
  ('Volta',         'VO', 'Ho',              1477251,  20570.00, 'Southern'),
  ('Oti',           'OT', 'Dambai',           721793,  11762.00, 'Southern'),
  ('Western North', 'WN', 'Sefwi Wiawso',    972537,  17296.00, 'Southern'),
  ('Ahafo',         'AF', 'Goaso',            586536,   5700.00, 'Southern'),
  ('Bono',          'BO', 'Sunyani',         1208792,  12299.00, 'Southern'),
  ('Bono East',     'BE', 'Techiman',        1196259,  10297.00, 'Southern'),
  ('Savannah',      'SA', 'Damongo',          574754,  39557.00, 'Northern'),
  ('North East',    'NE', 'Nalerigu',         610948,   9868.00, 'Northern')
ON CONFLICT (name) DO NOTHING;

-- ─── Seed: Malaria Observations from synthetic GHS source ─────────────────────
-- NOTE: These are populated from the existing case_reports table data
-- The Python ingestion pipeline will replace this with properly structured data.

-- ─── Helpful view: National summary by period ─────────────────────────────────
CREATE OR REPLACE VIEW national_malaria_summary AS
SELECT
  period,
  period_year,
  period_month,
  classification,
  SUM(confirmed_cases) AS total_confirmed_cases,
  SUM(malaria_deaths) AS total_deaths,
  SUM(population) AS total_population,
  COUNT(DISTINCT region_name) AS regions_reporting,
  AVG(reporting_completeness) AS avg_reporting_completeness,
  MAX(created_at) AS last_updated
FROM malaria_observations
WHERE quality_status IN ('valid', 'warning')
GROUP BY period, period_year, period_month, classification
ORDER BY period DESC;

-- Done.
