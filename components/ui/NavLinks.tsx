'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Database, FileCheck2, LineChart, Lock, Siren, type LucideIcon } from 'lucide-react';

const GROUPS = [
  { label: 'Surveillance', items: [
    { href: '/dashboard', Icon: LineChart, text: 'Forecast' },
    { href: '/dashboard/anomalies', Icon: Siren, text: 'Potential anomalies' },
  ]},
  { label: 'Evidence', items: [
    { href: '/dashboard/data-sources', Icon: Database, text: 'Data sources' },
    { href: '/dashboard/imports', Icon: FileCheck2, text: 'Data imports' },
  ]},
  { label: 'Staff', items: [
    { href: '/admin', Icon: Lock, text: 'Staff area' },
  ]},
];

export function NavLinks({ horizontal = false }: { horizontal?: boolean }) {
  const path = usePathname();
  const active = (h: string) => (h === '/dashboard' ? path === h : path === h || path.startsWith(h + '/'));
  const link = (i: { href: string; Icon: LucideIcon; text: string }) => (
    <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}
      className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm whitespace-nowrap transition-colors
        ${active(i.href) ? 'bg-brand-400/10 font-semibold text-brand-400' : 'text-slate-300 hover:bg-slate-800/60'}`}>
      <i.Icon size={18} aria-hidden />{i.text}
    </Link>
  );
  if (horizontal) return <nav className="flex gap-1 overflow-x-auto px-2 pb-2">{GROUPS.flatMap((g) => g.items.map(link))}</nav>;
  return (
    <nav className="space-y-5">
      {GROUPS.map((g) => (
        <div key={g.label}>
          <p className="px-3 pb-1 text-xs font-semibold text-slate-500">{g.label}</p>
          <div className="space-y-0.5">{g.items.map(link)}</div>
        </div>
      ))}
    </nav>
  );
}
