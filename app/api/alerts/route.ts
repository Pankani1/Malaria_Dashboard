import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Server-side Supabase client (uses env vars directly)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { region, phone, riskLevel, predictedCases } = body;

    if (!region || !phone) {
      return NextResponse.json(
        { error: 'Region and phone number are required.' },
        { status: 400 }
      );
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromPhone = process.env.TWILIO_PHONE_NUMBER;

    const alertMessage = `🚨 MALARIA OUTBREAK WARNING (${region.toUpperCase()}) 🚨\nRisk Level: ${riskLevel || 'HIGH'}. \nProjected Monthly Cases: ${predictedCases ? Number(predictedCases).toLocaleString() : '18,400'}.\nAction: Deploy IRS spraying teams and verify health center ACT stocks immediately.\n- Ghana Health Service Early Warning System`;

    let simulated = true;
    let sid: string | undefined;

    // Attempt live Twilio if configured
    if (accountSid && authToken && fromPhone) {
      simulated = false;
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
      const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64');
      const params = new URLSearchParams();
      params.append('To', phone);
      params.append('From', fromPhone);
      params.append('Body', alertMessage);

      const res = await fetch(twilioUrl, {
        method: 'POST',
        headers: { 'Authorization': authHeader, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });

      if (!res.ok) {
        const errText = await res.text();
        // Log failed alert to Supabase
        await supabase.from('alert_logs').insert([{
          region, phone_number: phone, risk_level: riskLevel || 'HIGH',
          predicted_cases: Number(predictedCases) || 0,
          message_body: alertMessage, status: 'failed',
        }]);
        return NextResponse.json({ error: `Twilio API error: ${errText}` }, { status: res.status });
      }
      const data = await res.json();
      sid = data.sid;
    } else {
      console.log(`[SIMULATED TWILIO SMS TO ${phone}]: ${alertMessage}`);
    }

    // Log alert to Supabase regardless of simulated/live
    await supabase.from('alert_logs').insert([{
      region,
      phone_number: phone,
      risk_level: riskLevel || 'HIGH',
      predicted_cases: Number(predictedCases) || 0,
      message_body: alertMessage,
      status: 'sent',
    }]);

    return NextResponse.json({
      success: true,
      simulated,
      sid,
      message: simulated
        ? `Alert dispatched (Simulated mode) & logged to Supabase. Target: ${phone}`
        : `Twilio SMS dispatched to ${phone} & logged to Supabase`,
    });

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
