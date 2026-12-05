import type { Metadata } from 'next';
import { safeNext } from '@/lib/auth/redirect.mjs';
import { signIn, signOut } from './actions';

export const metadata: Metadata = { title: 'Staff sign in | Ghana Malaria Intelligence' };

const MESSAGES: Record<string, string> = {
  credentials: 'Sign-in failed. Check your email and password.',
  forbidden: 'This account does not have staff access. Ask an administrator.',
};

const FIELD = 'w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white';

export default function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  const message = searchParams.error ? MESSAGES[searchParams.error] : undefined;
  return (
    <div className="mx-auto max-w-sm px-4 py-16 space-y-4">
      <h1 className="text-2xl font-black text-white">Staff sign in</h1>
      <p className="text-xs text-slate-400">Accounts are created by an administrator. Public pages need no account.</p>
      {message && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{message}</p>}
      <form action={signIn} className="space-y-3">
        <input type="hidden" name="next" value={safeNext(searchParams.next)} />
        <label className="block text-xs text-slate-400">Email
          <input className={FIELD} type="email" name="email" autoComplete="username" required />
        </label>
        <label className="block text-xs text-slate-400">Password
          <input className={FIELD} type="password" name="password" autoComplete="current-password" required />
        </label>
        <button className="w-full rounded-xl bg-cyan-500 py-2 text-sm font-bold text-slate-950">Sign in</button>
      </form>
      {searchParams.error === 'forbidden' && (
        <form action={signOut}><button className="text-xs text-cyan-400 underline">Sign out of this account</button></form>
      )}
    </div>
  );
}
