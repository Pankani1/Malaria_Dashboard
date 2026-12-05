import Link from 'next/link';

const FEATURE_CARDS = [
  {
    href: '/dashboard',
    icon: 'monitoring',
    iconColor: 'text-cyan-400',
    iconBg: 'bg-cyan-500/10 border-cyan-500/20',
    hoverBorder: 'hover:border-cyan-500/50',
    title: 'Trends and forecast',
    desc: 'Monthly case history with a forecast whose model is chosen and scored on held-out months.',
    cta: 'Open dashboard',
    ctaColor: 'text-cyan-400',
    badge: 'Synthetic data',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
  {
    href: '/dashboard/anomalies',
    icon: 'query_stats',
    iconColor: 'text-cyan-400',
    iconBg: 'bg-cyan-500/10 border-cyan-500/20',
    hoverBorder: 'hover:border-cyan-500/50',
    title: 'Potential anomalies',
    desc: 'Months that differ from the same-month baseline. Statistical signals, not outbreak declarations.',
    cta: 'Review signals',
    ctaColor: 'text-cyan-400',
    badge: 'Synthetic data',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
  {
    href: '/dashboard/data-sources',
    icon: 'source',
    iconColor: 'text-cyan-400',
    iconBg: 'bg-cyan-500/10 border-cyan-500/20',
    hoverBorder: 'hover:border-cyan-500/50',
    title: 'Data sources',
    desc: 'Where each dataset comes from, what it can support and what is not yet loaded.',
    cta: 'View provenance',
    ctaColor: 'text-cyan-400',
    badge: 'Synthetic data',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
];

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
        <span className="px-3.5 py-1.5 rounded-full bg-cyan-500/10 text-cyan-400 text-[11px] font-extrabold border border-cyan-500/20 uppercase tracking-widest inline-flex items-center gap-1.5 shadow-sm">
          <span className="material-symbols-outlined text-sm">shield</span>
          DEVELOPMENT PROTOTYPE
        </span>
        <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight">
          Malaria Analytics, Forecasting &<br />
          <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">Anomaly Detection for Ghana</span>
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          A portfolio project exploring malaria trends across Ghana's 16 regions. All case and climate figures are currently synthetic and are not real health statistics.
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap pt-2">
          {['16 Regions', 'Backtested forecasts', 'Synthetic data'].map(t => (
            <span key={t} className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold border border-slate-700 uppercase tracking-wider">
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* Feature Cards Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 mb-12">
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
    </div>
  );
}
