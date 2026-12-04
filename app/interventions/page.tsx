'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase, Intervention } from '@/lib/supabaseClient';
import { GHANA_REGIONS } from '@/lib/mlClient';

const TYPE_CONFIG: Record<string, { label: string; icon: string; color: string; bg: string }> = {
  IRS:                { label: 'Indoor Residual Spraying', icon: 'pest_control',        color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/20' },
  bed_nets:           { label: 'LLIN Bed Net Distribution', icon: 'bed',                color: 'text-cyan-400',    bg: 'bg-cyan-500/10 border-cyan-500/20' },
  RDT:                { label: 'RDT Test Kit Deployment',   icon: 'biotech',            color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
  vaccination:        { label: 'Vaccination Campaign',      icon: 'vaccines',           color: 'text-purple-400',  bg: 'bg-purple-500/10 border-purple-500/20' },
  training:           { label: 'Health Worker Training',    icon: 'school',             color: 'text-blue-400',    bg: 'bg-blue-500/10 border-blue-500/20' },
  community_outreach: { label: 'Community Outreach',        icon: 'campaign',           color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20' },
};

const STATUS_CONFIG = {
  completed: { label: 'Completed', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
  ongoing:   { label: 'Ongoing',   color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/30' },
  planned:   { label: 'Planned',   color: 'text-blue-400',    bg: 'bg-blue-500/10 border-blue-500/30' },
};

export default function InterventionsPage() {
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState<Omit<Intervention, 'id' | 'created_at'>>({
    region: 'Ashanti',
    intervention_type: 'IRS',
    intervention_date: new Date().toISOString().split('T')[0],
    households_covered: 0,
    beneficiaries: 0,
    cost_usd: 0,
    implementing_partner: '',
    status: 'completed',
    notes: '',
  });

  const loadInterventions = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('interventions').select('*').order('intervention_date', { ascending: false }).limit(100);
    if (filterRegion !== 'All') query = query.eq('region', filterRegion);
    if (filterType !== 'All') query = query.eq('intervention_type', filterType);
    if (filterStatus !== 'All') query = query.eq('status', filterStatus);
    const { data, error } = await query;
    if (!error && data) setInterventions(data as Intervention[]);
    setLoading(false);
  }, [filterRegion, filterType, filterStatus]);

  useEffect(() => { loadInterventions(); }, [loadInterventions]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSuccess('');
    const { error } = await supabase.from('interventions').insert([form]);
    if (!error) {
      setSuccess('Intervention logged successfully!');
      setForm({ ...form, households_covered: 0, beneficiaries: 0, cost_usd: 0, notes: '', implementing_partner: '' });
      setShowForm(false);
      loadInterventions();
    }
    setSubmitting(false);
  }

  const totalBeneficiaries = interventions.reduce((a, i) => a + i.beneficiaries, 0);
  const totalHouseholds    = interventions.reduce((a, i) => a + i.households_covered, 0);
  const totalCost          = interventions.reduce((a, i) => a + i.cost_usd, 0);
  const ongoingCount       = interventions.filter(i => i.status === 'ongoing').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/20 uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">database</span>
              Supabase Live Data
            </span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-400 text-3xl">volunteer_activism</span>
            <span>Interventions Tracker</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Log and monitor malaria control interventions — IRS campaigns, LLIN distributions, RDT deployments across all 16 Ghana regions.
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all">
          <span className="material-symbols-outlined text-base">{showForm ? 'close' : 'add'}</span>
          <span>{showForm ? 'Cancel' : 'Log Intervention'}</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Interventions', value: interventions.length, icon: 'fact_check', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20' },
          { label: 'Beneficiaries Reached', value: totalBeneficiaries.toLocaleString(), icon: 'groups', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Households Protected', value: totalHouseholds.toLocaleString(), icon: 'home', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
          { label: 'Total Investment', value: `$${(totalCost/1000).toFixed(0)}K`, icon: 'payments', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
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

      {/* Intervention Type Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {Object.entries(TYPE_CONFIG).map(([type, cfg]) => {
          const count = interventions.filter(i => i.intervention_type === type).length;
          return (
            <button key={type}
              onClick={() => setFilterType(filterType === type ? 'All' : type)}
              className={`rounded-xl p-3 text-center border transition-all hover:scale-105 ${filterType === type ? cfg.bg : 'bg-slate-900/80 border-slate-800/90 hover:border-slate-700'}`}>
              <span className={`material-symbols-outlined text-2xl ${filterType === type ? cfg.color : 'text-slate-500'}`}>{cfg.icon}</span>
              <p className={`text-[10px] font-bold mt-1 ${filterType === type ? cfg.color : 'text-slate-400'}`}>{type === 'community_outreach' ? 'Outreach' : type === 'bed_nets' ? 'Bed Nets' : type}</p>
              <p className={`text-lg font-black ${filterType === type ? cfg.color : 'text-slate-500'}`}>{count}</p>
            </button>
          );
        })}
      </div>

      {/* Log Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-slate-900/80 border border-emerald-500/30 rounded-2xl p-6 shadow-xl backdrop-blur-xl space-y-4">
          <h2 className="font-bold text-base text-white flex items-center gap-2 pb-3 border-b border-slate-800">
            <span className="material-symbols-outlined text-emerald-400">add_circle</span>
            Log New Intervention
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Region</label>
              <select value={form.region} onChange={e => setForm({ ...form, region: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none">
                {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Type</label>
              <select value={form.intervention_type} onChange={e => setForm({ ...form, intervention_type: e.target.value as any })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none">
                <option value="IRS">Indoor Residual Spraying (IRS)</option>
                <option value="bed_nets">LLIN Bed Net Distribution</option>
                <option value="RDT">RDT Test Kit Deployment</option>
                <option value="vaccination">Vaccination Campaign</option>
                <option value="training">Health Worker Training</option>
                <option value="community_outreach">Community Outreach</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Date</label>
              <input type="date" value={form.intervention_date} onChange={e => setForm({ ...form, intervention_date: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Households Covered</label>
              <input type="number" min={0} value={form.households_covered} onChange={e => setForm({ ...form, households_covered: Number(e.target.value) })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Beneficiaries</label>
              <input type="number" min={0} value={form.beneficiaries} onChange={e => setForm({ ...form, beneficiaries: Number(e.target.value) })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Cost (USD)</label>
              <input type="number" min={0} value={form.cost_usd} onChange={e => setForm({ ...form, cost_usd: Number(e.target.value) })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Implementing Partner</label>
              <input type="text" placeholder="e.g. USAID / PMI" value={form.implementing_partner || ''}
                onChange={e => setForm({ ...form, implementing_partner: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as any })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none">
                <option value="planned">Planned</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Notes</label>
              <input type="text" placeholder="Additional context..." value={form.notes || ''}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
          </div>
          {success && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-base">check_circle</span>{success}
            </div>
          )}
          <button type="submit" disabled={submitting}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 transition-all">
            <span className="material-symbols-outlined text-base">{submitting ? 'sync' : 'save'}</span>
            <span>{submitting ? 'Saving...' : 'Log Intervention'}</span>
          </button>
        </form>
      )}

      {/* Interventions List */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl shadow-xl backdrop-blur-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center gap-3">
          <h2 className="font-bold text-sm text-white flex items-center gap-2 mr-2">
            <span className="material-symbols-outlined text-emerald-400 text-base">format_list_bulleted</span>
            Intervention Log
            {ongoingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-[9px] font-bold border border-amber-500/20">{ongoingCount} Active</span>
            )}
          </h2>
          <select value={filterRegion} onChange={e => setFilterRegion(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-emerald-500 outline-none">
            <option value="All">All Regions</option>
            {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-emerald-500 outline-none">
            <option value="All">All Statuses</option>
            <option value="planned">Planned</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
          <button onClick={loadInterventions} className="ml-auto p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-base">refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48 gap-3 text-slate-400 text-sm">
            <span className="material-symbols-outlined animate-spin">sync</span>Loading from Supabase...
          </div>
        ) : interventions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-slate-500">
            <span className="material-symbols-outlined text-3xl">volunteer_activism</span>
            <span className="text-sm">No interventions logged yet.</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/50">
            {interventions.map(iv => {
              const tc = TYPE_CONFIG[iv.intervention_type] || TYPE_CONFIG.IRS;
              const sc = STATUS_CONFIG[iv.status] || STATUS_CONFIG.completed;
              return (
                <div key={iv.id} className="px-5 py-4 hover:bg-slate-800/30 transition-colors">
                  <div className="flex flex-wrap items-start gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0 ${tc.bg}`}>
                      <span className={`material-symbols-outlined text-xl ${tc.color}`}>{tc.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-bold text-sm text-white">{tc.label}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sc.bg} ${sc.color}`}>{sc.label}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-xs">location_on</span>{iv.region}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-xs">calendar_today</span>{iv.intervention_date}
                        </span>
                        {iv.households_covered > 0 && (
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">home</span>{iv.households_covered.toLocaleString()} HH
                          </span>
                        )}
                        {iv.beneficiaries > 0 && (
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">groups</span>{iv.beneficiaries.toLocaleString()} beneficiaries
                          </span>
                        )}
                        {iv.cost_usd > 0 && (
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">payments</span>${iv.cost_usd.toLocaleString()}
                          </span>
                        )}
                        {iv.implementing_partner && (
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">handshake</span>{iv.implementing_partner}
                          </span>
                        )}
                      </div>
                      {iv.notes && <p className="text-[11px] text-slate-500 mt-1 italic">{iv.notes}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
