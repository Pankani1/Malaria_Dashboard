// GET /api/malaria/summary?region=&period=YYYY-MM
// Reported (OBSERVED) totals for one month. Never mixed with WHO estimates.
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { MalariaSummary } from '@/types/malaria';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get('region') || 'All Ghana';
  const supabase = createClient();
  const generated_at = new Date().toISOString();

  const usable = () => {
    let q = supabase
      .from('malaria_observations')
      .select('period, confirmed_cases, malaria_deaths, created_at, data_sources(name, organization, is_synthetic)')
      .eq('classification', 'OBSERVED')
      .in('quality_status', ['valid', 'warning']);
    if (region !== 'All Ghana') q = q.eq('region_name', region);
    return q;
  };

  let period = searchParams.get('period');
  if (!period) {
    const { data, error } = await usable().order('period', { ascending: false }).limit(1);
    if (error) return NextResponse.json({ error: 'Database query failed' }, { status: 500 });
    period = data?.[0]?.period ?? null;
  }
  const { data: rows, error } = period ? await usable().eq('period', period) : { data: [], error: null };
  if (error) return NextResponse.json({ error: 'Database query failed' }, { status: 500 });
  if (!period || !rows?.length) {
    return NextResponse.json({ data: null, meta: { region, note: 'No observations loaded', generated_at } });
  }

  // A missing value stays missing; it is not counted as zero cases.
  const total = (values: (number | null)[]) => {
    const present = values.filter((v): v is number => v !== null);
    return present.length ? present.reduce((a, b) => a + b, 0) : null;
  };
  const source = rows[0].data_sources as unknown as
    { name: string; organization: string; is_synthetic: boolean } | null;

  const summary: MalariaSummary = {
    period,
    region: region === 'All Ghana' ? undefined : region,
    reported_confirmed_cases: total(rows.map(r => r.confirmed_cases)),
    malaria_deaths: total(rows.map(r => r.malaria_deaths)),
    classification: 'OBSERVED',
    provenance: {
      source_name: source?.name ?? 'Unknown',
      organization: source?.organization ?? 'Unknown',
      dataset_name: 'malaria_observations',
      retrieval_date: rows[0].created_at,
      data_period: period,
      geographic_level: region === 'All Ghana' ? 'National' : 'Regional',
      data_type: 'OBSERVED',
      limitations: source?.is_synthetic ? 'SYNTHETIC DATA, for development only' : undefined,
    },
  };
  return NextResponse.json({ data: summary, meta: { period, region, generated_at } });
}
