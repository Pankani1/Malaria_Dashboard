import { NextResponse } from 'next/server';
import { mlClient } from '@/lib/mlClient';

export async function GET() {
  try {
    const data = await mlClient.getRiskAssessment();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('Risk API error:', err);
    return NextResponse.json({ error: 'Risk summary unavailable' }, { status: 503 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    try {
      const res = await mlClient.risk(body);
      return NextResponse.json(res);
    } catch {
      // Fallback patient risk calculation logic
      const { age, fever, travelHistory, bednetUse } = body;
      let score = 0.2;
      const topFactors: string[] = [];

      if (fever) {
        score += 0.4;
        topFactors.push('Presenting with acute fever');
      }
      if (age < 5) {
        score += 0.25;
        topFactors.push('Child under 5 years (high risk cohort)');
      }
      if (travelHistory) {
        score += 0.2;
        topFactors.push('Recent travel to endemic transmission zone');
      }
      if (!bednetUse) {
        score += 0.15;
        topFactors.push('Non-regular ITN bed net usage');
      }

      const finalScore = Math.min(0.98, Math.max(0.05, score));
      const riskLevel = finalScore > 0.65 ? 'high' : finalScore > 0.35 ? 'moderate' : 'low';

      return NextResponse.json({
        riskScore: finalScore,
        riskLevel,
        topFactors: topFactors.length > 0 ? topFactors : ['Standard baseline risk factors'],
      });
    }
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to process risk assessment' }, { status: 500 });
  }
}
