import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HeartPulse } from 'lucide-react';
import { NavLinks } from '@/components/ui/NavLinks';

export const metadata: Metadata = {
  title: 'Ghana Malaria Intelligence',
  description: 'Malaria surveillance, forecasting and potential-anomaly review for Ghana. Development prototype; the figures shown are synthetic until real data is loaded.',
};

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-md bg-brand-400">
        <HeartPulse size={18} color="#fff" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block font-serif text-base font-semibold text-slate-50">Ghana Malaria Intelligence</span>
        <span className="block text-xs text-slate-400">Development prototype</span>
      </span>
    </Link>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="font-sans antialiased">
      <body className="min-h-screen bg-page text-slate-100">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">Skip to content</a>
        <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-8 border-r border-slate-800 bg-slate-900 px-4 py-5 md:flex">
          <Brand />
          <NavLinks />
          <p className="mt-auto text-xs leading-relaxed text-slate-500">
            Climate data: Weather data by{' '}
            <a className="underline" href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0).
          </p>
        </aside>
        <header className="border-b border-slate-800 bg-slate-900 pt-3 md:hidden">
          <div className="px-4 pb-2"><Brand /></div>
          <NavLinks horizontal />
        </header>
        <main id="main" className="md:pl-60">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</div>
        </main>
      </body>
    </html>
  );
}
