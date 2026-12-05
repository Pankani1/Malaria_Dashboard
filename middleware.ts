// First line of defence for staff pages. The database (RLS) is what actually protects data.
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import type { Database } from '@/types/database';
import { isStaffRole } from '@/lib/auth/roles';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  // getUser() checks the token with Supabase; getSession() would trust the cookie.
  const { data: { user } } = await supabase.auth.getUser();
  const profile = user
    ? (await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()).data
    : null;
  if (user && isStaffRole(profile?.role)) return response;

  const url = request.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  url.searchParams.set('next', request.nextUrl.pathname);
  if (user) url.searchParams.set('error', 'forbidden');
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ['/admin/:path*', '/cases/:path*', '/alerts/:path*', '/patients/:path*', '/stock/:path*', '/interventions/:path*'],
};
