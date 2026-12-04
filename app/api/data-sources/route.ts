// app/api/data-sources/route.ts
// GET /api/data-sources
// Returns transparent data source registry.
// Public endpoint — for the data provenance transparency page.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { DataSource } from '@/types/malaria';

export const dynamic = 'force-dynamic';

// Hardcoded catalogue as fallback when Supabase table isn't populated
const DATA_SOURCE_CATALOGUE: DataSource[] = [
  {
    id: 'ghs-surveillance-synthetic',
    slug: 'ghs-surveillance-synthetic',
    name: 'Ghana Health Service Malaria Surveillance (Synthetic)',
    organization: 'Ghana Health Service (GHS)',
    data_type: 'OBSERVED',
    geographic_coverage: 'Ghana — All 16 Regions',
    temporal_coverage: '2018–2026 (Monthly)',
    last_updated: '2026-07-31',
    last_retrieved: '2026-10-01',
    source_url: 'https://www.ghanahealthservice.org',
    methodology: 'Synthetically generated monthly surveillance data based on Ghana epidemiological parameters. For development use only.',
    license: 'Development/Research Use Only',
    limitations: 'SYNTHETIC DATA. Does not represent real GHS surveillance data. Real HMIS/DHIS2 data requires authorized access.',
    classification: 'OBSERVED',
  },
  {
    id: 'who-world-malaria-report',
    slug: 'who-world-malaria-report',
    name: 'WHO World Malaria Report 2023',
    organization: 'World Health Organization (WHO)',
    data_type: 'ESTIMATED',
    geographic_coverage: 'Ghana (National)',
    temporal_coverage: '2000–2022 (Annual)',
    last_updated: '2023-11-30',
    last_retrieved: '2026-09-15',
    source_url: 'https://www.who.int/teams/global-malaria-programme/reports/world-malaria-report-2023',
    methodology: 'Modelled estimates combining surveillance, surveys, and statistical models. Point estimates with uncertainty ranges.',
    license: 'CC BY-NC-SA 3.0 IGO',
    limitations: 'Modelled values — not direct surveillance counts. WHO estimates serve different analytic purposes from reported case counts.',
    classification: 'ESTIMATED',
  },
  {
    id: 'synthetic-climate',
    slug: 'synthetic-climate-chirps-like',
    name: 'Synthetic Climate Data (CHIRPS-like)',
    organization: 'For development: CHIRPS (Climate Hazards Group)',
    data_type: 'OBSERVED',
    geographic_coverage: 'Ghana — All 16 Regions',
    temporal_coverage: '2018–2026 (Monthly)',
    last_updated: '2026-07-31',
    last_retrieved: '2026-10-01',
    source_url: 'https://www.chc.ucsb.edu/data/chirps',
    methodology: 'Synthetic rainfall/temperature data approximating Ghana two-rainy-season pattern. For production: replace with CHIRPS 0.05° (rainfall) and ERA5 (temperature).',
    license: 'Development/Research Use Only',
    limitations: 'SYNTHETIC DATA. For production, integrate CHIRPS (Climate Hazards Group InfraRed Precipitation with Station data) and ERA5 reanalysis.',
    classification: 'OBSERVED',
  },
  {
    id: 'gss-population',
    slug: 'gss-population-projection',
    name: 'Ghana Population Projections (2021 PHC)',
    organization: 'Ghana Statistical Service (GSS)',
    data_type: 'ESTIMATED',
    geographic_coverage: 'Ghana — All 16 Regions',
    temporal_coverage: '2021–2026 (Annual)',
    last_updated: '2022-05-01',
    last_retrieved: '2026-09-01',
    source_url: 'https://statsghana.gov.gh/',
    methodology: 'Population projections based on 2021 Population and Housing Census.',
    license: 'Public Domain',
    limitations: 'Projections carry uncertainty. May not reflect actual population movements in rapidly urbanizing regions.',
    classification: 'ESTIMATED',
  },
  {
    id: 'ml-forecast-gbm',
    slug: 'ml-gradient-boosting',
    name: 'ML Forecast — Gradient Boosting Regressor',
    organization: 'Ghana Malaria Intelligence Platform (Internal)',
    data_type: 'PREDICTED',
    geographic_coverage: 'Ghana — All 16 Regions',
    temporal_coverage: 'Forecast: up to 24 months ahead',
    methodology: 'Gradient Boosting Regressor trained on synthetic monthly surveillance data. Features: month, seasonal sin/cos, rainfall lag, case lags (1, 2, 12 months), region encoding. Chronological train/test split. Evaluation: R², MAE, RMSE.',
    license: 'Internal Use',
    limitations: 'Model trained on synthetic data. Performance on real surveillance data not yet validated. Forecast uncertainty grows with horizon. Not for operational public health decisions without validation against real data.',
    classification: 'PREDICTED',
  },
];

export async function GET(_request: NextRequest) {
  try {
    const supabase = createClient();

    const { data: sources } = await supabase
      .from('data_sources')
      .select('*')
      .eq('is_active', true)
      .order('data_type', { ascending: true });

    if (sources && sources.length > 0) {
      return NextResponse.json({
        data: sources,
        meta: { count: sources.length, generated_at: new Date().toISOString() },
      });
    }

    // Fallback catalogue
    return NextResponse.json({
      data: DATA_SOURCE_CATALOGUE,
      meta: {
        count: DATA_SOURCE_CATALOGUE.length,
        source: 'static catalogue (Supabase table not yet populated)',
        generated_at: new Date().toISOString(),
      },
    });
  } catch (err: unknown) {
    return NextResponse.json({
      data: DATA_SOURCE_CATALOGUE,
      meta: { count: DATA_SOURCE_CATALOGUE.length, generated_at: new Date().toISOString() },
    });
  }
}
