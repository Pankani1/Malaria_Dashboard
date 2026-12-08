-- Fails loudly (non-zero exit with ON_ERROR_STOP) if any access rule regresses.
INSERT INTO auth.users VALUES
  ('11111111-1111-1111-1111-111111111111','user@x.test',null),
  ('22222222-2222-2222-2222-222222222222','admin@x.test',null);
UPDATE profiles SET role='admin' WHERE id='22222222-2222-2222-2222-222222222222';

DO $$
DECLARE n int; t text;
BEGIN
  SET LOCAL ROLE anon;
  FOREACH t IN ARRAY ARRAY['case_reports','alert_logs','diagnosis_logs',
                           'patient_risk_logs','drug_stocks','interventions'] LOOP
    EXECUTE format('SELECT count(*) FROM %I', t) INTO n;
    ASSERT n = 0, 'anon can read ' || t;
  END LOOP;
  UPDATE drug_stocks SET stock_units = 0; GET DIAGNOSTICS n = ROW_COUNT;
  ASSERT n = 0, 'anon can update drug_stocks';
  BEGIN
    INSERT INTO alert_logs(region,phone_number,risk_level,message_body) VALUES ('x','x','x','x');
    RAISE EXCEPTION 'anon insert into alert_logs succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  SELECT count(*) INTO n FROM data_sources; ASSERT n = 4, 'public cannot read data sources';
  SELECT count(*) INTO n FROM regions; ASSERT n = 16, 'public cannot read regions';
  SELECT sum(population_2021) INTO n FROM regions; ASSERT n = 30832019, 'population total wrong';

  RESET ROLE; SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',true);
  BEGIN
    UPDATE profiles SET role = 'admin';
    RAISE EXCEPTION 'user could change own role';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  UPDATE profiles SET full_name = 'ok'; GET DIAGNOSTICS n = ROW_COUNT;
  ASSERT n = 1, 'user cannot edit own name';
  SELECT count(*) INTO n FROM patient_risk_logs; ASSERT n = 0, 'ordinary user reads patient logs';

  PERFORM set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',true);
  SELECT count(*) INTO n FROM patient_risk_logs; ASSERT n > 0, 'admin cannot read patient logs';
END $$;
SELECT 'security tests passed' AS result;
