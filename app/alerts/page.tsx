'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase, AlertLog } from '@/lib/supabaseClient';
import { GHANA_REGIONS } from '@/lib/mlClient';

const STATUS_CONFIG = {
  sent: { label: 'Sent', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', icon: 'check_circle' },
  failed: { label: 'Failed', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30', icon: 'error' },
  pending: { label: 'Pending', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', icon: 'schedule' },
};

const RISK_CONFIG: Record<string, { color: string; bg: string }> = {
  'CRITICAL': { color: 'text-red-400', bg: 'bg-red-500/10 border border-red-500/30' },
  'HIGH': { color: 'text-orange-400', bg: 'bg-orange-500/10 border border-orange-500/30' },
  'MODERATE': { color: 'text-amber-400', bg: 'bg-amber-500/10 border border-amber-500/30' },
  'LOW': { color: 'text-emerald-400', bg: 'bg-emerald-500/10 border border-emerald-500/30' },
  'HIGH / SEVERE': { color: 'text-red-400', bg: 'bg-red-500/10 border border-red-500/30' },
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('alert_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (filterRegion !== 'All') query = query.eq('region', filterRegion);
    if (filterStatus !== 'All') query = query.eq('status', filterStatus);

    const { data, error } = await query;
    if (!error && data) setAlerts(data as AlertLog[]);
    setLoading(false);
  }, [filterRegion, filterStatus]);

  useEffect(() => { loadAlerts(); }, [loadAlerts]);

  const sentCount = alerts.filter(a => a.status === 'sent').length;
  const failedCount = alerts.filter(a => a.status === 'failed').length;
  const criticalCount = alerts.filter(a => a.risk_level?.toUpperCase().includes('CRITICAL')).length;
  const totalProjectedCases = alerts.reduce((a, l) => a + (l.predicted_cases || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-bold border border-amber-500/20 uppercase tracking-wider flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">database</span>
            Supabase Live Data
          </span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
          <span className="material-symbols-outlined text-amber-400 text-3xl">notifications_active</span>
          <span>Alert Dispatch History</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Full chronological log of all SMS outbreak alerts dispatched to GHS field officers, stored in Supabase.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Alerts', value: alerts.length, icon: 'sms', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20' },
          { label: 'Successfully Sent', value: sentCount, icon: 'check_circle', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Critical Alerts', value: criticalCount, icon: 'crisis_alert', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
          { label: 'Total Cases Flagged', value: totalProjectedCases.toLocaleString(), icon: 'coronavirus', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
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

      {/* Filters & Table */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl shadow-xl backdrop-blur-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center gap-3">
          <h2 className="font-bold text-sm text-white flex items-center gap-2 mr-2">
            <span className="material-symbols-outlined text-amber-400 text-base">history</span>
            Dispatch Log
          </h2>
          <select
            value={filterRegion}
            onChange={e => setFilterRegion(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-amber-500 outline-none"
          >
            <option value="All">All Regions</option>
            {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-amber-500 outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
          </select>
          <button onClick={loadAlerts} className="ml-auto p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-base">refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48 gap-3 text-slate-400 text-sm">
            <span className="material-symbols-outlined animate-spin">sync</span>
            Loading from Supabase...
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-slate-500">
            <span className="material-symbols-outlined text-3xl">notifications_off</span>
            <span className="text-sm">No alerts have been dispatched yet.</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/50">
            {alerts.map(alert => {
              const status = STATUS_CONFIG[alert.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.sent;
              const riskConfig = RISK_CONFIG[alert.risk_level?.toUpperCase()] || RISK_CONFIG['MODERATE'];
              const isExpanded = expandedId === alert.id;
              return (
                <div key={alert.id} className="hover:bg-slate-800/30 transition-colors">
                  <div
                    className="flex flex-wrap items-center gap-4 px-5 py-4 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : (alert.id || null))}
                  >
                    {/* Status icon */}
                    <span className={`material-symbols-outlined text-xl ${status.color}`}>{status.icon}</span>

                    {/* Region & timestamp */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-white">{alert.region}</span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${riskConfig.bg} ${riskConfig.color}`}>
                          {alert.risk_level}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                        <span className="material-symbols-outlined text-xs">phone</span>
                        {alert.phone_number}
                        <span className="text-slate-700">•</span>
                        <span>{alert.created_at ? new Date(alert.created_at).toLocaleString() : '—'}</span>
                      </p>
                    </div>

                    {/* Predicted cases */}
                    <div className="text-right hidden sm:block">
                      <p className="text-xs font-bold text-amber-400">{(alert.predicted_cases || 0).toLocaleString()}</p>
                      <p className="text-[10px] text-slate-500">projected cases</p>
                    </div>

                    {/* Status badge */}
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${status.bg} ${status.color}`}>
                      {status.label}
                    </span>

                    {/* Expand toggle */}
                    <span className={`material-symbols-outlined text-slate-500 text-base transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                      expand_more
                    </span>
                  </div>

                  {/* Expanded message body */}
                  {isExpanded && (
                    <div className="px-5 pb-4">
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 space-y-1">
                        <p className="text-amber-400 font-bold text-[10px] uppercase tracking-wider mb-2">SMS Message Content</p>
                        <p>{alert.message_body}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
