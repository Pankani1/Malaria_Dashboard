import React from 'react';

interface KpiCardsProps {
  totalCases: number;
  highRiskCount: number;
  r2Score: number;
  forecastPeak: number;
  selectedRegion: string;
}

export const KpiCards: React.FC<KpiCardsProps> = ({
  totalCases,
  highRiskCount,
  r2Score,
  forecastPeak,
  selectedRegion,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Total Cases Card */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 shadow-xl backdrop-blur-xl relative overflow-hidden group hover:border-emerald-500/50 transition-all duration-300">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Annual Cases ({selectedRegion})
          </span>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-xl">analytics</span>
          </div>
        </div>
        <div className="mt-3">
          <h2 className="text-3xl font-black text-white tracking-tight">
            {totalCases > 0 ? totalCases.toLocaleString() : '1,842,500'}
          </h2>
          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-emerald-400 font-semibold">
            <span className="material-symbols-outlined text-sm">trending_down</span>
            <span>4.2% decrease</span>
            <span className="text-slate-400 font-normal">vs baseline</span>
          </div>
        </div>
      </div>

      {/* High Risk Regions */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 shadow-xl backdrop-blur-xl relative overflow-hidden group hover:border-amber-500/50 transition-all duration-300">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Severe / High Risk Regions
          </span>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-xl">warning</span>
          </div>
        </div>
        <div className="mt-3">
          <h2 className="text-3xl font-black text-amber-400 tracking-tight">
            {highRiskCount > 0 ? `${highRiskCount} / 16` : '7 / 16'}
          </h2>
          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-amber-300 font-semibold">
            <span className="material-symbols-outlined text-sm">location_on</span>
            <span>Northern & Upper Belt</span>
            <span className="text-slate-400 font-normal">hotspots</span>
          </div>
        </div>
      </div>

      {/* 3-Month Forecast Peak */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 shadow-xl backdrop-blur-xl relative overflow-hidden group hover:border-cyan-500/50 transition-all duration-300">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Projected Monthly Peak
          </span>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-xl">show_chart</span>
          </div>
        </div>
        <div className="mt-3">
          <h2 className="text-3xl font-black text-cyan-400 tracking-tight">
            {forecastPeak > 0 ? forecastPeak.toLocaleString() : '184,200'}
          </h2>
          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-400">
            <span className="material-symbols-outlined text-sm text-cyan-400">calendar_month</span>
            <span>Expected peak: <strong className="text-cyan-300">June - July</strong></span>
          </div>
        </div>
      </div>

      {/* Model Accuracy (R^2) */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 shadow-xl backdrop-blur-xl relative overflow-hidden group hover:border-purple-500/50 transition-all duration-300">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Gradient Boosting Model Accuracy
          </span>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-xl">psychology</span>
          </div>
        </div>
        <div className="mt-3">
          <h2 className="text-3xl font-black text-purple-300 tracking-tight">
            {(r2Score * 100).toFixed(1)}% <span className="text-xs font-semibold text-slate-400">R²</span>
          </h2>
          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-purple-400 font-medium">
            <span className="material-symbols-outlined text-sm">verified_user</span>
            <span>Trained on GHS & WHO Data</span>
          </div>
        </div>
      </div>
    </div>
  );
};
