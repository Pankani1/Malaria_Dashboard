// app/api/environment/route.ts
// GET /api/environment
// Returns environmental observations (rainfall, temperature, humidity).
// Public endpoint.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get('region') || 'All Ghana';
  const startPeriod = searchParams.get('start') || '2023-01';
  const endPeriod = searchParams.get('end') || '2026-12';

  try {
    const supabase = createClient();

    // Try environmental_observations table
    let query = supabase
      .from('environmental_observations')
      .select('period, region_name, rainfall_mm, temp_mean_c, humidity_percent, ndvi, classification, source_id')
      .gte('period', startPeriod)
      .lte('period', endPeriod)
      .order('period', { ascending: true });

    if (region !== 'All Ghana') {
      query = query.eq('region_name', region);
    }

    const { data: envData } = await query.limit(300);

    if (envData && envData.length > 0) {
      return NextResponse.json({
        data: envData,
        meta: {
          region,
          period: `${startPeriod} to ${endPeriod}`,
          count: envData.length,
          source: 'environmental_observations',
          note: 'Environmental data from synthetic CHIRPS-like source. For production, integrate actual CHIRPS/ERA5 datasets.',
          generated_at: new Date().toISOString(),
        },
      });
    }

    // Fallback: extract from ghana_malaria_monthly CSV data via ML service
    // The ML service reads the CSV directly
    const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
    try {
      const mlRes = await fetch(
        `${ML_SERVICE_URL}/environment?region=${encodeURIComponent(region)}&start=${startPeriod}&end=${endPeriod}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (mlRes.ok) {
        const mlData = await mlRes.json();
        return NextResponse.json({
          data: mlData.data,
          meta: {
            source: 'fastapi-ml-service',
            note: 'SYNTHETIC climate data from ML service CSV. For production, integrate actual CHIRPS/ERA5 datasets.',
            generated_at: new Date().toISOString(),
          },
        });
      }
    } catch {
      // ML service unavailable
    }

    return NextResponse.json({
      data: [],
      meta: {
        note: 'No environmental data available. Run the Python pipeline to ingest environmental data.',
        generated_at: new Date().toISOString(),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
