import Link from 'next/link';

const FEATURE_CARDS = [
  {
    href: '/dashboard',
    icon: 'monitoring',
    iconColor: 'text-cyan-400',
    iconBg: 'bg-cyan-500/10 border-cyan-500/20',
    hoverBorder: 'hover:border-cyan-500/50',
    title: 'Outbreak Trends & Forecast',
    desc: 'Gradient Boosting time-series models predict 6-month regional malaria case surges with 95% confidence intervals.',
    cta: 'Launch Analytics Dashboard',
    ctaColor: 'text-cyan-400',
    badge: 'ML Powered',
    badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  },
  {
    href: '/risk-assessment',
    icon: 'clinical_notes',
    iconColor: 'text-amber-400',
    iconBg: 'bg-amber-500/10 border-amber-500/20',
    hoverBorder: 'hover:border-amber-500/50',
    title: 'Patient Risk Screening',
    desc: 'Random Forest algorithm evaluates symptoms, age vulnerability, travel history, and ITN usage. Saves to Supabase.',
    cta: 'Screen Patient Risk',
    ctaColor: 'text-amber-400',
    badge: 'Supabase',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
  {
    href: '/image-diagnosis',
    icon: 'biotech',
    iconColor: 'text-emerald-400',
    iconBg: 'bg-emerald-500/10 border-emerald-500/20',
    hoverBorder: 'hover:border-emerald-500/50',
    title: 'Blood Smear Classifier',
    desc: 'Computer vision classifies thin blood smear slides for Plasmodium falciparum. Logs every result to audit trail.',
    cta: 'Classify Slide Image',
    ctaColor: 'text-emerald-400',
    badge: 'AI Vision',
    badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  },
  {
    href: '/cases',
    icon: 'assignment',
    iconColor: 'text-cyan-400',
    iconBg: 'bg-cyan-500/10 border-cyan-500/20',
    hoverBorder: 'hover:border-cyan-500/50',
    title: 'Case Report Registry',
    desc: 'Submit and browse malaria case reports across all 16 Ghana regions. Persistent data via Supabase PostgreSQL.',
    cta: 'View Case Reports',
    ctaColor: 'text-cyan-400',
    badge: 'Supabase',
    badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  },
  {
    href: '/alerts',
    icon: 'notifications_active',
    iconColor: 'text-amber-400',
    iconBg: 'bg-amber-500/10 border-amber-500/20',
    hoverBorder: 'hover:border-amber-500/50',
    title: 'Alert Dispatch History',
    desc: 'Chronological log of all SMS outbreak warnings dispatched to GHS field surveillance officers via Twilio.',
    cta: 'View Alert Log',
    ctaColor: 'text-amber-400',
    badge: 'Twilio + DB',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
  {
    href: '/patients',
    icon: 'people',
    iconColor: 'text-purple-400',
    iconBg: 'bg-purple-500/10 border-purple-500/20',
    hoverBorder: 'hover:border-purple-500/50',
    title: 'Patient Records Log',
    desc: 'Searchable archive of all patient risk screenings with risk distribution analysis and CSV export.',
    cta: 'Browse Patient Records',
    ctaColor: 'text-purple-400',
    badge: 'Supabase',
    badgeBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  },
  {
    href: '/stock',
    icon: 'medication',
    iconColor: 'text-purple-400',
    iconBg: 'bg-purple-500/10 border-purple-500/20',
    hoverBorder: 'hover:border-purple-500/50',
    title: 'ACT Drug Stock Tracker',
    desc: 'Monitor Artemether-Lumefantrine inventory across health facilities. Alerts for critical stock and near-expiry drugs.',
    cta: 'Track Drug Inventory',
    ctaColor: 'text-purple-400',
    badge: 'Supply Chain',
    badgeBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  },
  {
    href: '/interventions',
    icon: 'volunteer_activism',
    iconColor: 'text-emerald-400',
    iconBg: 'bg-emerald-500/10 border-emerald-500/20',
    hoverBorder: 'hover:border-emerald-500/50',
    title: 'Interventions Tracker',
    desc: 'Log IRS spraying campaigns, LLIN bed net distributions, RDT deployments, and community outreach across all regions.',
    cta: 'View Interventions',
    ctaColor: 'text-emerald-400',
    badge: 'Field Ops',
    badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  },
];

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
        <span className="px-3.5 py-1.5 rounded-full bg-cyan-500/10 text-cyan-400 text-[11px] font-extrabold border border-cyan-500/20 uppercase tracking-widest inline-flex items-center gap-1.5 shadow-sm">
          <span className="material-symbols-outlined text-sm">shield</span>
          GHANA PUBLIC HEALTH SURVEILLANCE PLATFORM
        </span>
        <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight">
          Malaria Analytics, Forecasting &<br />
          <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">Supabase Intelligence Platform</span>
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          An end-to-end health surveillance platform integrating ML forecasting, patient risk screening, blood smear AI diagnosis, case reporting, drug stock tracking, and intervention management — all 16 Ghana regions, powered by Supabase.
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap pt-2">
          {['16 Regions', 'Supabase DB', 'ML Forecasting', 'AI Vision', 'Twilio Alerts'].map(t => (
            <span key={t} className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold border border-slate-700 uppercase tracking-wider">
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* Feature Cards Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 mb-12">
        {FEATURE_CARDS.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className={`group block rounded-2xl border border-slate-800/90 bg-slate-900/80 p-5 ${card.hoverBorder} hover:bg-slate-900 transition-all duration-300 shadow-xl backdrop-blur-xl relative overflow-hidden`}
          >
            {/* Glow */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />

            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center border group-hover:scale-110 transition-transform`}>
                <span className="material-symbols-outlined text-xl">{card.icon}</span>
              </div>
              <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider border ${card.badgeBg}`}>
                {card.badge}
              </span>
            </div>

            <h2 className={`font-extrabold text-sm text-white mb-1.5 group-hover:${card.ctaColor} transition-colors leading-snug`}>
              {card.title}
            </h2>
            <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
              {card.desc}
            </p>
            <span className={`text-[11px] font-bold ${card.ctaColor} flex items-center gap-1 group-hover:translate-x-1 transition-transform`}>
              <span>{card.cta}</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </span>
          </Link>
        ))}
      </div>

      {/* Platform Stats Footer Card */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { label: 'Administrative Regions', value: '16', icon: 'map', color: 'text-cyan-400' },
            { label: 'Database Tables', value: '6', icon: 'database', color: 'text-emerald-400' },
            { label: 'ML Models Active', value: '3', icon: 'psychology', color: 'text-amber-400' },
            { label: 'Platform Modules', value: '8', icon: 'apps', color: 'text-purple-400' },
          ].map(({ label, value, icon, color }) => (
            <div key={label} className="text-center">
              <span className={`material-symbols-outlined text-3xl ${color} mb-1`}>{icon}</span>
              <p className={`text-3xl font-black ${color}`}>{value}</p>
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mt-0.5">{label}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 pt-5 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-400 text-center sm:text-left">
            Ghana Health Service • WHO • UNICEF • Supabase PostgreSQL Platform
          </p>
          <Link
            href="/dashboard"
            className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-black px-6 py-2.5 rounded-xl text-xs shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">dashboard</span>
            <span>Open Main Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
