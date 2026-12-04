import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Ghana Malaria Intelligence Platform | GHS Analytics',
  description: 'Ghana malaria intelligence platform combining surveillance data, WHO estimates, climate analysis, ML forecasting and statistical anomaly detection. Powered by Supabase and FastAPI.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark font-sans antialiased">
      <body className="bg-[#080d1a] text-slate-100 min-h-screen flex flex-col selection:bg-cyan-500 selection:text-slate-950">
        {/* Background Subtle Gradient Blobs */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl"></div>
          <div className="absolute top-1/3 -right-40 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl"></div>
        </div>

        {/* Header Navbar */}
        <header className="sticky top-0 z-50 bg-[#080d1a]/85 border-b border-slate-800/80 backdrop-blur-xl transition-all">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group flex-shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 via-teal-500 to-emerald-400 p-0.5 shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-all">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <span className="material-symbols-outlined text-cyan-400 text-lg group-hover:rotate-12 transition-transform">
                    health_and_safety
                  </span>
                </div>
              </div>
              <div className="hidden sm:block">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm tracking-tight text-white group-hover:text-cyan-400 transition-colors">
                    Ghana Malaria Intelligence
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    GHS
                  </span>
                </div>
                <span className="block text-[9px] text-slate-400 font-medium">
                  WHO • UNICEF • Supabase
                </span>
              </div>
            </Link>

            {/* Navigation */}
            <nav className="flex items-center gap-0.5 overflow-x-auto">
              {/* Analytics */}
              <Link href="/dashboard"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-cyan-400 text-base">monitoring</span>
                <span className="hidden md:inline">Forecast</span>
              </Link>

              <Link href="/risk-assessment"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-amber-400 text-base">clinical_notes</span>
                <span className="hidden md:inline">Risk Screen</span>
              </Link>

              <Link href="/image-diagnosis"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-emerald-400 text-base">biotech</span>
                <span className="hidden md:inline">Diagnosis</span>
              </Link>

              {/* Divider */}
              <span className="w-px h-5 bg-slate-800 mx-1 hidden sm:block" />

              <Link href="/cases"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-cyan-400 text-base">assignment</span>
                <span className="hidden md:inline">Cases</span>
              </Link>

              <Link href="/alerts"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-amber-400 text-base">notifications_active</span>
                <span className="hidden md:inline">Alerts</span>
              </Link>

              <Link href="/patients"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-amber-400 text-base">people</span>
                <span className="hidden md:inline">Patients</span>
              </Link>

              <Link href="/stock"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-purple-400 text-base">medication</span>
                <span className="hidden md:inline">Drug Stock</span>
              </Link>

              <Link href="/interventions"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-emerald-400 text-base">volunteer_activism</span>
                <span className="hidden md:inline">Interventions</span>
              </Link>

              {/* Divider */}
              <span className="w-px h-5 bg-slate-800 mx-1 hidden sm:block" />

              <Link href="/dashboard/anomalies"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-amber-500/40 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-amber-400 text-base">crisis_alert</span>
                <span className="hidden md:inline">Anomalies</span>
              </Link>

              <Link href="/dashboard/data-sources"
                className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent hover:border-emerald-500/40 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-emerald-400 text-base">verified</span>
                <span className="hidden md:inline">Data Sources</span>
              </Link>
            </nav>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 relative z-10 pb-16">{children}</main>

        {/* Footer */}
        <footer className="relative z-10 border-t border-slate-800/60 bg-[#060913] py-5 text-center text-xs text-slate-400">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="material-symbols-outlined text-cyan-400 text-base">verified</span>
              <span>© 2026 Ghana Malaria Analytics & Prediction System</span>
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                FastAPI ML Engine
              </span>
              <span className="text-slate-700">•</span>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
                Supabase Connected
              </span>
              <span className="text-slate-700">•</span>
              <span className="text-slate-500">16 Ghana Regions</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
