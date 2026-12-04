-- ============================================================
-- Ghana Malaria Dashboard — Supabase Database Schema v2
-- All 16 Ghana Regions | Extended Feature Set
-- Run in: https://supabase.com/dashboard/project/zsstgwvgxdvbfdzuunmk/editor
-- ============================================================

-- Case Reports Table
CREATE TABLE IF NOT EXISTS case_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  region TEXT NOT NULL,
  report_date DATE NOT NULL,
  confirmed_cases INTEGER NOT NULL DEFAULT 0,
  deaths INTEGER NOT NULL DEFAULT 0,
  severity TEXT CHECK (severity IN ('low', 'moderate', 'high', 'critical')) NOT NULL DEFAULT 'moderate',
  notes TEXT,
  submitted_by TEXT DEFAULT 'Health Officer',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Alert Logs Table
CREATE TABLE IF NOT EXISTS alert_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  region TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  risk_level TEXT NOT NULL,
  predicted_cases INTEGER NOT NULL DEFAULT 0,
  message_body TEXT NOT NULL,
  status TEXT CHECK (status IN ('sent', 'failed', 'pending')) DEFAULT 'sent',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blood Smear Diagnosis Logs Table
CREATE TABLE IF NOT EXISTS diagnosis_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  label TEXT CHECK (label IN ('parasitized', 'uninfected')) NOT NULL,
  confidence FLOAT NOT NULL,
  region TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Patient Risk Assessment Logs Table
CREATE TABLE IF NOT EXISTS patient_risk_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  age INTEGER NOT NULL,
  region TEXT NOT NULL,
  fever BOOLEAN DEFAULT FALSE,
  travel_history BOOLEAN DEFAULT FALSE,
  bednet_use BOOLEAN DEFAULT FALSE,
  risk_score FLOAT NOT NULL,
  risk_level TEXT CHECK (risk_level IN ('low', 'moderate', 'high')) NOT NULL,
  top_factors TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ACT Drug Stock Tracker Table
CREATE TABLE IF NOT EXISTS drug_stocks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  region TEXT NOT NULL,
  facility_name TEXT NOT NULL,
  drug_name TEXT NOT NULL DEFAULT 'Artemether-Lumefantrine (AL)',
  stock_units INTEGER NOT NULL DEFAULT 0,
  reorder_threshold INTEGER NOT NULL DEFAULT 500,
  last_restocked DATE,
  expiry_date DATE,
  notes TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Interventions Tracker Table
CREATE TABLE IF NOT EXISTS interventions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  region TEXT NOT NULL,
  intervention_type TEXT CHECK (intervention_type IN ('IRS', 'bed_nets', 'RDT', 'vaccination', 'training', 'community_outreach')) NOT NULL,
  intervention_date DATE NOT NULL,
  households_covered INTEGER DEFAULT 0,
  beneficiaries INTEGER DEFAULT 0,
  cost_usd FLOAT DEFAULT 0,
  implementing_partner TEXT,
  status TEXT CHECK (status IN ('planned', 'ongoing', 'completed')) DEFAULT 'completed',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_case_reports_region ON case_reports(region);
CREATE INDEX IF NOT EXISTS idx_case_reports_date ON case_reports(report_date DESC);
CREATE INDEX IF NOT EXISTS idx_alert_logs_region ON alert_logs(region);
CREATE INDEX IF NOT EXISTS idx_alert_logs_created ON alert_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_diagnosis_logs_created ON diagnosis_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_patient_risk_logs_region ON patient_risk_logs(region);
CREATE INDEX IF NOT EXISTS idx_patient_risk_logs_created ON patient_risk_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_drug_stocks_region ON drug_stocks(region);
CREATE INDEX IF NOT EXISTS idx_interventions_region ON interventions(region);
CREATE INDEX IF NOT EXISTS idx_interventions_date ON interventions(intervention_date DESC);

-- ============================================================
-- SEED DATA — All 16 Ghana Regions
-- ============================================================

-- Case Reports: All 16 regions
INSERT INTO case_reports (region, report_date, confirmed_cases, deaths, severity, notes, submitted_by) VALUES
  ('Ashanti',      '2026-07-01', 4820, 12, 'high',     'Surge following heavy rainfall season. Forest zone clusters active.', 'Dr. Mensah K.'),
  ('Greater Accra','2026-07-01', 3150,  8, 'high',     'Urban transmission clusters near Korle Lagoon and Weija.', 'Dr. Agyei F.'),
  ('Northern',     '2026-07-01', 6240, 21, 'critical', 'Critical outbreak — IRS deployment and emergency ACT restock requested.', 'GHS Surveillance Unit'),
  ('Western',      '2026-07-01', 2100,  5, 'moderate', 'Stable seasonal transmission pattern observed.', 'Dr. Asante B.'),
  ('Eastern',      '2026-07-01', 1880,  4, 'moderate', 'Standard seasonal pattern. Net distribution ongoing.', 'Dr. Osei P.'),
  ('Central',      '2026-07-01', 1640,  3, 'low',      'Net distribution campaign effective. Transmission declining.', 'Dr. Quaye A.'),
  ('Volta',        '2026-07-01', 2290,  7, 'high',     'Flooding significantly increased mosquito breeding sites.', 'Dr. Agbemafle C.'),
  ('Upper East',   '2026-07-01', 3780, 15, 'critical', 'Requires emergency intervention. Under-5 mortality elevated.', 'GHS Field Team'),
  ('Upper West',   '2026-07-01', 2950, 11, 'high',     'Dry season ending — early surge expected. Pre-position ACTs.', 'Dr. Dapilah R.'),
  ('Oti',          '2026-07-01', 1720,  4, 'moderate', 'Moderate seasonal transmission. Monitor border crossings.', 'Dr. Abubakari S.'),
  ('Western North','2026-07-01', 1450,  3, 'moderate', 'Forest cover contributes to persistent transmission.', 'Dr. Acheampong E.'),
  ('Ahafo',        '2026-07-01', 1200,  2, 'low',      'Community ITN campaign reduced incidence by 18%.', 'Dr. Boateng M.'),
  ('Bono',         '2026-07-01', 1580,  4, 'moderate', 'Agricultural activity increases vector exposure risk.', 'Dr. Amponsah J.'),
  ('Bono East',    '2026-07-01', 1380,  3, 'moderate', 'Seasonal pattern aligns with regional average.', 'Dr. Yeboah T.'),
  ('Savannah',     '2026-07-01', 4120, 16, 'critical', 'Northern Savannah high-transmission belt. Emergency response needed.', 'GHS Northern Ops'),
  ('North East',   '2026-07-01', 3340, 13, 'high',     'Emerging outbreak following irrigation scheme expansion.', 'Dr. Alhassan M.')
ON CONFLICT DO NOTHING;

-- Second wave reports (July 15)
INSERT INTO case_reports (region, report_date, confirmed_cases, deaths, severity, notes, submitted_by) VALUES
  ('Ashanti',      '2026-07-15', 5100, 14, 'high',     'Second wave confirmed. Spray teams deployed to 4 districts.', 'Dr. Mensah K.'),
  ('Northern',     '2026-07-15', 6890, 24, 'critical', 'Deploying rapid response teams. WHO notified.', 'GHS Surveillance Unit'),
  ('Savannah',     '2026-07-15', 4520, 18, 'critical', 'Vector density highest in 5 years. Emergency declared.', 'GHS Northern Ops'),
  ('Upper East',   '2026-07-15', 4100, 17, 'critical', 'Child mortality spike — pediatric wards at capacity.', 'GHS Field Team'),
  ('Greater Accra','2026-07-15', 2890,  7, 'high',     'Containment measures in place in 3 sub-metros.', 'Dr. Agyei F.')
ON CONFLICT DO NOTHING;

-- Alert Logs
INSERT INTO alert_logs (region, phone_number, risk_level, predicted_cases, message_body, status) VALUES
  ('Northern',     '+233200000001', 'CRITICAL', 6890, 'MALARIA OUTBREAK WARNING (NORTHERN): Risk Level: CRITICAL. Projected Cases: 6,890. Action: Deploy IRS spraying teams immediately. - GHS Early Warning System', 'sent'),
  ('Upper East',   '+233200000002', 'CRITICAL', 4100, 'MALARIA OUTBREAK WARNING (UPPER EAST): Risk Level: CRITICAL. Under-5 mortality elevated. Projected Cases: 4,100. Action: Emergency ACT restock required.', 'sent'),
  ('Savannah',     '+233200000003', 'CRITICAL', 4520, 'MALARIA OUTBREAK WARNING (SAVANNAH): Risk Level: CRITICAL. Projected Cases: 4,520. Action: Vector control emergency response authorized.', 'sent'),
  ('Ashanti',      '+233200000004', 'HIGH',     5100, 'MALARIA OUTBREAK WARNING (ASHANTI): Risk Level: HIGH. Projected Cases: 5,100. Action: Deploy field surveillance officers to forest-fringe districts.', 'sent'),
  ('North East',   '+233200000005', 'HIGH',     3340, 'MALARIA OUTBREAK WARNING (NORTH EAST): Risk Level: HIGH. Projected Cases: 3,340. Action: Irrigated zone monitoring intensified.', 'sent'),
  ('Volta',        '+233200000006', 'HIGH',     2290, 'MALARIA OUTBREAK WARNING (VOLTA): Risk Level: HIGH. Flooding active. Projected Cases: 2,290. Action: Larviciding of breeding sites urgent.', 'sent')
ON CONFLICT DO NOTHING;

-- Patient Risk Logs
INSERT INTO patient_risk_logs (age, region, fever, travel_history, bednet_use, risk_score, risk_level, top_factors) VALUES
  (4,  'Northern',    true,  false, false, 0.92, 'high',     ARRAY['Age under 5 — critical vulnerability group', 'Acute fever presentation', 'No ITN bed net protection']),
  (28, 'Ashanti',     true,  true,  false, 0.78, 'high',     ARRAY['Acute fever with recent travel to endemic zone', 'No ITN bed net usage', 'High-transmission forest zone']),
  (35, 'Greater Accra',false,false, true,  0.22, 'low',      ARRAY['No fever symptoms', 'ITN bed net consistently used', 'No recent travel to high-risk zones']),
  (12, 'Volta',       true,  false, true,  0.55, 'moderate', ARRAY['Age 5–14 vulnerability bracket', 'Fever presentation', 'ITN usage partially mitigates risk']),
  (3,  'Upper East',  true,  false, false, 0.95, 'high',     ARRAY['Age under 5 — extreme vulnerability', 'Acute fever in critical zone', 'No bed net protection']),
  (22, 'Savannah',    false, true,  false, 0.61, 'moderate', ARRAY['Post-travel to endemic agricultural zone', 'No bed net usage', 'Savannah high-transmission belt']),
  (45, 'Bono',        false, false, true,  0.18, 'low',      ARRAY['No fever symptoms', 'Regular ITN use', 'Adult immune response partially protective']),
  (7,  'North East',  true,  false, false, 0.82, 'high',     ARRAY['Child in high-risk age group', 'Fever confirmed', 'Irrigation zone — elevated vector density'])
ON CONFLICT DO NOTHING;

-- Drug Stocks: All 16 regions
INSERT INTO drug_stocks (region, facility_name, drug_name, stock_units, reorder_threshold, last_restocked, expiry_date, notes) VALUES
  ('Ashanti',      'Komfo Anokye Teaching Hospital', 'Artemether-Lumefantrine (AL)', 1200, 500, '2026-06-01', '2027-06-01', 'Main referral stock — adequate'),
  ('Ashanti',      'Kumasi South Hospital',          'Artesunate (IV)',              320,  150, '2026-06-15', '2027-03-01', 'ICU stock for severe malaria'),
  ('Greater Accra','Korle Bu Teaching Hospital',     'Artemether-Lumefantrine (AL)', 2100, 800, '2026-07-01', '2027-07-01', 'National referral center stock'),
  ('Northern',     'Tamale Teaching Hospital',       'Artemether-Lumefantrine (AL)', 180,  600, '2026-05-15', '2027-02-01', '⚠ CRITICALLY LOW — reorder immediate'),
  ('Northern',     'Tamale Central Clinic',          'Artesunate (IV)',              45,   200, '2026-04-01', '2026-12-01', '⚠ CRITICALLY LOW — restock urgent'),
  ('Upper East',   'Bolgatanga Regional Hospital',   'Artemether-Lumefantrine (AL)', 210,  400, '2026-05-20', '2027-01-01', '⚠ Below threshold — pre-position stock'),
  ('Upper East',   'Navrongo Health Centre',         'Artesunate (IV)',              90,   150, '2026-06-01', '2027-01-01', 'Adequate for now'),
  ('Volta',        'Ho Teaching Hospital',           'Artemether-Lumefantrine (AL)', 680,  400, '2026-06-10', '2027-05-01', 'Adequate — monitor flooding impact'),
  ('Western',      'Effia-Nkwanta Regional Hospital','Artemether-Lumefantrine (AL)', 920,  400, '2026-06-20', '2027-06-01', 'Well stocked'),
  ('Eastern',      'Koforidua Regional Hospital',    'Artemether-Lumefantrine (AL)', 750,  350, '2026-06-25', '2027-04-01', 'Adequate stock levels'),
  ('Central',      'Cape Coast Teaching Hospital',   'Artemether-Lumefantrine (AL)', 1050, 400, '2026-07-01', '2027-07-01', 'Good stock levels after resupply'),
  ('Savannah',     'Damongo District Hospital',      'Artemether-Lumefantrine (AL)', 130,  500, '2026-05-01', '2026-11-01', '⚠ CRITICALLY LOW — emergency needed'),
  ('Savannah',     'Bole Health Centre',             'Artesunate (IV)',              30,   100, '2026-04-20', '2026-10-01', '⚠ CRITICALLY LOW + near expiry'),
  ('North East',   'Nalerigu Hospital',              'Artemether-Lumefantrine (AL)', 290,  400, '2026-06-01', '2027-02-01', 'Monitor — approaching threshold'),
  ('Ahafo',        'Goaso Regional Hospital',        'Artemether-Lumefantrine (AL)', 580,  300, '2026-06-15', '2027-05-01', 'Adequate stock'),
  ('Bono',         'Sunyani Regional Hospital',      'Artemether-Lumefantrine (AL)', 640,  350, '2026-06-20', '2027-06-01', 'Well stocked'),
  ('Bono East',    'Techiman South Hospital',        'Artemether-Lumefantrine (AL)', 510,  300, '2026-07-01', '2027-06-01', 'Adequate stock levels'),
  ('Oti',          'Dambai Hospital',                'Artemether-Lumefantrine (AL)', 390,  250, '2026-06-10', '2027-03-01', 'Adequate for border area'),
  ('Western North','Sefwi Wiawso Hospital',          'Artemether-Lumefantrine (AL)', 445,  300, '2026-06-25', '2027-04-01', 'Forest-zone facility — monitor'),
  ('Upper West',   'Wa Regional Hospital',           'Artemether-Lumefantrine (AL)', 260,  400, '2026-05-10', '2026-12-01', '⚠ Below threshold — pre-surge prep')
ON CONFLICT DO NOTHING;

-- Interventions: All 16 regions
INSERT INTO interventions (region, intervention_type, intervention_date, households_covered, beneficiaries, cost_usd, implementing_partner, status, notes) VALUES
  ('Northern',     'IRS',              '2026-06-15', 12400, 68200, 185000, 'USAID / PMI',               'completed', 'Indoor Residual Spraying — 3 districts covered. Effectiveness monitoring ongoing.'),
  ('Upper East',   'IRS',              '2026-06-20', 8900,  49000, 142000, 'WHO / GHS',                  'completed', 'Emergency IRS response post-outbreak declaration.'),
  ('Savannah',     'IRS',              '2026-07-01', 6200,  34100, 98000,  'UNICEF / PMI',               'ongoing',   'Phase 2 IRS deployment underway across Savannah.'),
  ('Ashanti',      'bed_nets',         '2026-05-01', 22000, 121000,220000, 'GHS / Global Fund',          'completed', 'Mass LLIN distribution campaign targeting forest-fringe communities.'),
  ('Greater Accra','bed_nets',         '2026-05-15', 31000, 170500,310000, 'UNICEF / CHAG',              'completed', 'Urban district LLIN distribution targeting informal settlements.'),
  ('Volta',        'bed_nets',         '2026-06-01', 14500, 79750, 145000, 'GHS / World Bank',           'completed', 'Flood-zone priority distribution — Oti riverside communities.'),
  ('Northern',     'RDT',              '2026-07-01', 0,     8500,  34000,  'MSF / GHS',                  'completed', '8,500 RDT kits distributed to peripheral health units.'),
  ('Upper West',   'RDT',              '2026-07-05', 0,     4200,  16800,  'GHS / Partners in Health',   'completed', 'RDT kits replenished across all health centres.'),
  ('Ashanti',      'community_outreach','2026-06-10',0,     45000, 12000,  'Ghana Red Cross',            'completed', 'Community malaria awareness and ITN correct-use sensitization campaign.'),
  ('Eastern',      'bed_nets',         '2026-06-05', 11200, 61600, 112000, 'GHS / USAID',                'completed', 'Net replacement campaign for worn-out LLINs in mountainous areas.'),
  ('Central',      'community_outreach','2026-06-20',0,     28000, 8500,   'Ghana Health Service',       'completed', 'Coastal fishing community malaria sensitization. High engagement achieved.'),
  ('Bono East',    'training',         '2026-06-25', 0,     320,   45000,  'GHS / Jhpiego',              'completed', '320 community health officers trained in malaria case management.'),
  ('Savannah',     'bed_nets',         '2026-06-15', 9800,  53900, 98000,  'Islamic Relief / GHS',       'completed', 'Priority LLIN distribution to nomadic and farming households.'),
  ('North East',   'IRS',              '2026-07-10', 5100,  28050, 76500,  'PMI / GHS',                  'ongoing',   'IRS in irrigation scheme communities with high vector density.'),
  ('Ahafo',        'community_outreach','2026-07-01',0,     18000, 5400,   'GHS / Mining Companies CSR', 'completed', 'Mining zone malaria prevention outreach — high occupational risk groups.'),
  ('Upper East',   'bed_nets',         '2026-06-28', 7200,  39600, 72000,  'USAID / GHS',                'completed', 'Emergency LLIN top-up for outbreak-affected districts.'),
  ('Oti',          'RDT',              '2026-07-08', 0,     2800,  11200,  'GHS / WHO',                  'completed', 'RDT kits for border area health posts.'),
  ('Western North','bed_nets',         '2026-06-12', 8400,  46200, 84000,  'GHS / Global Fund',          'completed', 'Forest zone LLIN campaign targeting migrant farm workers.')
ON CONFLICT DO NOTHING;
