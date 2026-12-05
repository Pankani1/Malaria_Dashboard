// app/api/anomalies/route.ts
// GET /api/anomalies
// Returns detected statistical anomalies in surveillance data.
// Public endpoint. Language: "potential anomaly" — NOT "outbreak declared".

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get('region') || null;
  const requested = searchParams.get('severity');
  const severity = (['minor', 'moderate', 'major'] as const).find(s => s === requested) ?? null;

  try {
    const supabase = createClient();

    // Try anomalies table
    let query = supabase
      .from('anomalies')
      .select('*')
      .order('created_at', { ascending: false });

    if (region && region !== 'All Ghana') {
      query = query.eq('region_name', region);
    }
    if (severity) {
      query = query.eq('severity', severity);
    }

    const { data: storedAnomalies } = await query.limit(50);

    if (storedAnomalies && storedAnomalies.length > 0) {
      return NextResponse.json({
        data: storedAnomalies,
        meta: {
          count: storedAnomalies.length,
          note: 'Statistical anomalies detected — not confirmed outbreak declarations',
          generated_at: new Date().toISOString(),
        },
      });
    }

    // Try ML service anomaly endpoint
    try {
      const mlRes = await fetch(`${ML_SERVICE_URL}/anomalies${region ? `?region=${encodeURIComponent(region)}` : ''}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (mlRes.ok) {
        const mlData = await mlRes.json();
        return NextResponse.json({
          data: mlData.anomalies,
          meta: {
            method_description: mlData.method_description,
            source: 'fastapi-ml-service',
            note: 'Statistical anomalies detected — not confirmed outbreak declarations',
            generated_at: new Date().toISOString(),
          },
        });
      }
    } catch {
      // ML service unavailable — return empty with explanation
    }

    return NextResponse.json({
      data: [],
      meta: {
        note: 'No anomaly data available. Run the Python pipeline to generate anomaly detection.',
        generated_at: new Date().toISOString(),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
