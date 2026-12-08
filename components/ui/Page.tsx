import type { ReactNode } from 'react';

export function PageHeader({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-6 mb-6 border-b border-slate-800">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-medium text-slate-50">{title}</h1>
        {lead && <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{lead}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ title, note, children, className = '' }:
  { title?: string; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-slate-800 bg-slate-900 ${className}`}>
      {(title || note) && (
        <header className="flex items-baseline justify-between gap-4 px-5 pt-4">
          {title && <h2 className="text-lg font-medium text-slate-50">{title}</h2>}
          {note && <div className="text-xs text-slate-400">{note}</div>}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, badge }: { label: string; value: string; sub?: string; badge?: ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="text-xs font-medium text-slate-400">{label}</div>
      <div className="mt-1 text-3xl font-serif font-medium tabular-nums text-slate-50">{value}</div>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-400"><span>{sub}</span>{badge}</div>
    </div>
  );
}

export function Notice({ tone = 'warn', title, children }:
  { tone?: 'warn' | 'info'; title: string; children?: ReactNode }) {
  const c = tone === 'warn' ? 'border-warn-400/40 bg-warn-400/10' : 'border-brand-400/30 bg-brand-400/10';
  return (
    <div role="note" className={`rounded-lg border px-4 py-3 text-sm ${c}`}>
      <p className="font-semibold text-slate-50">{title}</p>
      {children && <p className="mt-0.5 text-slate-300 leading-relaxed">{children}</p>}
    </div>
  );
}
