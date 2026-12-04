'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase, PatientRiskLog } from '@/lib/supabaseClient';
import { GHANA_REGIONS } from '@/lib/mlClient';

const RISK_CONFIG = {
  high:     { color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/30',     dot: 'bg-red-400',     bar: 'bg-red-500'     },
  moderate: { color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/30', dot: 'bg-amber-400',   bar: 'bg-amber-500'   },
  low:      { color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', dot: 'bg-emerald-400', bar: 'bg-emerald-500' },
};

export default function PatientsPage() {
  const [logs, setLogs] = useState<PatientRiskLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterRisk, setFilterRisk] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<PatientRiskLog | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('patient_risk_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (filterRegion !== 'All') query = query.eq('region', filterRegion);
    if (filterRisk !== 'All') query = query.eq('risk_level', filterRisk);

    const { data, error } = await query;
    if (!error && data) setLogs(data as PatientRiskLog[]);
    setLoading(false);
  }, [filterRegion, filterRisk]);

  useEffect(() => { loadLogs(); }, [loadLogs]);

  const filtered = logs.filter(l =>
    search === '' ||
    l.region.toLowerCase().includes(search.toLowerCase())
  );

  const highCount     = logs.filter(l => l.risk_level === 'high').length;
  const moderateCount = logs.filter(l => l.risk_level === 'moderate').length;
  const lowCount      = logs.filter(l => l.risk_level === 'low').length;
  const avgScore      = logs.length > 0
    ? (logs.reduce((a, l) => a + l.risk_score, 0) / logs.length * 100).toFixed(1)
    : '0.0';

  function exportCsv() {
    const csv = 'data:text/csv;charset=utf-8,'
      + 'Age,Region,Fever,Travel History,Bed Net Use,Risk Score,Risk Level,Date\n'
      + filtered.map(l =>
          `${l.age},${l.region},${l.fever},${l.travel_history},${l.bednet_use},${(l.risk_score*100).toFixed(1)}%,${l.risk_level},${l.created_at ? new Date(l.created_at).toLocaleDateString() : ''}`
        ).join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = 'patient_risk_records.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-bold border border-amber-500/20 uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">database</span>
              Supabase Live Data
            </span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <span className="material-symbols-outlined text-amber-400 text-3xl">people</span>
            <span>Patient Risk Records</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Persistent log of all patient risk screenings across all 16 Ghana regions. Searchable, filterable, and exportable.
          </p>
        </div>
        <button
          onClick={exportCsv}
          className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs border border-slate-700 flex items-center gap-2 transition-all"
        >
          <span className="material-symbols-outlined text-base">download</span>
          Export CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Screenings', value: logs.length, icon: 'person_search', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20' },
          { label: 'High Risk', value: highCount, icon: 'warning', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
          { label: 'Moderate Risk', value: moderateCount, icon: 'info', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
          { label: 'Avg Risk Score', value: `${avgScore}%`, icon: 'analytics', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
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

      {/* Risk Distribution Bar */}
      {logs.length > 0 && (
        <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 shadow-xl backdrop-blur-xl">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Risk Level Distribution</p>
          <div className="flex rounded-full overflow-hidden h-4 gap-0.5">
            <div className="bg-red-500 transition-all" style={{ width: `${(highCount / logs.length * 100) || 0}%` }} title={`High: ${highCount}`} />
            <div className="bg-amber-500 transition-all" style={{ width: `${(moderateCount / logs.length * 100) || 0}%` }} title={`Moderate: ${moderateCount}`} />
            <div className="bg-emerald-500 transition-all" style={{ width: `${(lowCount / logs.length * 100) || 0}%` }} title={`Low: ${lowCount}`} />
          </div>
          <div className="flex items-center gap-4 mt-2 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />High ({highCount})</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Moderate ({moderateCount})</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Low ({lowCount})</span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl shadow-xl backdrop-blur-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center gap-3">
          <h2 className="font-bold text-sm text-white flex items-center gap-2 mr-2">
            <span className="material-symbols-outlined text-amber-400 text-base">manage_search</span>
            Screening Records
          </h2>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-base">search</span>
            <input
              type="text"
              placeholder="Search region..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg pl-8 pr-3 py-1.5 w-36 focus:ring-1 focus:ring-amber-500 outline-none"
            />
          </div>
          <select
            value={filterRegion}
            onChange={e => setFilterRegion(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-amber-500 outline-none"
          >
            <option value="All">All Regions</option>
            {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            value={filterRisk}
            onChange={e => setFilterRisk(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-amber-500 outline-none"
          >
            <option value="All">All Risk Levels</option>
            <option value="high">High Risk</option>
            <option value="moderate">Moderate Risk</option>
            <option value="low">Low Risk</option>
          </select>
          <button onClick={loadLogs} className="ml-auto p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-base">refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48 gap-3 text-slate-400 text-sm">
            <span className="material-symbols-outlined animate-spin">sync</span>
            Loading from Supabase...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-slate-500">
            <span className="material-symbols-outlined text-3xl">person_off</span>
            <span className="text-sm">No patient records found.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800/80 bg-slate-950/50">
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Region</th>
                  <th className="text-center px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Age</th>
                  <th className="text-center px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Fever</th>
                  <th className="text-center px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider hidden sm:table-cell">Travel</th>
                  <th className="text-center px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider hidden sm:table-cell">Bed Net</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Risk Score</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Level</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider hidden md:table-cell">Date</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filtered.map(log => {
                  const rc = RISK_CONFIG[log.risk_level] || RISK_CONFIG.moderate;
                  return (
                    <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-semibold text-white">{log.region}</td>
                      <td className="px-4 py-3 text-center text-slate-300">{log.age} yrs</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`material-symbols-outlined text-base ${log.fever ? 'text-red-400' : 'text-slate-600'}`}>
                          {log.fever ? 'thermostat' : 'check_circle'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center hidden sm:table-cell">
                        <span className={`material-symbols-outlined text-base ${log.travel_history ? 'text-amber-400' : 'text-slate-600'}`}>
                          {log.travel_history ? 'flight_takeoff' : 'flight_land'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center hidden sm:table-cell">
                        <span className={`material-symbols-outlined text-base ${log.bednet_use ? 'text-emerald-400' : 'text-slate-600'}`}>
                          {log.bednet_use ? 'bed' : 'bed'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-800 rounded-full h-1.5 w-16">
                            <div className={`${rc.bar} h-1.5 rounded-full`} style={{ width: `${(log.risk_score * 100).toFixed(0)}%` }} />
                          </div>
                          <span className={`font-bold ${rc.color}`}>{(log.risk_score * 100).toFixed(0)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${rc.bg} ${rc.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${rc.dot}`} />
                          {log.risk_level}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 hidden md:table-cell">
                        {log.created_at ? new Date(log.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="p-1 rounded-lg hover:bg-slate-700 text-slate-500 hover:text-cyan-400 transition-colors"
                        >
                          <span className="material-symbols-outlined text-base">open_in_new</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setSelectedLog(null)}>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-400">person_search</span>
                Screening Detail
              </h3>
              <button onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-white">
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="space-y-3">
              {(() => {
                const rc = RISK_CONFIG[selectedLog.risk_level] || RISK_CONFIG.moderate;
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Region</span>
                      <span className="text-sm font-bold text-white">{selectedLog.region}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Patient Age</span>
                      <span className="text-sm font-bold text-white">{selectedLog.age} years</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Risk Score</span>
                      <span className={`text-2xl font-black ${rc.color}`}>{(selectedLog.risk_score * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Risk Level</span>
                      <span className={`text-xs font-black px-2 py-0.5 rounded-full uppercase border ${rc.bg} ${rc.color}`}>{selectedLog.risk_level}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                      {[
                        { label: 'Fever', value: selectedLog.fever, icon: 'thermostat' },
                        { label: 'Travel', value: selectedLog.travel_history, icon: 'flight_takeoff' },
                        { label: 'Bed Net', value: selectedLog.bednet_use, icon: 'bed' },
                      ].map(({ label, value, icon }) => (
                        <div key={label} className={`rounded-xl p-3 text-center ${value ? 'bg-amber-500/10 border border-amber-500/20' : 'bg-slate-950 border border-slate-800'}`}>
                          <span className={`material-symbols-outlined text-xl ${value ? 'text-amber-400' : 'text-slate-600'}`}>{icon}</span>
                          <p className="text-[10px] text-slate-400 mt-1">{label}</p>
                          <p className={`text-[10px] font-bold ${value ? 'text-amber-400' : 'text-slate-600'}`}>{value ? 'Yes' : 'No'}</p>
                        </div>
                      ))}
                    </div>
                    {selectedLog.top_factors && selectedLog.top_factors.length > 0 && (
                      <div className="pt-2 border-t border-slate-800">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Contributing Factors</p>
                        <ul className="space-y-1.5">
                          {selectedLog.top_factors.map((f, i) => (
                            <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 flex-shrink-0" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p className="text-[10px] text-slate-600 text-right">
                      {selectedLog.created_at ? new Date(selectedLog.created_at).toLocaleString() : ''}
                    </p>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
