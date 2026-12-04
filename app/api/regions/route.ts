// app/api/regions/route.ts
// GET /api/regions
// Returns list of Ghana's 16 administrative regions with summary stats.
// Public endpoint.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
  try {
    const supabase = createClient();

    // Try to get from regions table (intelligence schema)
    const { data: regions } = await supabase
      .from('regions')
      .select('id, name, code, capital, population_2021, area_km2, zone')
      .order('name');

    if (regions && regions.length > 0) {
      return NextResponse.json({
        data: regions,
        meta: { count: regions.length, generated_at: new Date().toISOString() },
      });
    }

    // Fallback: derive from case_reports distinct regions
    const { data: caseData } = await supabase
      .from('case_reports')
      .select('region')
      .order('region');

    const uniqueRegions = [...new Set((caseData || []).map(r => r.region))].map(name => ({
      name,
      code: null,
      capital: null,
      population_2021: null,
    }));

    return NextResponse.json({
      data: uniqueRegions,
      meta: { count: uniqueRegions.length, source: 'case_reports (fallback)', generated_at: new Date().toISOString() },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
