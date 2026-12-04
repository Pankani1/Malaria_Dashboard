// app/api/malaria/trends/route.ts
// GET /api/malaria/trends
// Returns time-series trend data for a region and optional date range.
// Public endpoint.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get('region') || 'All Ghana';
  const startPeriod = searchParams.get('start') || '2018-01';
  const endPeriod = searchParams.get('end') || '2026-12';
  const classification = searchParams.get('classification') || null;

  try {
    const supabase = createClient();

    // Try intelligence table first
    let query = supabase
      .from('malaria_observations')
      .select('period, period_year, period_month, region_name, confirmed_cases, malaria_deaths, reporting_completeness, classification, quality_status')
      .gte('period', startPeriod)
      .lte('period', endPeriod)
      .in('quality_status', ['valid', 'warning'])
      .order('period', { ascending: true });

    if (region !== 'All Ghana') {
      query = query.eq('region_name', region);
    }
    if (classification) {
      query = query.eq('classification', classification);
    }

    const { data: observations } = await query.limit(500);

    if (observations && observations.length > 0) {
      // Aggregate by period for national view
      const periodMap: Record<string, { cases: number; deaths: number; regions: number }> = {};
      for (const obs of observations) {
        if (!periodMap[obs.period]) {
          periodMap[obs.period] = { cases: 0, deaths: 0, regions: 0 };
        }
        periodMap[obs.period].cases += obs.confirmed_cases || 0;
        periodMap[obs.period].deaths += obs.malaria_deaths || 0;
        periodMap[obs.period].regions += 1;
      }

      const trends = Object.entries(periodMap).map(([period, agg]) => ({
        date: period,
        cases: agg.cases,
        deaths: agg.deaths,
        regions_reporting: agg.regions,
        classification: classification || 'OBSERVED',
      }));

      return NextResponse.json({
        data: trends,
        meta: {
          region,
          period: `${startPeriod} to ${endPeriod}`,
          count: trends.length,
          source: 'malaria_observations',
          generated_at: new Date().toISOString(),
        },
      });
    }

    // Fallback: read from CSV-based ML data via case_reports
    const { data: caseReports } = await supabase
      .from('case_reports')
      .select('region, report_date, confirmed_cases, deaths')
      .gte('report_date', startPeriod + '-01')
      .lte('report_date', endPeriod + '-31')
      .order('report_date', { ascending: true });

    if (caseReports && caseReports.length > 0) {
      const filtered = region !== 'All Ghana'
        ? caseReports.filter(r => r.region === region)
        : caseReports;

      const periodMap: Record<string, { cases: number; deaths: number }> = {};
      for (const r of filtered) {
        const period = r.report_date.substring(0, 7);
        if (!periodMap[period]) periodMap[period] = { cases: 0, deaths: 0 };
        periodMap[period].cases += r.confirmed_cases || 0;
        periodMap[period].deaths += r.deaths || 0;
      }

      const trends = Object.entries(periodMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, agg]) => ({
          date,
          cases: agg.cases,
          deaths: agg.deaths,
          classification: 'OBSERVED',
        }));

      return NextResponse.json({
        data: trends,
        meta: {
          region,
          count: trends.length,
          source: 'case_reports (fallback)',
          generated_at: new Date().toISOString(),
        },
      });
    }

    return NextResponse.json({ data: [], meta: { region, count: 0, generated_at: new Date().toISOString() } });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
