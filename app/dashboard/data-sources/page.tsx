// app/dashboard/data-sources/page.tsx
// Data Sources & Provenance Transparency Page
// PUBLIC — accessible to all users

import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Data Sources & Provenance | Ghana Malaria Intelligence',
  description: 'Transparent documentation of all data sources used in the Ghana Malaria Intelligence Dashboard, including methodology, limitations, and data classifications.',
};

const DATA_CLASSIFICATION_COLORS = {
  OBSERVED: { bg: 'bg-cyan-500/10', text: 'text-cyan-300', border: 'border-cyan-500/30', label: 'OBSERVED' },
  ESTIMATED: { bg: 'bg-blue-500/10', text: 'text-blue-300', border: 'border-blue-500/30', label: 'ESTIMATED' },
  CALCULATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-300', border: 'border-emerald-500/30', label: 'CALCULATED' },
  PREDICTED: { bg: 'bg-amber-500/10', text: 'text-amber-300', border: 'border-amber-500/30', label: 'PREDICTED' },
};

const DATA_SOURCES = [
  {
    id: 'ghs',
    name: 'Ghana Health Service Malaria Surveillance',
    organization: 'Ghana Health Service (GHS)',
    classification: 'OBSERVED' as const,
    geographic_coverage: 'Ghana — All 16 Regions',
    temporal_coverage: '2018–2026 (Monthly)',
    geographic_level: 'Regional',
    last_updated: 'July 2026',
    last_retrieved: 'October 2026',
    source_url: 'https://www.ghanahealthservice.org',
    methodology: 'Monthly malaria surveillance data reported through the Ghana Health Management Information System (HMIS/DHIS2). Data aggregated at regional level from district health facilities.',
    license: 'Government of Ghana — Authorized Access Required',
    limitations: 'IMPORTANT: Current dataset is SYNTHETIC — generated for development/demonstration purposes only. Real GHS HMIS/DHIS2 data requires authorized access from the Ghana Health Service. Reporting completeness varies by region and period. Under-reporting likely in remote areas.',
    isSynthetic: true,
    fields: ['confirmed_cases', 'suspected_cases', 'tested_cases', 'malaria_deaths', 'admissions', 'region', 'period', 'reporting_completeness'],
  },
  {
    id: 'who',
    name: 'WHO World Malaria Report',
    organization: 'World Health Organization (WHO)',
    classification: 'ESTIMATED' as const,
    geographic_coverage: 'Ghana (National Level)',
    temporal_coverage: '2000–2022 (Annual)',
    geographic_level: 'National',
    last_updated: 'November 2023',
    last_retrieved: 'September 2026',
    source_url: 'https://www.who.int/teams/global-malaria-programme/reports/world-malaria-report-2023',
    methodology: 'WHO estimated malaria cases and deaths using statistical modelling combining national surveillance data, household survey data (DHS/MIS), and mathematical transmission models. Reported with uncertainty intervals (lower–upper bounds).',
    license: 'CC BY-NC-SA 3.0 IGO',
    limitations: 'WHO estimates are MODELLED values, not direct surveillance counts. Can differ substantially from reported case data. Annual granularity only. National totals — no sub-national breakdown. WHO estimates and GHS reported data serve different analytic purposes and must NOT be combined.',
    isSynthetic: false,
    fields: ['estimated_cases', 'estimated_deaths', 'incidence_per_1000', 'mortality_rate', 'uncertainty_lower', 'uncertainty_upper'],
  },
  {
    id: 'climate',
    name: 'Climate Data (CHIRPS-like / ERA5-like)',
    organization: 'CHIRPS: Climate Hazards Group | ERA5: ECMWF (for production)',
    classification: 'OBSERVED' as const,
    geographic_coverage: 'Ghana — All 16 Regions',
    temporal_coverage: '2018–2026 (Monthly)',
    geographic_level: 'Regional',
    last_updated: 'July 2026',
    last_retrieved: 'October 2026',
    source_url: 'https://www.chc.ucsb.edu/data/chirps',
    methodology: 'Synthetic monthly rainfall and temperature data approximating Ghana two-rainy-season climate patterns (Rainy Season 1: April–July; Rainy Season 2: September–November; Harmattan: December–February). For production: integrate CHIRPS 0.05° (rainfall) and ERA5 reanalysis (temperature, humidity).',
    license: 'Development/Research — for production use CHIRPS (open) and ERA5 (Copernicus License)',
    limitations: 'SYNTHETIC DATA approximating Ghana climate patterns. Does not represent actual measured values. For research-grade analysis, replace with CHIRPS rainfall data and ERA5 climate reanalysis.',
    isSynthetic: true,
    fields: ['rainfall_mm', 'temp_c', 'humidity_percent', 'ndvi'],
  },
  {
    id: 'population',
    name: 'Ghana Population Projections (2021 PHC)',
    organization: 'Ghana Statistical Service (GSS)',
    classification: 'ESTIMATED' as const,
    geographic_coverage: 'Ghana — All 16 Regions',
    temporal_coverage: '2021–2026 (Annual)',
    geographic_level: 'Regional',
    last_updated: 'May 2022',
    last_retrieved: 'September 2026',
    source_url: 'https://statsghana.gov.gh/',
    methodology: 'Regional population projections based on 2021 Population and Housing Census using standard cohort-component demographic projection methods.',
    license: 'Public Domain',
    limitations: 'Projections carry inherent uncertainty. May not capture rapid urbanization in Greater Accra or population movements due to economic migration. Used as denominator for incidence calculations.',
    isSynthetic: false,
    fields: ['population', 'region', 'year'],
  },
  {
    id: 'ml-model',
    name: 'ML Forecast — Gradient Boosting Regressor',
    organization: 'Ghana Malaria Intelligence Platform (Internal)',
    classification: 'PREDICTED' as const,
    geographic_coverage: 'Ghana — All 16 Regions',
    temporal_coverage: 'Forecast: up to 24 months ahead',
    geographic_level: 'Regional',
    last_updated: 'October 2026',
    last_retrieved: 'N/A (generated on demand)',
    source_url: undefined,
    methodology: 'scikit-learn Gradient Boosting Regressor trained on 8 years of synthetic monthly surveillance data. Features: cyclical month encoding (sin/cos), rainfall lag-1, case lags (lag-1, lag-2, lag-12), region encoding. Chronological 80/20 train/test split. NOT randomly shuffled. Evaluated with R², MAE, RMSE.',
    license: 'Internal Use',
    limitations: 'Trained on SYNTHETIC data — performance on real GHS surveillance data has NOT been validated. Forecast uncertainty increases with horizon. Prediction intervals are approximate. Must NOT be used for operational public health decisions without validation against real data.',
    isSynthetic: true,
    fields: ['predicted_cases', 'lower_bound', 'upper_bound', 'risk_level'],
  },
];

const CLASSIFICATION_GUIDE = [
  {
    type: 'OBSERVED',
    color: DATA_CLASSIFICATION_COLORS.OBSERVED,
    icon: 'fact_check',
    description: 'Reported surveillance data from GHS health facilities. Raw counts from field reporting systems. Incomplete by nature — represents what was reported, not total burden.',
  },
  {
    type: 'ESTIMATED',
    color: DATA_CLASSIFICATION_COLORS.ESTIMATED,
    icon: 'query_stats',
    description: 'Modelled values produced by WHO or other analytical bodies. Accounts for under-reporting and surveillance gaps. Carries uncertainty ranges. Do NOT add to reported counts.',
  },
  {
    type: 'CALCULATED',
    color: DATA_CLASSIFICATION_COLORS.CALCULATED,
    icon: 'calculate',
    description: 'Derived metrics computed from observed data: incidence rate, test positivity, case fatality rate. Only calculated when appropriate denominators are available.',
  },
  {
    type: 'PREDICTED',
    color: DATA_CLASSIFICATION_COLORS.PREDICTED,
    icon: 'auto_graph',
    description: 'ML model forecasts of future case counts. NOT observed data — forward-looking model output with inherent uncertainty. Cannot be used as surveillance evidence.',
  },
];

export default function DataSourcesPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/20 uppercase tracking-wider flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">verified</span>
            Data Transparency
          </span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">Data Sources & Provenance</h1>
        <p className="text-sm text-slate-400 mt-2 max-w-3xl">
          Every metric on this platform is traceable to its source. This page documents all data sources,
          their methodologies, limitations, and the classification system used throughout the platform.
        </p>
      </div>

      {/* Data Classification Guide */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
        <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-cyan-400">info</span>
          Understanding Data Classifications
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Every data value on this platform carries a classification tag. These tags are mandatory and must
          not be mixed or combined inappropriately.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {CLASSIFICATION_GUIDE.map(({ type, color, icon, description }) => (
            <div key={type} className={`rounded-xl border ${color.border} ${color.bg} p-4`}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`material-symbols-outlined text-lg ${color.text}`}>{icon}</span>
                <span className={`text-[11px] font-black uppercase tracking-widest ${color.text}`}>{type}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Critical Warning */}
      <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-red-400 text-2xl flex-shrink-0 mt-0.5">warning</span>
          <div>
            <h3 className="font-bold text-red-300 text-sm mb-1">Important: Development Prototype Notice</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              This platform currently uses <strong className="text-red-300">synthetic/simulated data</strong> generated
              to approximate Ghana epidemiological patterns for development and demonstration purposes.
              Case counts, deaths, regional data, and climate figures DO NOT represent real public health statistics.
              This platform must NOT be used for operational public health decisions until validated against
              real, authorized data from the Ghana Health Service HMIS system.
            </p>
          </div>
        </div>
      </div>

      {/* Data Sources */}
      <div className="space-y-5">
        <h2 className="text-xl font-bold text-white">Data Source Registry</h2>
        {DATA_SOURCES.map((source) => {
          const cls = DATA_CLASSIFICATION_COLORS[source.classification];
          return (
            <div key={source.id} className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider border ${cls.bg} ${cls.text} ${cls.border}`}>
                      {cls.label}
                    </span>
                    {source.isSynthetic && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-300 border border-orange-500/20 uppercase tracking-wider">
                        SYNTHETIC
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white">{source.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{source.organization}</p>
                </div>
                {source.source_url && (
                  <a
                    href={source.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex-shrink-0"
                  >
                    <span className="material-symbols-outlined text-sm">open_in_new</span>
                    <span>Official Source</span>
                  </a>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5 text-xs">
                <div>
                  <p className="text-slate-500 uppercase tracking-wider text-[10px] font-bold mb-0.5">Geographic Coverage</p>
                  <p className="text-slate-300">{source.geographic_coverage}</p>
                </div>
                <div>
                  <p className="text-slate-500 uppercase tracking-wider text-[10px] font-bold mb-0.5">Time Period</p>
                  <p className="text-slate-300">{source.temporal_coverage}</p>
                </div>
                <div>
                  <p className="text-slate-500 uppercase tracking-wider text-[10px] font-bold mb-0.5">Last Updated</p>
                  <p className="text-slate-300">{source.last_updated}</p>
                </div>
                <div>
                  <p className="text-slate-500 uppercase tracking-wider text-[10px] font-bold mb-0.5">Last Retrieved</p>
                  <p className="text-slate-300">{source.last_retrieved}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Methodology</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{source.methodology}</p>
                </div>
                <div className={`rounded-xl border ${cls.border} ${cls.bg} p-3`}>
                  <p className="text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 ${cls.text}">
                    <span className="material-symbols-outlined text-xs">warning</span>
                    <span className={cls.text}>Limitations & Important Notes</span>
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">{source.limitations}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Fields Available</p>
                  <div className="flex flex-wrap gap-1.5">
                    {source.fields.map(f => (
                      <code key={f} className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">{f}</code>
                    ))}
                  </div>
                </div>
                {source.license && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">License</p>
                    <p className="text-xs text-slate-400">{source.license}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Provenance Chain */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-cyan-400">account_tree</span>
          Data Provenance Chain
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Every data value in this system is traceable through the following chain. This ensures reproducibility
          and auditability of all analytics and predictions.
        </p>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 flex-wrap text-xs">
          {[
            { label: 'Data Source', icon: 'source', color: 'text-cyan-400' },
            { label: '→', icon: null, color: 'text-slate-600' },
            { label: 'Data Import', icon: 'download', color: 'text-blue-400' },
            { label: '→', icon: null, color: 'text-slate-600' },
            { label: 'Validation', icon: 'fact_check', color: 'text-emerald-400' },
            { label: '→', icon: null, color: 'text-slate-600' },
            { label: 'Observation', icon: 'table_rows', color: 'text-purple-400' },
            { label: '→', icon: null, color: 'text-slate-600' },
            { label: 'ML Training', icon: 'model_training', color: 'text-amber-400' },
            { label: '→', icon: null, color: 'text-slate-600' },
            { label: 'Prediction', icon: 'auto_graph', color: 'text-orange-400' },
          ].map((step, i) => (
            step.icon ? (
              <div key={i} className="flex items-center gap-1.5 bg-slate-800/60 rounded-lg px-3 py-2 border border-slate-700/50">
                <span className={`material-symbols-outlined text-base ${step.color}`}>{step.icon}</span>
                <span className="font-semibold text-slate-300">{step.label}</span>
              </div>
            ) : (
              <span key={i} className="text-slate-600 font-bold text-lg hidden sm:block">→</span>
            )
          ))}
        </div>
      </div>

      {/* For Researchers */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
        <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-emerald-400">science</span>
          For Researchers & Partners
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-400">
          <div>
            <p className="font-bold text-slate-300 mb-1">Accessing Real GHS Data</p>
            <p>To access real Ghana Health Service HMIS/DHIS2 surveillance data, contact the National Malaria Elimination Programme (NMEP) through official channels. Data access requires signed data sharing agreement.</p>
          </div>
          <div>
            <p className="font-bold text-slate-300 mb-1">WHO Data Access</p>
            <p>WHO malaria estimates are publicly available through the WHO Global Health Observatory (GHO) at ghoapi.azureedge.net/api. Historical WMR annexes are downloadable from the WHO website.</p>
          </div>
          <div>
            <p className="font-bold text-slate-300 mb-1">Climate Data</p>
            <p>CHIRPS rainfall data is freely available at chc.ucsb.edu/data/chirps (5km resolution). ERA5 reanalysis from ECMWF/Copernicus Climate Data Store (registration required, free for research).</p>
          </div>
        </div>
      </div>
    </div>
  );
}
