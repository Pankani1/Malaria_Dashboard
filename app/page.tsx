import Link from 'next/link';
import { PageHeader, Panel, Notice } from '@/components/ui/Page';
import { ProvenanceBadge, ProvenanceLegend, type Classification } from '@/components/ui/Provenance';

// Status is stated by hand because it describes the repository, not the database. Update when real data is loaded.
const STATUS: { name: string; kind: Classification; state: string; ready: boolean }[] = [
  { name: 'Reported malaria cases by region (Ghana Health Service)', kind: 'OBSERVED', state: 'Not loaded. Needs an authorised DHIS2 export; synthetic stand-in shown.', ready: false },
  { name: 'WHO estimated cases and deaths, national', kind: 'ESTIMATED', state: 'Loader built and tested on fixtures. Not yet run against WHO.', ready: false },
  { name: 'Rainfall, temperature, humidity by region (ERA5 via Open-Meteo)', kind: 'ESTIMATED', state: 'Loader built and tested on fixtures. Not yet run against Open-Meteo.', ready: false },
  { name: '2021 census population by region', kind: 'OBSERVED', state: 'File ready, figures awaiting verification against the GSS publication.', ready: false },
  { name: 'Forecasts', kind: 'PREDICTED', state: 'Running on synthetic history, scored on held-out months.', ready: true },
];

const ENTRY = [
  { href: '/dashboard', title: 'Forecast', text: 'Monthly history, a forecast and its measured error.' },
  { href: '/dashboard/anomalies', title: 'Potential anomalies', text: 'Months that differ from the same-month baseline, for review.' },
  { href: '/dashboard/data-sources', title: 'Data sources', text: 'Origin, method, licence and limits of every dataset.' },
];

export default function Home() {
  return (
    <>
      <PageHeader
        title="Malaria surveillance for Ghana"
        lead="Trends, forecasts and statistical signals across the 16 regions, with every number labelled by where it came from."
      />
      <div className="mb-8">
        <Notice title="The case figures on this site are synthetic.">
          They were generated to exercise the platform and are not Ghana Health Service data. Real sources are listed below with their current status.
        </Notice>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        {ENTRY.map((e) => (
          <Link key={e.href} href={e.href}
            className="group rounded-lg border border-slate-800 bg-slate-900 p-5 transition-colors hover:border-brand-400">
            <h2 className="text-lg font-medium text-slate-50 group-hover:text-brand-400">{e.title}</h2>
            <p className="mt-1 text-sm text-slate-400 leading-relaxed">{e.text}</p>
          </Link>
        ))}
      </div>

      <Panel title="Where each number comes from" className="mb-8">
        <ProvenanceLegend />
      </Panel>

      <Panel title="Data status">
        <ul className="divide-y divide-slate-800">
          {STATUS.map((s) => (
            <li key={s.name} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-3 first:pt-0 last:pb-0">
              <div className="max-w-xl">
                <p className="text-sm font-medium text-slate-50">{s.name}</p>
                <p className="text-sm text-slate-400">{s.state}</p>
              </div>
              <ProvenanceBadge kind={s.kind} synthetic={!s.ready && s.kind === 'OBSERVED' && s.name.startsWith('Reported')} />
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
