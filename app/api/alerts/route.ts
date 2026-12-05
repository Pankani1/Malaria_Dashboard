import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Sends a real SMS, so it requires a signed-in analyst or admin.
export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { data: staff } = await supabase.rpc('is_staff');
  if (staff !== true) return NextResponse.json({ error: 'Not authorised' }, { status: 403 });

  const body = await request.json().catch(() => null);
  const region = typeof body?.region === 'string' ? body.region.slice(0, 40) : '';
  const phone = typeof body?.phone === 'string' ? body.phone.replace(/\s/g, '') : '';
  if (!region || !/^\+233\d{9}$/.test(phone)) {
    return NextResponse.json({ error: 'A region and a +233 phone number are required' }, { status: 400 });
  }

  const message =
    `Malaria dashboard notice (${region}): a statistical signal needs review. ` +
    'This is not an official outbreak declaration or a Ghana Health Service message.';

  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_PHONE_NUMBER: from } = process.env;
  const simulated = !(sid && token && from);
  let failed = false;
  if (!simulated) {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: phone, From: from!, Body: message }).toString(),
    });
    failed = !res.ok;
  }

  const { error } = await supabase.from('alert_logs').insert([{
    region,
    phone_number: phone,
    risk_level: 'REVIEW',
    predicted_cases: 0,
    message_body: message,
    // A simulated alert was never sent, so it is not logged as sent.
    status: failed ? 'failed' : simulated ? 'pending' : 'sent',
  }]);

  if (failed) return NextResponse.json({ error: 'SMS provider rejected the message' }, { status: 502 });
  return NextResponse.json({ success: true, simulated, logged: !error });
}
