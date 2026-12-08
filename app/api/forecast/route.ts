import { NextResponse } from 'next/server';
import { mlClient } from '@/lib/mlClient';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  try {
    const data = await mlClient.forecast({
      region: body.region || 'All Ghana',
      horizonMonths: Number(body.horizonMonths) || 6,
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error('Forecast API error:', err);
    // No stand-in numbers: if the model cannot run, say so.
    return NextResponse.json({ error: 'Forecast unavailable' }, { status: 503 });
  }
}
