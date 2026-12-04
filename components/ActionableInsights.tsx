import React from 'react';

interface ActionableInsightsProps {
  selectedRegion: string;
}

export const ActionableInsights: React.FC<ActionableInsightsProps> = ({ selectedRegion }) => {
  return (
    <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl mb-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-5">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-amber-400">lightbulb</span>
            <span>Public Health Recommendations & Intervention Strategy ({selectedRegion})</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Data-backed intervention timing for Ghana Health Service & National Malaria Elimination Programme (NMEP).
          </p>
        </div>
        <span className="text-[11px] px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 font-semibold border border-cyan-500/30 flex items-center gap-1.5">
          <span className="material-symbols-outlined text-sm">published_with_changes</span>
          Updated 2026 Strategy
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Recommendation 1 */}
        <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-4 hover:border-cyan-500/50 transition-all duration-300 group">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20 mb-3 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-xl">shield</span>
          </div>
          <h4 className="font-bold text-sm text-white mb-1.5 group-hover:text-cyan-300 transition-colors">
            Pre-Monsoon Net Distribution
          </h4>
          <p className="text-xs text-slate-300 leading-relaxed">
            Distribute Long-Lasting Insecticidal Nets (LLINs) in <span className="text-cyan-300 font-semibold">{selectedRegion}</span> in <strong>April – May</strong> prior to the main rainy season peak to maximize household coverage.
          </p>
        </div>

        {/* Recommendation 2 */}
        <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-4 hover:border-amber-500/50 transition-all duration-300 group">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20 mb-3 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-xl">sanitizer</span>
          </div>
          <h4 className="font-bold text-sm text-white mb-1.5 group-hover:text-amber-300 transition-colors">
            Indoor Residual Spraying (IRS)
          </h4>
          <p className="text-xs text-slate-300 leading-relaxed">
            Deploy IRS teams to high-density vector breeding districts 45 days prior to predicted peak case surges (June-July) to suppress adult mosquito population densities.
          </p>
        </div>

        {/* Recommendation 3 */}
        <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-4 hover:border-emerald-500/50 transition-all duration-300 group">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 mb-3 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-xl">vaccines</span>
          </div>
          <h4 className="font-bold text-sm text-white mb-1.5 group-hover:text-emerald-300 transition-colors">
            SMC & Clinical Buffer Stock
          </h4>
          <p className="text-xs text-slate-300 leading-relaxed">
            Ensure adequate buffer stocks of Seasonal Malaria Chemoprevention (SMC) treatments for under-5 children and Artemisinin-based Combination Therapy (ACT) at health centers.
          </p>
        </div>
      </div>
    </div>
  );
};
