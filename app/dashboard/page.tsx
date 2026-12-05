'use client';

import { useCallback, useEffect, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { GHANA_REGIONS, type ForecastResponse, type RegionRiskItem } from '@/lib/mlClient';
import { RegionalHeatmap } from '@/components/RegionalHeatmap';
import { ClimateCorrelationChart } from '@/components/ClimateCorrelationChart';

const PANEL = 'bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5';
const FIELD = 'bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3 py-2';

export default function DashboardPage() {
  const [region, setRegion] = useState('All Ghana');
  const [horizon, setHorizon] = useState(6);
  const [result, setResult] = useState<ForecastResponse | null>(null);
  const [regions, setRegions] = useState<RegionRiskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (target: string, months: number) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region: target, horizonMonths: months }),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
    } catch {
      setResult(null);
      setError('Forecast unavailable. Check that the ML service is running and data has been generated.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load('All Ghana', 6);
    fetch('/api/risk')
      .then(res => (res.ok ? res.json() : null))
      .then(json => setRegions(json?.regions ?? []))
      .catch(() => setRegions([]));
  }, [load]);

  const select = (target: string) => {
    setRegion(target);
    load(target, horizon);
  };

  const history = result?.history ?? [];
  const lastObserved = history[history.length - 1];
  const chart = [
    ...history.map(h => ({ date: h.date, cases: h.cases })),
    ...(result?.forecast ?? []).map(f => ({ date: f.date, predicted: f.predictedCases, range: [f.lower, f.upper] })),
  ];

  const exportCsv = () => {
    if (!result) return;
    const rows = [
      'date,classification,cases,lower,upper,synthetic_source,model',
      ...history.map(h => `${h.date},SYNTHETIC,${h.cases},,,true,`),
      ...result.forecast.map(f => `${f.date},PREDICTED,${f.predictedCases},${f.lower},${f.upper},true,${result.model}`),
    ];
    const url = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `malaria_forecast_${result.region.replace(/\s+/g, '_')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cards = result && lastObserved ? [
    { label: `Cases, ${lastObserved.date}`, value: lastObserved.cases.toLocaleString(), note: 'Synthetic, not real surveillance' },
    { label: `Forecast, ${result.forecast[0].date}`, value: result.forecast[0].predictedCases.toLocaleString(), note: `PREDICTED: ${result.forecast[0].lower.toLocaleString()} to ${result.forecast[0].upper.toLocaleString()}` },
    { label: 'Test error (MAPE)', value: result.metrics.test.mape === null ? 'n/a' : `${result.metrics.test.mape}%`, note: `MAE ${result.metrics.test.mae.toLocaleString()}, RMSE ${result.metrics.test.rmse.toLocaleString()}` },
    { label: 'Model', value: result.model, note: `Trained ${result.training_period}` },
  ] : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 text-slate-100">
      <div>
        <h1 className="text-3xl font-black text-white">Malaria trends and forecast</h1>
        <p className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          Development data: every case and climate figure here is synthetic. None is a real Ghana health statistic.
        </p>
      </div>

      <div className={`${PANEL} flex flex-wrap items-end gap-4`}>
        <label className="text-xs text-slate-400">
          <span className="block mb-1">Region</span>
          <select className={FIELD} value={region} onChange={e => select(e.target.value)}>
            {GHANA_REGIONS.map(r => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="text-xs text-slate-400">
          <span className="block mb-1">Months ahead</span>
          <select className={FIELD} value={horizon} onChange={e => setHorizon(Number(e.target.value))}>
            {[1, 3, 6, 9, 12].map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50" disabled={loading} onClick={() => load(region, horizon)}>
          {loading ? 'Forecasting…' : 'Run forecast'}
        </button>
        <button className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold disabled:opacity-50" disabled={!result} onClick={exportCsv}>
          Export CSV
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}

      {result && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map(c => (
              <div key={c.label} className={PANEL}>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">{c.label}</p>
                <p className="mt-2 text-2xl font-black text-white">{c.value}</p>
                <p className="mt-1 text-xs text-slate-400">{c.note}</p>
              </div>
            ))}
          </div>

          <div className={PANEL}>
            <h2 className="text-lg font-bold">History and forecast ({result.region})</h2>
            <p className="mb-4 text-xs text-slate-400">
              Shaded band: {result.metrics.interval_level * 100}% empirical interval. It covered {Math.round(result.metrics.interval_test_coverage * 100)}% of
              values in the test period ({result.metrics.test_period}). Forecasts are not confirmed cases.
            </p>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area dataKey="range" stroke="none" fill="#f59e0b" fillOpacity={0.18} name="Prediction interval" />
                  <Line dataKey="cases" stroke="#38bdf8" strokeWidth={3} dot={false} name="Historical (synthetic)" />
                  <Line dataKey="predicted" stroke="#f59e0b" strokeWidth={3} strokeDasharray="5 5" name="Predicted" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <ClimateCorrelationChart historyData={history} />
        </>
      )}

      {regions.length > 0 && <RegionalHeatmap regions={regions} selectedRegion={region} onSelectRegion={select} />}
    </div>
  );
}
