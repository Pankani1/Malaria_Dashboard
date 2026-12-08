import React from 'react';
import { RegionRiskItem } from '@/lib/mlClient';

interface RegionalHeatmapProps {
  regions: RegionRiskItem[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
}

export const RegionalHeatmap: React.FC<RegionalHeatmapProps> = ({
  regions,
  selectedRegion,
  onSelectRegion,
}) => {
  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Severe':
        return 'bg-red-500/10 border-red-500/40 text-red-300 hover:bg-red-500/20';
      case 'High':
        return 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20';
      case 'Moderate':
        return 'bg-yellow-500/10 border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/20';
      default:
        return 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20';
    }
  };

  const getBadgeColor = (level: string) => {
    switch (level) {
      case 'Severe':
        return 'bg-red-500 text-white';
      case 'High':
        return 'bg-amber-500 text-slate-950';
      case 'Moderate':
        return 'bg-yellow-500 text-slate-950';
      default:
        return 'bg-emerald-500 text-slate-950';
    }
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800/80 mb-5 gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-cyan-400">map</span>
            <span>Incidence by region, latest calendar year to date (synthetic, CALCULATED)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Select a region to forecast it. Bands use unvalidated thresholds on generated data.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-red-400">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-sm shadow-red-500/50"></span> Severe
          </span>
          <span className="flex items-center gap-1.5 text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm shadow-amber-500/50"></span> High
          </span>
          <span className="flex items-center gap-1.5 text-yellow-400">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 shadow-sm shadow-yellow-500/50"></span> Moderate
          </span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50"></span> Low
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {regions.map((r) => {
          const isSelected = selectedRegion === r.region;
          return (
            <button
              key={r.region}
              onClick={() => onSelectRegion(r.region)}
              className={`p-4 rounded-xl border text-left transition-all relative group ${getRiskColor(
                r.risk_level
              )} ${
                isSelected
                  ? 'ring-2 ring-cyan-400 border-cyan-400 scale-[1.02] shadow-lg shadow-cyan-500/10'
                  : 'hover:scale-[1.01]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm text-white truncate group-hover:text-cyan-300 transition-colors">
                  {r.region}
                </span>
                <span
                  className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider ${getBadgeColor(
                    r.risk_level
                  )}`}
                >
                  {r.risk_level}
                </span>
              </div>

              <div className="space-y-1 text-xs text-slate-300">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">speed</span> Rate:
                  </span>
                  <span className="font-semibold text-white">{r.incidence_rate_per_100k} /100k</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">group</span> Cases:
                  </span>
                  <span className="font-semibold text-white">{r.cases.toLocaleString()}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
