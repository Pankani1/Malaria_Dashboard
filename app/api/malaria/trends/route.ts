// GET /api/malaria/trends?region=&start=&end=&classification=
// One classification per response, so reported and estimated values are never summed.
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { DataClassification } from '@/types/malaria';

export const dynamic = 'force-dynamic';

const CLASSES: DataClassification[] = ['OBSERVED', 'ESTIMATED', 'CALCULATED', 'PREDICTED'];
const PAGE = 1000; // Supabase returns at most this many rows per request by default

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get('region') || 'All Ghana';
  const start = searchParams.get('start') || '2018-01';
  const end = searchParams.get('end') || '2026-12';
  const requested = searchParams.get('classification') || 'OBSERVED';
  const classification = CLASSES.find(c => c === requested);
  if (!classification) return NextResponse.json({ error: 'Unknown classification' }, { status: 400 });

  const supabase = createClient();
  const byPeriod = new Map<string, { cases: number | null; deaths: number | null; regions: number }>();
  const add = (a: number | null, b: number | null) => (b === null ? a : (a ?? 0) + b);

  for (let from = 0; ; from += PAGE) {
    let query = supabase
      .from('malaria_observations')
      .select('period, confirmed_cases, malaria_deaths')
      .eq('classification', classification)
      .gte('period', start)
      .lte('period', end)
      .in('quality_status', ['valid', 'warning'])
      .order('period', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1);
    if (region !== 'All Ghana') query = query.eq('region_name', region);

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: 'Database query failed' }, { status: 500 });
    for (const row of data ?? []) {
      const agg = byPeriod.get(row.period) ?? { cases: null, deaths: null, regions: 0 };
      byPeriod.set(row.period, {
        cases: add(agg.cases, row.confirmed_cases),
        deaths: add(agg.deaths, row.malaria_deaths),
        regions: agg.regions + 1,
      });
    }
    if (!data || data.length < PAGE) break;
  }

  const trends = Array.from(byPeriod, ([date, a]) => ({
    date, cases: a.cases, deaths: a.deaths, regions_reporting: a.regions, classification,
  }));
  return NextResponse.json({
    data: trends,
    meta: { region, count: trends.length, source: 'malaria_observations', generated_at: new Date().toISOString() },
  });
}
