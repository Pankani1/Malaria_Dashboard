'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { GHANA_REGIONS } from '@/lib/mlClient';

export default function RiskAssessmentPage() {
  const [form, setForm] = useState({
    age: 25,
    fever: false,
    travelHistory: false,
    bednetUse: true,
    region: 'Ashanti',
  });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    setSaved(false);

    let resultData: any = null;

    try {
      const res = await fetch('/api/risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Request failed');
      resultData = await res.json();
    } catch {
      // Local fallback scoring
      const baseScore = form.fever ? 0.45 : 0.1;
      const travelBonus = form.travelHistory ? 0.25 : 0;
      const bednetMitigation = form.bednetUse ? -0.15 : 0.1;
      const ageRisk = form.age < 5 ? 0.2 : form.age < 15 ? 0.1 : 0;
      const riskScore = Math.min(0.98, Math.max(0.05, baseScore + travelBonus + bednetMitigation + ageRisk));
      const riskLevel = riskScore > 0.65 ? 'high' : riskScore > 0.35 ? 'moderate' : 'low';
      const topFactors: string[] = [];
      if (form.fever) topFactors.push('Presenting with acute fever (>37.5°C)');
      if (form.age < 5) topFactors.push('Age under 5 — high clinical vulnerability group');
      if (form.travelHistory) topFactors.push('Recent travel to endemic transmission zone');
      if (!form.bednetUse) topFactors.push('No ITN bed net protection recorded');
      if (form.age < 15 && form.age >= 5) topFactors.push('Age 5–14 — moderate vulnerability bracket');
      resultData = { riskScore, riskLevel, topFactors };
      setError('Using a rule-based score, not a trained or clinically validated model.');
    }

    setResult(resultData);

    // Save to Supabase
    try {
      const { error: saveError } = await supabase.from('patient_risk_logs').insert([{
        age: form.age,
        region: form.region,
        fever: form.fever,
        travel_history: form.travelHistory,
        bednet_use: form.bednetUse,
        risk_score: resultData.riskScore,
        risk_level: resultData.riskLevel,
        top_factors: resultData.topFactors || [],
      }]);
      if (saveError) throw saveError;
      setSaved(true);
    } catch (dbErr) {
      console.warn('Could not save to Supabase', dbErr);
    }

    setLoading(false);
  }

  const levelColor =
    result?.riskLevel === 'high'
      ? 'text-red-400'
      : result?.riskLevel === 'moderate'
      ? 'text-amber-400'
      : 'text-emerald-400';

  const levelBg =
    result?.riskLevel === 'high'
      ? 'bg-red-500/10 border-red-500/30'
      : result?.riskLevel === 'moderate'
      ? 'bg-amber-500/10 border-amber-500/30'
      : 'bg-emerald-500/10 border-emerald-500/30';

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <span className="material-symbols-outlined text-amber-400 text-3xl">clinical_notes</span>
          <span>Patient Risk Assessment Screening</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Random Forest screening tool to estimate individual malaria risk. Results are automatically saved to Supabase for audit tracking.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-4 bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-sm text-cyan-400">person</span> Patient Age
            </label>
            <input
              type="number"
              min={0} max={120}
              value={form.age}
              onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 w-full text-sm text-white focus:ring-2 focus:ring-amber-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-sm text-cyan-400">location_on</span> Patient Region
            </label>
            <select
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 w-full text-sm text-white focus:ring-2 focus:ring-amber-500 outline-none"
            >
              {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          {[
            { key: 'fever', label: 'Currently presenting with acute fever (>37.5°C)', icon: 'thermostat' },
            { key: 'travelHistory', label: 'Recent travel to high-transmission endemic zone', icon: 'flight_takeoff' },
            { key: 'bednetUse', label: 'Regular use of Insecticide-Treated Nets (ITNs)', icon: 'bed' },
          ].map(({ key, label, icon }) => (
            <label key={key} className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition-colors cursor-pointer">
              <input
                type="checkbox"
                checked={(form as any)[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-slate-900 border-slate-700"
              />
              <span className="material-symbols-outlined text-slate-400 text-lg">{icon}</span>
              <span className="text-xs text-slate-200 font-medium">{label}</span>
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-5 py-3 rounded-xl text-xs w-full transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10"
        >
          <span className="material-symbols-outlined text-base">{loading ? 'sync' : 'analytics'}</span>
          <span>{loading ? 'Processing Screening Model...' : 'Calculate Patient Risk Score'}</span>
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-base">warning</span>
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className={`bg-slate-900/80 border rounded-2xl p-6 shadow-xl backdrop-blur-xl space-y-4 ${levelBg}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Screening Result</span>
            <div className="flex items-center gap-2">
              {saved && (
                <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  <span className="material-symbols-outlined text-xs">cloud_done</span>
                  Saved to DB
                </span>
              )}
              <span className={`text-xs font-extrabold px-2.5 py-1 rounded-md uppercase tracking-wider bg-slate-950 border border-slate-800 ${levelColor}`}>
                {result.riskLevel} Risk
              </span>
            </div>
          </div>

          <div>
            <p className={`text-4xl font-black ${levelColor}`}>
              {(result.riskScore * 100).toFixed(0)}%
            </p>
            <p className="text-xs text-slate-400 mt-1">Calculated malaria risk score index</p>
          </div>

          {/* Risk gauge bar */}
          <div className="bg-slate-950 rounded-full h-2.5 overflow-hidden">
            <div
              className={`h-2.5 rounded-full transition-all duration-700 ${result.riskLevel === 'high' ? 'bg-red-500' : result.riskLevel === 'moderate' ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${(result.riskScore * 100).toFixed(0)}%` }}
            />
          </div>

          {result.topFactors && result.topFactors.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm text-amber-400">fact_check</span> Top Contributing Factors
              </p>
              <ul className="space-y-1.5">
                {result.topFactors.map((f: string) => (
                  <li key={f} className="text-xs text-slate-300 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 flex-shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommendation */}
          <div className="pt-3 border-t border-slate-800/80">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Clinical Recommendation</p>
            <p className="text-xs text-slate-300">
              {result.riskLevel === 'high'
                ? '⚠️ Immediate RDT testing recommended. Administer ACT therapy if positive. Priority referral for children under 5.'
                : result.riskLevel === 'moderate'
                ? 'Conduct RDT testing within 24 hours. Monitor symptoms. Ensure ITN bed net use tonight.'
                : '✅ Low malaria risk at this time. Continue bed net use. Return if fever develops.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
