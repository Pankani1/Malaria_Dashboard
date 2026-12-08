-- 004: source records for the real-data pipeline. Idempotent.
INSERT INTO data_sources (slug, name, organization, data_type, geographic_level, temporal_resolution,
  geographic_coverage, source_url, api_url, methodology, license, limitations, is_synthetic)
VALUES
('open-meteo-era5',
 'Open-Meteo Historical Weather (ERA5 reanalysis)',
 'Open-Meteo.com, using ECMWF ERA5 reanalysis (Copernicus Climate Change Service)',
 'ESTIMATED', 'Regional', 'Monthly', 'Ghana, one sample point per region',
 'https://open-meteo.com/en/docs/historical-weather-api',
 'https://archive-api.open-meteo.com/v1/archive',
 'Daily values for a single point (the regional capital) from the ERA5 reanalysis, aggregated to calendar months by this pipeline: rainfall = sum of daily precipitation, temperatures = mean of daily values.',
 'CC BY 4.0 (attribution to Open-Meteo.com required)',
 'Reanalysis is a model product, not a station measurement. Values are for one point per region (the regional capital), not a regional average; they can differ from conditions elsewhere in the region. Grid cell about 0.25 degrees (about 25 km).',
 false),
('ghana-phc-2021',
 'Ghana 2021 Population and Housing Census, regional totals',
 'Ghana Statistical Service (GSS)',
 'OBSERVED', 'Regional', 'Annual', 'Ghana, 16 regions',
 'https://census2021.statsghana.gov.gh/',
 NULL,
 'Enumerated census counts by region (2021 boundaries, 16 regions).',
 'See Ghana Statistical Service terms of use',
 'Figures in data/reference/ghana_phc_2021_regions.csv were transcribed from a secondary listing and must be checked against the GSS publication (see the file header). Census counts are not projections for later years.',
 false)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO datasets (source_id, name, version, source_url, license)
SELECT id, 'Ghana 2021 PHC regional totals', '2021', source_url, license FROM data_sources WHERE slug = 'ghana-phc-2021'
ON CONFLICT (source_id, name, version) DO NOTHING;
