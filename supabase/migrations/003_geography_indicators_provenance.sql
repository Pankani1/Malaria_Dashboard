-- 003: geography, indicators, datasets and provenance. Run after 002. Safe to re-run.

-- ─── Geography ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  iso3 text UNIQUE NOT NULL CHECK (iso3 ~ '^[A-Z]{3}$'),
  name text NOT NULL
);
INSERT INTO countries (iso3, name) VALUES ('GHA', 'Ghana') ON CONFLICT (iso3) DO NOTHING;

ALTER TABLE regions ADD COLUMN IF NOT EXISTS country_id uuid REFERENCES countries(id);
UPDATE regions SET country_id = (SELECT id FROM countries WHERE iso3 = 'GHA') WHERE country_id IS NULL;

-- Districts and facilities are left empty until an authoritative list is imported.
CREATE TABLE IF NOT EXISTS districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id uuid NOT NULL REFERENCES regions(id),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  geometry geometry(MultiPolygon, 4326),
  UNIQUE (region_id, name)
);
CREATE TABLE IF NOT EXISTS health_facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id uuid NOT NULL REFERENCES districts(id),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  facility_type text,
  location geography(Point, 4326)
);

-- ─── Indicators and datasets ────────────────────────────────────────────────
-- An indicator has exactly one classification, so values cannot change class.
CREATE TABLE IF NOT EXISTS indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  unit text NOT NULL,
  classification text NOT NULL CHECK (classification IN ('OBSERVED','ESTIMATED','CALCULATED','PREDICTED'))
);
INSERT INTO indicators (code, name, unit, classification) VALUES
  ('reported_suspected_cases', 'Reported suspected cases', 'cases', 'OBSERVED'),
  ('reported_tested_cases', 'Reported tested cases', 'tests', 'OBSERVED'),
  ('reported_confirmed_cases', 'Reported confirmed cases', 'cases', 'OBSERVED'),
  ('reported_admissions', 'Reported malaria admissions', 'admissions', 'OBSERVED'),
  ('reported_deaths', 'Reported malaria deaths', 'deaths', 'OBSERVED'),
  ('who_estimated_cases', 'WHO estimated cases', 'cases', 'ESTIMATED'),
  ('who_estimated_deaths', 'WHO estimated deaths', 'deaths', 'ESTIMATED'),
  ('incidence_per_1000', 'Incidence per 1,000 population at risk', 'per 1,000', 'CALCULATED'),
  ('mortality_per_100k', 'Mortality per 100,000 population', 'per 100,000', 'CALCULATED'),
  ('test_positivity', 'Test positivity', 'percent', 'CALCULATED'),
  ('case_fatality_rate', 'Case fatality rate', 'percent', 'CALCULATED')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS datasets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES data_sources(id),
  name text NOT NULL,
  version text NOT NULL,
  publication_date date,
  source_url text,
  methodology text,
  license text,
  UNIQUE (source_id, name, version)
);

ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS dataset_id uuid REFERENCES datasets(id);
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS checksum_sha256 text CHECK (checksum_sha256 ~ '^[0-9a-f]{64}$');
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS pipeline_version text;

-- Long-format values (for example WHO estimates). Every row belongs to an import.
-- A newer import adds rows; it never overwrites an older one.
CREATE TABLE IF NOT EXISTS indicator_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  indicator_id uuid NOT NULL REFERENCES indicators(id),
  import_id uuid NOT NULL REFERENCES data_imports(id),
  country_id uuid NOT NULL REFERENCES countries(id),
  region_id uuid REFERENCES regions(id),      -- NULL = national
  district_id uuid REFERENCES districts(id),
  period_start date NOT NULL,
  period_end date NOT NULL,
  value numeric NOT NULL CHECK (value >= 0),
  lower_bound numeric,
  upper_bound numeric,
  quality_status text NOT NULL DEFAULT 'valid'
    CHECK (quality_status IN ('valid','warning','invalid','missing','estimated')),
  CHECK (period_end >= period_start),
  CHECK (lower_bound IS NULL OR lower_bound <= value),
  CHECK (upper_bound IS NULL OR upper_bound >= value),
  UNIQUE NULLS NOT DISTINCT (indicator_id, import_id, country_id, region_id, district_id, period_start, period_end)
);

CREATE TABLE IF NOT EXISTS population_observations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id uuid NOT NULL REFERENCES data_imports(id),
  country_id uuid NOT NULL REFERENCES countries(id),
  region_id uuid REFERENCES regions(id),
  district_id uuid REFERENCES districts(id),
  year integer NOT NULL CHECK (year BETWEEN 1900 AND 2100),
  population bigint NOT NULL CHECK (population > 0),
  classification text NOT NULL CHECK (classification IN ('OBSERVED','ESTIMATED')), -- census vs projection
  UNIQUE NULLS NOT DISTINCT (import_id, country_id, region_id, district_id, year)
);

-- ─── Models and alerts ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS model_metrics (
  model_run_id uuid NOT NULL REFERENCES model_runs(id) ON DELETE CASCADE,
  split text NOT NULL CHECK (split IN ('validation','test')),
  metric text NOT NULL,
  value numeric NOT NULL,
  PRIMARY KEY (model_run_id, split, metric)
);
CREATE TABLE IF NOT EXISTS alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  anomaly_id uuid REFERENCES anomalies(id),
  region_id uuid NOT NULL REFERENCES regions(id),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewing','dismissed','closed')),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ─── Stable region IDs on existing tables ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_region_id()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  -- The name decides the ID, so the two cannot disagree. National rows stay NULL.
  SELECT id INTO NEW.region_id FROM public.regions WHERE name = NEW.region_name;
  RETURN NEW;
END $$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['malaria_observations','environmental_observations','predictions','anomalies'] LOOP
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS region_id uuid REFERENCES regions(id)', t);
    EXECUTE format('UPDATE %I x SET region_id = r.id FROM regions r WHERE r.name = x.region_name AND x.region_id IS NULL', t);
    EXECUTE format('DROP TRIGGER IF EXISTS set_region_id ON %I', t);
    EXECUTE format('CREATE TRIGGER set_region_id BEFORE INSERT OR UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION public.set_region_id()', t);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I (region_id)', 'idx_' || t || '_region_id', t);
  END LOOP;
END $$;
ALTER TABLE malaria_observations ADD COLUMN IF NOT EXISTS district_id uuid REFERENCES districts(id);

CREATE INDEX IF NOT EXISTS idx_malaria_obs_district ON malaria_observations(district_id);
CREATE INDEX IF NOT EXISTS idx_districts_region ON districts(region_id);
CREATE INDEX IF NOT EXISTS idx_districts_geometry ON districts USING gist(geometry);
CREATE INDEX IF NOT EXISTS idx_facilities_district ON health_facilities(district_id);
CREATE INDEX IF NOT EXISTS idx_facilities_location ON health_facilities USING gist(location);
CREATE INDEX IF NOT EXISTS idx_datasets_source ON datasets(source_id);
CREATE INDEX IF NOT EXISTS idx_imports_dataset ON data_imports(dataset_id);
CREATE INDEX IF NOT EXISTS idx_values_indicator_period ON indicator_values(indicator_id, period_start);
CREATE INDEX IF NOT EXISTS idx_values_region ON indicator_values(region_id);
CREATE INDEX IF NOT EXISTS idx_values_district ON indicator_values(district_id);
CREATE INDEX IF NOT EXISTS idx_values_import ON indicator_values(import_id);
CREATE INDEX IF NOT EXISTS idx_population_region_year ON population_observations(region_id, year);

-- ─── Access rules ───────────────────────────────────────────────────────────
-- Reference and published data: anyone reads, staff write.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['countries','districts','health_facilities','indicators','datasets',
                           'indicator_values','population_observations','model_metrics','alerts'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('GRANT SELECT ON %I TO anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO authenticated', t);
    EXECUTE format('GRANT ALL ON %I TO service_role', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff write" ON %I', t);
    EXECUTE format('CREATE POLICY "Staff write" ON %I FOR ALL TO authenticated
                    USING (public.is_staff()) WITH CHECK (public.is_staff())', t);
    EXECUTE format('DROP POLICY IF EXISTS "Public read" ON %I', t);
    IF t = 'indicator_values' THEN
      EXECUTE format('CREATE POLICY "Public read" ON %I FOR SELECT TO anon, authenticated
                      USING (quality_status <> ''invalid'')', t);
    ELSIF t <> 'alerts' THEN
      EXECUTE format('CREATE POLICY "Public read" ON %I FOR SELECT TO anon, authenticated USING (true)', t);
    END IF;
  END LOOP;
END $$;
REVOKE SELECT ON alerts FROM anon;

-- "Where did this number come from?" for public readers, without exposing
-- file paths, error logs or who ran an import. Runs with owner rights on purpose.
CREATE OR REPLACE VIEW import_provenance AS
SELECT i.id AS import_id, s.name AS source_name, s.organization, s.is_synthetic,
       d.name AS dataset_name, d.version AS dataset_version, d.publication_date,
       coalesce(d.source_url, s.source_url) AS source_url,
       coalesce(d.methodology, s.methodology) AS methodology,
       coalesce(d.license, s.license) AS license,
       i.retrieval_date, i.data_period_start, i.data_period_end, i.pipeline_version
FROM data_imports i
JOIN data_sources s ON s.id = i.source_id
LEFT JOIN datasets d ON d.id = i.dataset_id
WHERE i.import_status = 'completed';
REVOKE ALL ON import_provenance FROM anon, authenticated;
GRANT SELECT ON import_provenance TO anon, authenticated, service_role;

-- ─── Storage buckets (private) ──────────────────────────────────────────────
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public)
    SELECT b, b, false FROM unnest(ARRAY['raw-data','geospatial','model-artifacts','documents']) b
    ON CONFLICT (id) DO NOTHING;
    DROP POLICY IF EXISTS "Staff manage project files" ON storage.objects;
    CREATE POLICY "Staff manage project files" ON storage.objects FOR ALL TO authenticated
      USING (bucket_id IN ('raw-data','geospatial','model-artifacts','documents') AND public.is_staff())
      WITH CHECK (bucket_id IN ('raw-data','geospatial','model-artifacts','documents') AND public.is_staff());
  END IF;
END $$;
