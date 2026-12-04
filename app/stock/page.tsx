'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase, DrugStock } from '@/lib/supabaseClient';
import { GHANA_REGIONS } from '@/lib/mlClient';

const DRUG_COLORS = {
  critical: { label: 'Critical', color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/30',     bar: 'bg-red-500'     },
  low:      { label: 'Low Stock', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/30', bar: 'bg-orange-500' },
  adequate: { label: 'Adequate',  color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', bar: 'bg-emerald-500' },
  expiring: { label: 'Near Expiry', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', bar: 'bg-amber-500' },
};

function getStockStatus(stock: DrugStock): keyof typeof DRUG_COLORS {
  const today = new Date();
  const expiry = stock.expiry_date ? new Date(stock.expiry_date) : null;
  const daysToExpiry = expiry ? Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : 999;

  if (stock.stock_units <= stock.reorder_threshold * 0.4) return 'critical';
  if (daysToExpiry < 90) return 'expiring';
  if (stock.stock_units <= stock.reorder_threshold) return 'low';
  return 'adequate';
}

export default function DrugStockPage() {
  const [stocks, setStocks] = useState<DrugStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState<Omit<DrugStock, 'id' | 'created_at' | 'updated_at'>>({
    region: 'Ashanti',
    facility_name: '',
    drug_name: 'Artemether-Lumefantrine (AL)',
    stock_units: 0,
    reorder_threshold: 500,
    last_restocked: new Date().toISOString().split('T')[0],
    expiry_date: '',
    notes: '',
  });

  const loadStocks = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('drug_stocks').select('*').order('region');
    if (filterRegion !== 'All') query = query.eq('region', filterRegion);
    const { data, error } = await query;
    if (!error && data) setStocks(data as DrugStock[]);
    setLoading(false);
  }, [filterRegion]);

  useEffect(() => { loadStocks(); }, [loadStocks]);

  const filtered = filterStatus === 'All'
    ? stocks
    : stocks.filter(s => getStockStatus(s) === filterStatus);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSuccess('');
    const { error } = await supabase.from('drug_stocks').insert([{ ...form, updated_at: new Date().toISOString() }]);
    if (!error) {
      setSuccess('Drug stock record added!');
      setForm({ ...form, facility_name: '', stock_units: 0, notes: '' });
      setShowForm(false);
      loadStocks();
    }
    setSubmitting(false);
  }

  const criticalCount = stocks.filter(s => getStockStatus(s) === 'critical').length;
  const lowCount      = stocks.filter(s => getStockStatus(s) === 'low').length;
  const expiringCount = stocks.filter(s => getStockStatus(s) === 'expiring').length;
  const totalUnits    = stocks.reduce((a, s) => a + s.stock_units, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 text-[10px] font-bold border border-purple-500/20 uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">database</span>
              Supabase Live Data
            </span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <span className="material-symbols-outlined text-purple-400 text-3xl">medication</span>
            <span>ACT Drug Stock Tracker</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitor antimalarial drug inventory across health facilities in all 16 Ghana regions.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-black px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-purple-500/20 transition-all"
        >
          <span className="material-symbols-outlined text-base">{showForm ? 'close' : 'add'}</span>
          <span>{showForm ? 'Cancel' : 'Add Stock Record'}</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Facilities', value: stocks.length, icon: 'local_hospital', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20' },
          { label: 'Critical Stock',   value: criticalCount,  icon: 'crisis_alert',   color: 'text-red-400',    bg: 'bg-red-500/10 border-red-500/20' },
          { label: 'Low / Near Reorder', value: lowCount,    icon: 'warning',         color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
          { label: 'Total Units',      value: totalUnits.toLocaleString(), icon: 'inventory_2', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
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

      {/* Alerts Banner */}
      {(criticalCount > 0 || expiringCount > 0) && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-red-400 text-2xl flex-shrink-0">emergency</span>
          <div>
            <p className="text-sm font-bold text-red-300">Supply Chain Alert</p>
            <p className="text-xs text-red-400/80 mt-0.5">
              {criticalCount} facilities have critically low stock.{' '}
              {expiringCount > 0 && `${expiringCount} facilities have stock expiring within 90 days.`}{' '}
              Immediate procurement action required for Northern, Savannah, and Upper East regions.
            </p>
          </div>
        </div>
      )}

      {/* Add Stock Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-slate-900/80 border border-purple-500/30 rounded-2xl p-6 shadow-xl backdrop-blur-xl space-y-4">
          <h2 className="font-bold text-base text-white flex items-center gap-2 pb-3 border-b border-slate-800">
            <span className="material-symbols-outlined text-purple-400">add_circle</span>
            Add Drug Stock Record
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Region</label>
              <select value={form.region} onChange={e => setForm({ ...form, region: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-purple-500 outline-none">
                {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Facility Name</label>
              <input type="text" required placeholder="e.g. Tamale Teaching Hospital"
                value={form.facility_name} onChange={e => setForm({ ...form, facility_name: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-purple-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Drug Name</label>
              <select value={form.drug_name} onChange={e => setForm({ ...form, drug_name: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-purple-500 outline-none">
                <option>Artemether-Lumefantrine (AL)</option>
                <option>Artesunate (IV)</option>
                <option>Dihydroartemisinin-Piperaquine</option>
                <option>Quinine Sulfate</option>
                <option>RDT Test Kits</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Stock Units</label>
              <input type="number" min={0} required value={form.stock_units}
                onChange={e => setForm({ ...form, stock_units: Number(e.target.value) })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-purple-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Reorder Threshold</label>
              <input type="number" min={0} value={form.reorder_threshold}
                onChange={e => setForm({ ...form, reorder_threshold: Number(e.target.value) })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-purple-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Expiry Date</label>
              <input type="date" value={form.expiry_date || ''}
                onChange={e => setForm({ ...form, expiry_date: e.target.value })}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-purple-500 outline-none" />
            </div>
          </div>
          {success && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-base">check_circle</span>{success}
            </div>
          )}
          <button type="submit" disabled={submitting}
            className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 disabled:opacity-50 text-white font-black px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 transition-all">
            <span className="material-symbols-outlined text-base">{submitting ? 'sync' : 'save'}</span>
            <span>{submitting ? 'Saving...' : 'Save Stock Record'}</span>
          </button>
        </form>
      )}

      {/* Filters & Table */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl shadow-xl backdrop-blur-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center gap-3">
          <h2 className="font-bold text-sm text-white flex items-center gap-2 mr-2">
            <span className="material-symbols-outlined text-purple-400 text-base">inventory</span>
            Facility Drug Inventory
          </h2>
          <select value={filterRegion} onChange={e => setFilterRegion(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-purple-500 outline-none">
            <option value="All">All Regions</option>
            {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-purple-500 outline-none">
            <option value="All">All Statuses</option>
            <option value="critical">Critical</option>
            <option value="low">Low Stock</option>
            <option value="expiring">Near Expiry</option>
            <option value="adequate">Adequate</option>
          </select>
          <button onClick={loadStocks} className="ml-auto p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-base">refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48 gap-3 text-slate-400 text-sm">
            <span className="material-symbols-outlined animate-spin">sync</span>Loading from Supabase...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-slate-500">
            <span className="material-symbols-outlined text-3xl">medication_liquid</span>
            <span className="text-sm">No stock records found.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800/80 bg-slate-950/50">
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Region</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Facility</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider hidden md:table-cell">Drug</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Stock Level</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-semibold uppercase tracking-wider hidden lg:table-cell">Expiry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filtered.map(stock => {
                  const statusKey = getStockStatus(stock);
                  const sc = DRUG_COLORS[statusKey];
                  const pct = Math.min(100, Math.round((stock.stock_units / (stock.reorder_threshold * 2)) * 100));
                  return (
                    <tr key={stock.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-semibold text-white">{stock.region}</td>
                      <td className="px-4 py-3 text-slate-300 max-w-[200px] truncate">{stock.facility_name}</td>
                      <td className="px-4 py-3 text-slate-400 hidden md:table-cell">{stock.drug_name}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-800 rounded-full h-1.5 w-20">
                            <div className={`${sc.bar} h-1.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className={`font-bold ${sc.color}`}>{stock.stock_units.toLocaleString()}</span>
                        </div>
                        <p className="text-[10px] text-slate-600 mt-0.5">Threshold: {stock.reorder_threshold.toLocaleString()}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${sc.bg} ${sc.color}`}>
                          {sc.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 hidden lg:table-cell">{stock.expiry_date || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
