// app/api/predictions/route.ts
// GET /api/predictions
// Returns ML model predictions from the predictions table or the FastAPI service.
// Public endpoint.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get('region') || 'All Ghana';
  const horizonMonths = parseInt(searchParams.get('horizon') || '6', 10);

  try {
    const supabase = createClient();

    // Check if stored predictions exist in DB
    const { data: storedPredictions } = await supabase
      .from('predictions')
      .select('*, model_runs(model_type, model_name, metrics, training_period_start, training_period_end, features)')
      .eq('region_name', region)
      .gte('period', new Date().toISOString().substring(0, 7))
      .order('period', { ascending: true })
      .limit(horizonMonths);

    if (storedPredictions && storedPredictions.length > 0) {
      const modelRun = storedPredictions[0].model_runs;
      return NextResponse.json({
        data: {
          region,
          predictions: storedPredictions,
          model: modelRun,
          classification: 'PREDICTED',
          note: 'These are ML model forecasts, not observed surveillance data.',
        },
        meta: { region, count: storedPredictions.length, generated_at: new Date().toISOString() },
      });
    }

    // Fall through to FastAPI ML service for live forecast
    const mlRes = await fetch(`${ML_SERVICE_URL}/forecast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ region, horizonMonths }),
      signal: AbortSignal.timeout(10000),
    });

    if (!mlRes.ok) throw new Error(`ML service responded ${mlRes.status}`);
    const mlData = await mlRes.json();

    return NextResponse.json({
      data: {
        ...mlData,
        classification: 'PREDICTED',
        note: 'These are ML model forecasts, not observed surveillance data.',
      },
      meta: { region, generated_at: new Date().toISOString(), source: 'fastapi-ml-service' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { error: `Prediction service unavailable: ${message}`, data: null },
      { status: 503 }
    );
  }
}
