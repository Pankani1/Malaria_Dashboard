'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/auth/redirect.mjs';

export async function signIn(formData: FormData) {
  const next = safeNext(formData.get('next'));
  const { error } = await createClient().auth.signInWithPassword({
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  });
  // One message for every failure, so the form does not reveal which accounts exist.
  if (error) redirect(`/login?error=credentials&next=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function signOut() {
  await createClient().auth.signOut();
  redirect('/login');
}
