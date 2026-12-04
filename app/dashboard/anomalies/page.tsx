// app/dashboard/anomalies/page.tsx
// Anomaly Detection Page
// Displays statistical anomalies in surveillance data.
// LANGUAGE POLICY: "Potential anomaly detected" — not "outbreak declared"

import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Anomaly Detection | Ghana Malaria Intelligence',
  description: 'Statistical anomaly detection in Ghana malaria surveillance data using z-score and seasonal baseline methods.',
};

async function getAnomalies() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const res = await fetch(`${baseUrl}/api/anomalies`, {
      cache: 'no-store',
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Return empty structure if service unavailable
  }
  return { data: [], meta: { note: 'Anomaly detection service unavailable' } };
}

const SEVERITY_STYLES = {
  major: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-300', badge: 'bg-red-500/20 text-red-300', icon: 'crisis_alert' },
  moderate: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-300', badge: 'bg-orange-500/20 text-orange-300', icon: 'warning' },
  minor: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-300', badge: 'bg-amber-500/20 text-amber-300', icon: 'info' },
};

export default async function AnomaliesPage() {
  const { data: anomalies, meta } = await getAnomalies();
  const hasAnomalies = Array.isArray(anomalies) && anomalies.length > 0;

  const majorCount = hasAnomalies ? anomalies.filter((a: { severity: string }) => a.severity === 'major').length : 0;
  const moderateCount = hasAnomalies ? anomalies.filter((a: { severity: string }) => a.severity === 'moderate').length : 0;
  const minorCount = hasAnomalies ? anomalies.filter((a: { severity: string }) => a.severity === 'minor').length : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-bold border border-amber-500/20 uppercase tracking-wider flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">query_stats</span>
            Statistical Analysis
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-bold border border-slate-700 uppercase tracking-wider">
            Seasonal Baseline Z-Score
          </span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">Anomaly Detection</h1>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl">
          Statistical anomalies detected in malaria surveillance data using seasonal baseline z-score analysis.
          Anomalies require verification by qualified public health personnel before action.
        </p>
      </div>

      {/* Critical Language Notice */}
      <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex items-start gap-3">
        <span className="material-symbols-outlined text-cyan-400 text-xl flex-shrink-0 mt-0.5">policy</span>
        <div>
          <p className="text-xs font-bold text-cyan-300 mb-1">Language Policy</p>
          <p className="text-xs text-slate-400 leading-relaxed">
            Anomalies detected here are <strong className="text-white">statistical signals only</strong> — not official outbreak
            declarations. Potential causes include: data entry errors, changes in reporting completeness, genuine increases in
            transmission, or population movement. Official outbreak designations require a separate, authoritative public health
            assessment process by the Ghana Health Service.
          </p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { count: majorCount, label: 'Major Signals', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', icon: 'crisis_alert' },
          { count: moderateCount, label: 'Moderate Signals', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20', icon: 'warning' },
          { count: minorCount, label: 'Minor Signals', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', icon: 'info' },
        ].map(({ count, label, color, bg, icon }) => (
          <div key={label} className={`rounded-2xl border ${bg} p-4 text-center`}>
            <span className={`material-symbols-outlined text-2xl ${color} mb-1`}>{icon}</span>
            <p className={`text-3xl font-black ${color}`}>{count}</p>
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Method Description */}
      {meta?.method_description && (
        <div className="bg-slate-900/80 border border-slate-800/90 rounded-xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">function</span>
            Detection Method
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">{meta.method_description}</p>
        </div>
      )}

      {/* Anomaly List */}
      {!hasAnomalies ? (
        <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-12 text-center">
          <span className="material-symbols-outlined text-4xl text-slate-600 mb-3">search_off</span>
          <p className="text-slate-400 text-sm font-medium">No anomalies detected</p>
          <p className="text-slate-600 text-xs mt-1">
            {meta?.note || 'Start the FastAPI ML service to enable anomaly detection.'}
          </p>
          <div className="mt-4 text-xs text-slate-600 font-mono bg-slate-950 rounded-xl p-3 text-left inline-block">
            <p>cd ml-service</p>
            <p>uvicorn app.main:app --reload --port 8000</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {anomalies.map((anomaly: {
            id: string; region: string; period: string; severity: 'major' | 'moderate' | 'minor';
            observed_cases: number; expected_cases: number; z_score: number; deviation_percent: number;
            method: string; description: string;
          }, i: number) => {
            const style = SEVERITY_STYLES[anomaly.severity];
            return (
              <div key={anomaly.id || i} className={`rounded-2xl border ${style.border} ${style.bg} p-5`}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`material-symbols-outlined text-xl ${style.text}`}>{style.icon}</span>
                    <div>
                      <h3 className="font-bold text-white text-sm">
                        Potential anomaly — {anomaly.region}
                      </h3>
                      <p className="text-xs text-slate-400">{anomaly.period}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${style.badge}`}>
                    {anomaly.severity}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-0.5">Observed</p>
                    <p className="font-bold text-white text-sm">{anomaly.observed_cases?.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-0.5">Baseline Expected</p>
                    <p className="font-bold text-slate-300 text-sm">{anomaly.expected_cases?.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-0.5">Z-Score</p>
                    <p className={`font-bold text-sm ${style.text}`}>{anomaly.z_score?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-0.5">Deviation</p>
                    <p className={`font-bold text-sm ${style.text}`}>{anomaly.deviation_percent > 0 ? '+' : ''}{anomaly.deviation_percent?.toFixed(0)}%</p>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed border-t border-slate-800/60 pt-3">
                  {anomaly.description}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Important Footer Note */}
      <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
        <p className="text-xs text-slate-500">
          Anomaly detection is powered by the FastAPI ML service using the synthetic development dataset.
          Findings above are statistical signals generated from simulated data and do not represent real epidemiological events.
          Data source: <span className="text-slate-400">Synthetic GHS-like surveillance data (2018–2026)</span>
        </p>
      </div>
    </div>
  );
}
