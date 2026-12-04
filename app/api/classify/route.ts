import { NextRequest, NextResponse } from 'next/server';
import { mlClient } from '@/lib/mlClient';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64 } = body;

    if (!imageBase64) {
      return NextResponse.json({ error: 'imageBase64 is required' }, { status: 400 });
    }

    const result = await mlClient.classify({ imageBase64 });
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('classify route error:', err);
    return NextResponse.json({ error: 'Failed to classify image' }, { status: 502 });
  }
}
