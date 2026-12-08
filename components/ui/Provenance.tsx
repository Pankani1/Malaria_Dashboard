import { Calculator, CheckCircle2, SlidersHorizontal, TrendingUp, type LucideIcon } from 'lucide-react';

export type Classification = 'OBSERVED' | 'ESTIMATED' | 'CALCULATED' | 'PREDICTED';

const META: Record<Classification, { label: string; hint: string; cls: string; Icon: LucideIcon }> = {
  OBSERVED:   { label: 'Observed',   Icon: CheckCircle2, cls: 'text-observed bg-observed/10 border-observed/30',
                hint: 'Counted or measured and reported by the source.' },
  ESTIMATED:  { label: 'Estimated',  Icon: SlidersHorizontal,         cls: 'text-estimated bg-estimated/10 border-estimated/30',
                hint: 'Modelled by the source organisation; carries uncertainty.' },
  CALCULATED: { label: 'Calculated', Icon: Calculator,    cls: 'text-calculated bg-calculated/10 border-calculated/30',
                hint: 'Derived by this platform from other values.' },
  PREDICTED:  { label: 'Predicted',  Icon: TrendingUp,  cls: 'text-predicted bg-predicted/10 border-predicted/30',
                hint: 'Forecast by a model; not an observation.' },
};

/** Icon and word, never colour alone. */
export function ProvenanceBadge({ kind, synthetic = false }: { kind: Classification; synthetic?: boolean }) {
  const m = META[kind];
  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      <span title={m.hint} className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${m.cls}`}>
        <m.Icon size={14} aria-hidden />
        {m.label}
      </span>
      {synthetic && (
        <span className="inline-flex items-center rounded-md border border-bad-400/40 bg-bad-400/10 px-2 py-0.5 text-xs font-semibold text-bad-400">
          Synthetic
        </span>
      )}
    </span>
  );
}

export function ProvenanceLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400" aria-label="How values are classified">
      {(Object.keys(META) as Classification[]).map((k) => (
        <li key={k} className="flex items-center gap-2"><ProvenanceBadge kind={k} /><span>{META[k].hint}</span></li>
      ))}
    </ul>
  );
}
