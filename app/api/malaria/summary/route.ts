// app/api/malaria/summary/route.ts
// GET /api/malaria/summary
// Returns national or regional malaria summary for a given period.
// Public endpoint — reads from Supabase with anon key.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { MalariaSummary } from '@/types/malaria';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get('region') || 'All Ghana';
  const period = searchParams.get('period') || null;

  try {
    const supabase = createClient();

    // Try to get data from malaria_observations table first
    let query = supabase
      .from('malaria_observations')
      .select('*, data_sources(name, organization, data_type)')
      .in('quality_status', ['valid', 'warning'])
      .order('period', { ascending: false });

    if (region !== 'All Ghana') {
      query = query.eq('region_name', region);
    }
    if (period) {
      query = query.eq('period', period);
    }

    const { data: observations, error } = await query.limit(16);

    // If intelligence tables have data, use them
    if (!error && observations && observations.length > 0) {
      const totalCases = observations.reduce((sum, o) => sum + (o.confirmed_cases || 0), 0);
      const totalDeaths = observations.reduce((sum, o) => sum + (o.malaria_deaths || 0), 0);
      const latestPeriod = observations[0].period;

      const summary: MalariaSummary = {
        period: latestPeriod,
        region: region === 'All Ghana' ? undefined : region,
        reported_confirmed_cases: totalCases,
        malaria_deaths: totalDeaths,
        classification: 'OBSERVED',
        provenance: {
          source_name: 'GHS Malaria Surveillance (Synthetic)',
          organization: 'Ghana Health Service',
          dataset_name: 'Ghana Malaria Monthly Observations',
          retrieval_date: new Date().toISOString(),
          data_period: latestPeriod,
          geographic_level: region === 'All Ghana' ? 'National' : 'Regional',
          data_type: 'OBSERVED',
          limitations: 'SYNTHETIC DATA — for development only',
        },
      };

      return NextResponse.json({
        data: summary,
        meta: { period: latestPeriod, region, generated_at: new Date().toISOString() },
      });
    }

    // Fall back to existing case_reports table
    let crQuery = supabase
      .from('case_reports')
      .select('*')
      .order('report_date', { ascending: false });

    if (region !== 'All Ghana') {
      crQuery = crQuery.eq('region', region);
    }

    const { data: caseReports, error: crError } = await crQuery.limit(50);

    if (crError) throw crError;

    const totalCases = (caseReports || []).reduce((s, r) => s + (r.confirmed_cases || 0), 0);
    const totalDeaths = (caseReports || []).reduce((s, r) => s + (r.deaths || 0), 0);
    const latestPeriod = caseReports?.[0]?.report_date?.substring(0, 7) || '2026-07';

    const summary: MalariaSummary = {
      period: latestPeriod,
      region: region === 'All Ghana' ? undefined : region,
      reported_confirmed_cases: totalCases,
      malaria_deaths: totalDeaths,
      classification: 'OBSERVED',
      provenance: {
        source_name: 'GHS Case Reports (Synthetic)',
        organization: 'Ghana Health Service',
        dataset_name: 'case_reports (Supabase)',
        retrieval_date: new Date().toISOString(),
        data_period: latestPeriod,
        geographic_level: region === 'All Ghana' ? 'National' : 'Regional',
        data_type: 'OBSERVED',
        limitations: 'SYNTHETIC DATA — for development only',
      },
    };

    return NextResponse.json({
      data: summary,
      meta: { period: latestPeriod, region, generated_at: new Date().toISOString() },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
