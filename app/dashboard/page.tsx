'use client';

import { useCallback, useEffect, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { GHANA_REGIONS, type ForecastResponse, type RegionRiskItem } from '@/lib/mlClient';
import { RegionalHeatmap } from '@/components/RegionalHeatmap';
import { ClimateCorrelationChart } from '@/components/ClimateCorrelationChart';

import { PageHeader, Panel, Stat, Notice } from '@/components/ui/Page';
import { ProvenanceBadge } from '@/components/ui/Provenance';

const FIELD = 'rounded-md border border-slate-700 bg-surface px-3 py-2 text-sm text-slate-50';
const BTN = 'rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50';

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

  const first = result?.forecast[0];
  return (
    <>
      <PageHeader title="Trends and forecast"
        lead="Monthly cases with a forecast whose error was measured on months the model had not seen." />
      <div className="mb-6">
        <Notice title="Development data">Every case figure here is synthetic. None is a real Ghana health statistic.</Notice>
      </div>

      <div className="mb-6 flex flex-wrap items-end gap-4 rounded-lg border border-slate-800 bg-slate-900 p-4">
        <label className="text-sm text-slate-400">
          <span className="mb-1 block">Region</span>
          <select className={FIELD} value={region} onChange={e => select(e.target.value)}>
            {GHANA_REGIONS.map(r => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="text-sm text-slate-400">
          <span className="mb-1 block">Months ahead</span>
          <select className={FIELD} value={horizon} onChange={e => setHorizon(Number(e.target.value))}>
            {[1, 3, 6, 9, 12].map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button className={`${BTN} bg-brand-400 !text-white`} style={{ color: '#fff' }} disabled={loading} onClick={() => load(region, horizon)}>
          {loading ? 'Forecasting…' : 'Run forecast'}
        </button>
        <button className={`${BTN} border border-slate-700 text-slate-100 hover:bg-slate-800/60`} disabled={!result} onClick={exportCsv}>
          Export CSV
        </button>
      </div>

      {error && <div role="alert" className="mb-6"><Notice title="Forecast unavailable">{error}</Notice></div>}

      {result && lastObserved && first && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label={`Cases, ${lastObserved.date}`} value={lastObserved.cases.toLocaleString()} sub="Latest month in the data"
              badge={<ProvenanceBadge kind="OBSERVED" synthetic />} />
            <Stat label={`Forecast, ${first.date}`} value={first.predictedCases.toLocaleString()}
              sub={`${first.lower.toLocaleString()} to ${first.upper.toLocaleString()}`} badge={<ProvenanceBadge kind="PREDICTED" />} />
            <Stat label="Test error (MAPE)" value={result.metrics.test.mape === null ? 'n/a' : `${result.metrics.test.mape}%`}
              sub={`MAE ${result.metrics.test.mae.toLocaleString()}, RMSE ${result.metrics.test.rmse.toLocaleString()}`} />
            <Stat label="Model" value={result.model} sub={`Trained ${result.training_period}`} />
          </div>

          <Panel title={`History and forecast, ${result.region}`}
            note={`${Math.round(result.metrics.interval_test_coverage * 100)}% of test values fell inside the ${result.metrics.interval_level * 100}% band`}>
            <p className="mb-4 max-w-3xl text-sm text-slate-400">
              Solid line: monthly history (synthetic). Dashed line and band: forecast and its {result.metrics.interval_level * 100}% interval.
              Coverage was measured over {result.metrics.test_period}. A forecast is not a count of confirmed cases.
            </p>
            <div className="h-80" role="img" aria-label={`Line chart of monthly cases and forecast for ${result.region}`}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart} margin={{ left: 0, right: 8 }}>
                  <CartesianGrid stroke="#DDE3E0" vertical={false} />
                  <XAxis dataKey="date" stroke="#6F7B76" tick={{ fontSize: 12, fill: '#54605B' }} minTickGap={32} />
                  <YAxis stroke="#6F7B76" tick={{ fontSize: 12, fill: '#54605B' }} width={56} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#C9D1CD', borderRadius: 6, fontSize: 13 }} />
                  <Legend wrapperStyle={{ fontSize: 13 }} />
                  <Area dataKey="range" stroke="none" fill="#633FA4" fillOpacity={0.14} name="Forecast interval" isAnimationActive={false} />
                  <Line dataKey="cases" stroke="#0F6B5C" strokeWidth={2} dot={false} name="History (synthetic)" isAnimationActive={false} />
                  <Line dataKey="predicted" stroke="#633FA4" strokeWidth={2} strokeDasharray="6 4" dot={false} name="Forecast" isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <ClimateCorrelationChart historyData={history} />
        </div>
      )}

      {regions.length > 0 && <div className="mt-6"><RegionalHeatmap regions={regions} selectedRegion={region} onSelectRegion={select} /></div>}
    </>
  );
}
