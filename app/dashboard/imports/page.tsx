import { createClient } from '@/lib/supabase/server';
import { PageHeader, Panel, Notice } from '@/components/ui/Page';
import { ProvenanceBadge } from '@/components/ui/Provenance';

export const dynamic = 'force-dynamic';

type ImportRow = {
  import_id: string; source_name: string; organization: string; is_synthetic: boolean;
  dataset_name: string | null; dataset_version: string | null; source_url: string | null; license: string | null;
  retrieval_date: string; data_period_start: string | null; data_period_end: string | null; pipeline_version: string | null;
};
type EstimateRow = { period_start: string; value: number; lower_bound: number | null; upper_bound: number | null;
  indicators: { code: string; name: string } | null };

const fmtDate = (d: string | null) => (d ? d.slice(0, 10) : 'n/a');
const fmtNum = (n: number | null) => (n === null ? 'n/a' : Math.round(n).toLocaleString());

export default async function ImportsPage() {
  const supabase = createClient();
  // Untyped on purpose: these relations are read-only views of the provenance model (migration 003).
  const db = supabase as any;
  const [imports, estimates] = await Promise.all([
    db.from('import_provenance').select('*').order('retrieval_date', { ascending: false }).limit(50),
    db.from('indicator_values')
      .select('period_start,value,lower_bound,upper_bound,indicators!inner(code,name)')
      .in('indicators.code', ['who_estimated_cases', 'who_estimated_deaths'])
      .order('period_start', { ascending: false }).limit(60),
  ]);
  const rows: ImportRow[] = imports.data ?? [];
  const est: EstimateRow[] = estimates.data ?? [];
  const failed = imports.error || estimates.error;

  return (
    <>
      <PageHeader title="Data imports"
        lead="Every dataset that reached the database: where it came from, when it was retrieved and which pipeline version loaded it." />
      {failed && <div className="mb-6" role="alert"><Notice title="Could not read the database">
        {(imports.error ?? estimates.error)?.message}</Notice></div>}

      <Panel title="Completed imports" className="mb-6">
        {rows.length === 0 ? (
          <p className="text-sm text-slate-400">
            Nothing has been imported yet. Run the pipeline (see docs/DATA_PIPELINE.md) and each run will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>{['Source', 'Dataset', 'Period', 'Retrieved', 'Pipeline', 'Licence'].map(h =>
                  <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map(r => (
                  <tr key={r.import_id} className="align-top">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-50">{r.source_name}</p>
                      <p className="text-slate-400">{r.organization}</p>
                      {r.is_synthetic && <ProvenanceBadge kind="OBSERVED" synthetic />}
                    </td>
                    <td className="py-3 pr-4">{r.dataset_name ?? 'n/a'}<br /><span className="text-slate-400">{r.dataset_version}</span></td>
                    <td className="py-3 pr-4 whitespace-nowrap">{fmtDate(r.data_period_start)} to {fmtDate(r.data_period_end)}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">{fmtDate(r.retrieval_date)}</td>
                    <td className="py-3 pr-4">{r.pipeline_version ?? 'n/a'}</td>
                    <td className="py-3 pr-4">{r.license ?? 'n/a'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="WHO estimates for Ghana" note={<ProvenanceBadge kind="ESTIMATED" />}>
        <p className="mb-4 max-w-2xl text-sm text-slate-400">
          Modelled national estimates with WHO&apos;s own uncertainty interval. They are not counts of reported cases and are
          never combined with Ghana Health Service figures.
        </p>
        {est.length === 0 ? (
          <p className="text-sm text-slate-400">No WHO estimates loaded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr><th className="py-2 pr-4 font-medium">Year</th><th className="py-2 pr-4 font-medium">Indicator</th>
                  <th className="py-2 pr-4 text-right font-medium">Estimate</th><th className="py-2 text-right font-medium">Interval</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800 tabular-nums">
                {est.map((e, i) => (
                  <tr key={i}>
                    <td className="py-2 pr-4">{e.period_start.slice(0, 4)}</td>
                    <td className="py-2 pr-4">{e.indicators?.name}</td>
                    <td className="py-2 pr-4 text-right">{fmtNum(e.value)}</td>
                    <td className="py-2 text-right text-slate-400">{fmtNum(e.lower_bound)} to {fmtNum(e.upper_bound)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
