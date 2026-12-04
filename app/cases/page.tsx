'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase, CaseReport } from '@/lib/supabaseClient';
import { GHANA_REGIONS } from '@/lib/mlClient';

const SEVERITY_CONFIG = {
  low: { label: 'Low', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', dot: 'bg-emerald-400' },
  moderate: { label: 'Moderate', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', dot: 'bg-amber-400' },
  high: { label: 'High', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/30', dot: 'bg-orange-400' },
  critical: { label: 'Critical', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30', dot: 'bg-red-400' },
};

export default function CasesPage() {
  const [reports, setReports] = useState<CaseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterSeverity, setFilterSeverity] = useState('All');

  const [form, setForm] = useState<Omit<CaseReport, 'id' | 'created_at'>>({
    region: 'Ashanti',
    report_date: new Date().toISOString().split('T')[0],
    confirmed_cases: 0,
    deaths: 0,
    severity: 'moderate',
    notes: '',
    submitted_by: '',
  });

  const loadReports = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('case_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (filterRegion !== 'All') query = query.eq('region', filterRegion);
    if (filterSeverity !== 'All') query = query.eq('severity', filterSeverity);

    const { data, error } = await query;
    if (!error && data) setReports(data as CaseReport[]);
    setLoading(false);
  }, [filterRegion, filterSeverity]);

  useEffect(() => { loadReports(); }, [loadReports]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSuccess('');
    const { error } = await supabase.from('case_reports').insert([form]);
    if (!error) {
      setSuccess('Case report submitted successfully!');
      setForm({ ...form, confirmed_cases: 0, deaths: 0, notes: '', submitted_by: '' });
      loadReports();
    }
    setSubmitting(false);
  }

  const totalCases = reports.reduce((a, r) => a + (r.confirmed_cases || 0), 0);
  const totalDeaths = reports.reduce((a, r) => a + (r.deaths || 0), 0);
  const criticalCount = reports.filter(r => r.severity === 'critical').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 text-[10px] font-bold border border-cyan-500/20 uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">database</span>
              Supabase Live Data
            </span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <span className="material-symbols-outlined text-cyan-400 text-3xl">assignment</span>
            <span>Case Report Registry</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Submit and track malaria case reports across all Ghana regions, stored persistently in Supabase.
          </p>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Reports', value: reports.length, icon: 'article', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20' },
          { label: 'Confirmed Cases', value: totalCases.toLocaleString(), icon: 'coronavirus', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
          { label: 'Reported Deaths', value: totalDeaths.toLocaleString(), icon: 'monitor_heart', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
          { label: 'Critical Zones', value: criticalCount, icon: 'crisis_alert', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
        ].map(({ label, value, icon, color, bg }) => (
          <div key={label} className={`bg-slate-900/80 border rounded-2xl p-5 shadow-xl backdrop-blur-xl ${bg}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className={`material-symbols-outlined text-xl ${color}`}>{icon}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
            </div>
            <p className={`text-2xl font-black ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Submission Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl space-y-4">
            <h2 className="font-bold text-base text-white flex items-center gap-2 pb-3 border-b border-slate-800">
              <span className="material-symbols-outlined text-cyan-400">add_circle</span>
              Submit New Report
            </h2>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs text-cyan-400">location_on</span>Region
              </label>
              <select
                value={form.region}
                onChange={e => setForm({ ...form, region: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-cyan-500 outline-none"
              >
                {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs text-cyan-400">calendar_today</span>Report Date
              </label>
              <input
                type="date"
                value={form.report_date}
                onChange={e => setForm({ ...form, report_date: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-cyan-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs text-amber-400">coronavirus</span>Confirmed Cases
                </label>
                <input
                  type="number" min={0}
                  value={form.confirmed_cases}
                  onChange={e => setForm({ ...form, confirmed_cases: Number(e.target.value) })}
                  className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3 py-2.5 w-full focus:ring-2 focus:ring-cyan-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs text-red-400">monitor_heart</span>Deaths
                </label>
                <input
                  type="number" min={0}
                  value={form.deaths}
                  onChange={e => setForm({ ...form, deaths: Number(e.target.value) })}
                  className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3 py-2.5 w-full focus:ring-2 focus:ring-cyan-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs text-orange-400">warning</span>Severity Level
              </label>
              <select
                value={form.severity}
                onChange={e => setForm({ ...form, severity: e.target.value as any })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-cyan-500 outline-none"
              >
                <option value="low">Low — Routine Surveillance</option>
                <option value="moderate">Moderate — Enhanced Monitoring</option>
                <option value="high">High — Active Response Needed</option>
                <option value="critical">Critical — Emergency Intervention</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs text-cyan-400">badge</span>Submitted By
              </label>
              <input
                type="text"
                placeholder="Dr. Name / GHS Team"
                value={form.submitted_by || ''}
                onChange={e => setForm({ ...form, submitted_by: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-cyan-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs text-cyan-400">notes</span>Clinical Notes
              </label>
              <textarea
                rows={3}
                placeholder="Additional observations, intervention measures..."
                value={form.notes || ''}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-cyan-500 outline-none resize-none"
              />
            </div>

            {success && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-base">check_circle</span>
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-black px-5 py-3 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
            >
              <span className="material-symbols-outlined text-base">{submitting ? 'sync' : 'send'}</span>
              <span>{submitting ? 'Saving to Supabase...' : 'Submit Case Report'}</span>
            </button>
          </form>
        </div>

        {/* Reports Table */}
        <div className="lg:col-span-3 bg-slate-900/80 border border-slate-800/90 rounded-2xl shadow-xl backdrop-blur-xl overflow-hidden">
          {/* Filters */}
          <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center gap-3">
            <h2 className="font-bold text-sm text-white flex items-center gap-2 mr-2">
              <span className="material-symbols-outlined text-cyan-400 text-base">table_rows</span>
              Recent Reports
            </h2>
            <select
              value={filterRegion}
              onChange={e => setFilterRegion(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-cyan-500 outline-none"
            >
              <option value="All">All Regions</option>
              {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <select
              value={filterSeverity}
              onChange={e => setFilterSeverity(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-cyan-500 outline-none"
            >
              <option value="All">All Severities</option>
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <button onClick={loadReports} className="ml-auto p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
              <span className="material-symbols-outlined text-base">refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-48 gap-3 text-slate-400 text-sm">
              <span className="material-symbols-outlined animate-spin">sync</span>
              Loading from Supabase...
            </div>
          ) : reports.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 gap-2 text-slate-500">
              <span className="material-symbols-outlined text-3xl">inbox</span>
              <span className="text-sm">No reports yet. Submit the first one!</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800/80 bg-slate-950/50">
                    <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Region</th>
                    <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Date</th>
                    <th className="text-right px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Cases</th>
                    <th className="text-right px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Deaths</th>
                    <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Severity</th>
                    <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider hidden md:table-cell">Submitted By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {reports.map(r => {
                    const sev = SEVERITY_CONFIG[r.severity] || SEVERITY_CONFIG.moderate;
                    return (
                      <tr key={r.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3 font-semibold text-white">{r.region}</td>
                        <td className="px-4 py-3 text-slate-300">{r.report_date}</td>
                        <td className="px-4 py-3 text-right font-bold text-amber-400">{(r.confirmed_cases || 0).toLocaleString()}</td>
                        <td className="px-4 py-3 text-right font-bold text-red-400">{r.deaths || 0}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${sev.bg} ${sev.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${sev.dot}`} />
                            {sev.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-400 hidden md:table-cell">{r.submitted_by || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
