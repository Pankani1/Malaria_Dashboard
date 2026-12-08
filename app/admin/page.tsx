import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isStaffRole } from '@/lib/auth/roles';
import { signOut } from '../login/actions';

export const metadata: Metadata = { title: 'Staff area | Ghana Malaria Intelligence' };
export const dynamic = 'force-dynamic';

const RECORDS = [
  ['/cases', 'Case reports'],
  ['/alerts', 'Alert log'],
  ['/patients', 'Patient risk records'],
  ['/stock', 'Drug stock'],
  ['/interventions', 'Interventions'],
] as const;

export default async function AdminPage() {
  // Checked again here so the page does not depend on middleware alone.
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/admin');
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!isStaffRole(profile?.role)) redirect('/login?error=forbidden');

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Staff area</h1>
        <p className="text-xs text-slate-400">Signed in as {user.email} ({profile?.role})</p>
      </div>
      <ul className="divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900/80">
        {RECORDS.map(([href, label]) => (
          <li key={href}><Link href={href} className="block px-4 py-3 text-sm text-slate-200 hover:text-cyan-300">{label}</Link></li>
        ))}
      </ul>
      <p className="text-xs text-slate-500">Dataset, import and model management are not built yet.</p>
      <form action={signOut}><button className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold text-white">Sign out</button></form>
    </div>
  );
}
