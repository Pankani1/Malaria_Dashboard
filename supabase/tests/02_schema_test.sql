-- Constraints, region IDs, provenance and access rules from 003.
DO $$
DECLARE n int; src uuid; imp uuid; ind uuid; gha uuid;
BEGIN
  SELECT id INTO src FROM data_sources WHERE slug = 'who-world-malaria-report';
  SELECT id INTO ind FROM indicators WHERE code = 'who_estimated_cases';
  SELECT id INTO gha FROM countries WHERE iso3 = 'GHA';
  SELECT count(*) INTO n FROM regions WHERE country_id = gha; ASSERT n = 16, 'regions not linked to Ghana';

  INSERT INTO data_imports (source_id, import_status, file_path) VALUES (src, 'completed', 'secret/path.csv') RETURNING id INTO imp;
  -- Test fixture values, not real statistics.
  INSERT INTO indicator_values (indicator_id, import_id, country_id, period_start, period_end, value)
    VALUES (ind, imp, gha, '2000-01-01', '2000-12-31', 1);

  BEGIN
    INSERT INTO indicator_values (indicator_id, import_id, country_id, period_start, period_end, value)
      VALUES (ind, imp, gha, '2000-01-01', '2000-12-31', 2);
    RAISE EXCEPTION 'duplicate national value accepted';
  EXCEPTION WHEN unique_violation THEN NULL; END;
  BEGIN
    INSERT INTO indicator_values (indicator_id, import_id, country_id, period_start, period_end, value)
      VALUES (ind, imp, gha, '2001-01-01', '2001-12-31', -1);
    RAISE EXCEPTION 'negative value accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;

  INSERT INTO anomalies (region_name, period, observed_cases, expected_cases, method, severity, description)
    VALUES ('Volta', '2000-01', 1, 1, 'test', 'minor', 'test');
  SELECT count(*) INTO n FROM anomalies a JOIN regions r ON r.id = a.region_id WHERE r.name = 'Volta';
  ASSERT n = 1, 'region_id not filled';

  SELECT count(*) INTO n FROM storage.buckets WHERE NOT public; ASSERT n = 4, 'buckets missing or public';

  SET LOCAL ROLE anon;
  SELECT count(*) INTO n FROM indicator_values; ASSERT n = 1, 'public cannot read values';
  SELECT count(*) INTO n FROM import_provenance WHERE import_id = imp; ASSERT n = 1, 'public cannot trace value';
  SELECT count(*) INTO n FROM data_imports; ASSERT n = 0, 'public reads import records';
  BEGIN
    SELECT count(*) INTO n FROM alerts; RAISE EXCEPTION 'anon can read alerts';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    INSERT INTO countries (iso3, name) VALUES ('ZZZ', 'x'); RAISE EXCEPTION 'anon can write';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    UPDATE import_provenance SET source_name = 'x'; RAISE EXCEPTION 'anon can write through view';
  EXCEPTION WHEN insufficient_privilege OR object_not_in_prerequisite_state THEN NULL; END;
  BEGIN
    INSERT INTO storage.objects (bucket_id, name) VALUES ('raw-data', 'x'); RAISE EXCEPTION 'anon can upload';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT 'schema tests passed' AS result;
