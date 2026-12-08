'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { GHANA_REGIONS } from '@/lib/mlClient';

export default function ImageDiagnosisPage() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [region, setRegion] = useState('Greater Accra');
  const [notes, setNotes] = useState('');
  const [history, setHistory] = useState<any[]>([]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
      setResult(null);
      setSaved(false);
    };
    reader.readAsDataURL(file);
  }

  async function submit() {
    if (!imagePreview) return;
    setLoading(true);
    setError('');
    setResult(null);
    setSaved(false);

    let resultData: any = null;

    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: imagePreview }),
      });
      if (!res.ok) throw new Error('Request failed');
      resultData = await res.json();
    } catch {
      setError('Classifier unavailable. No result was produced.');
      setLoading(false);
      return;
    }

    setResult(resultData);

    // Save to Supabase
    try {
      const { error: saveError } = await supabase.from('diagnosis_logs').insert([{
        label: resultData.label,
        confidence: resultData.confidence,
        region,
        notes: notes || null,
      }]);
      if (saveError) throw saveError;
      setSaved(true);
      // Refresh recent history
      loadHistory();
    } catch (dbErr) {
      console.warn('Could not save to Supabase', dbErr);
    }

    setLoading(false);
  }

  async function loadHistory() {
    const { data } = await supabase
      .from('diagnosis_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
    if (data) setHistory(data);
  }

  // Load history on mount
  useState(() => { loadHistory(); });

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <span className="material-symbols-outlined text-emerald-400 text-3xl">biotech</span>
          <span>Microscope Blood Smear Diagnosis</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Upload a thin blood smear microscope slide for AI classification. Results are logged to Supabase for laboratory audit trail.
        </p>
      </div>

      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        {/* Region & Notes */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs text-emerald-400">location_on</span>Sample Region
            </label>
            <select value={region} onChange={e => setRegion(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none">
              {GHANA_REGIONS.filter(r => r !== 'All Ghana').map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs text-emerald-400">notes</span>Lab Notes
            </label>
            <input type="text" placeholder="e.g. P.falciparum screen" value={notes}
              onChange={e => setNotes(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 w-full focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
            <span className="material-symbols-outlined text-sm text-emerald-400">upload_file</span> Select Microscope Slide Image
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full text-xs text-slate-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 cursor-pointer"
          />
        </div>

        {imagePreview && (
          <div className="space-y-4 pt-2">
            <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center p-4">
              <img src={imagePreview} alt="Blood smear preview" className="max-h-64 rounded-lg object-contain" />
            </div>
            <button
              onClick={submit}
              disabled={loading}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-5 py-3 rounded-xl text-xs w-full transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10"
            >
              <span className="material-symbols-outlined text-base">{loading ? 'sync' : 'search'}</span>
              <span>{loading ? 'Analyzing Cell Parasites...' : 'Classify Blood Smear Cell'}</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-base">warning</span>
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Classification Output</span>
            <div className="flex items-center gap-2">
              {saved && (
                <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  <span className="material-symbols-outlined text-xs">cloud_done</span>Logged to DB
                </span>
              )}
              <span className={`text-xs font-black px-3 py-1 rounded-md uppercase tracking-wider ${
                result.label === 'parasitized'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}>
                {result.label === 'parasitized' ? 'Plasmodium Infection Detected' : 'Uninfected Cell'}
              </span>
            </div>
          </div>

          <div>
            <p className="text-3xl font-black text-white">
              {(result.confidence * 100).toFixed(1)}% <span className="text-xs font-normal text-slate-400">Confidence</span>
            </p>
            {/* Confidence bar */}
            <div className="mt-2 bg-slate-950 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-700 ${result.label === 'parasitized' ? 'bg-red-500' : 'bg-emerald-500'}`}
                style={{ width: `${(result.confidence * 100).toFixed(0)}%` }}
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">Classification score generated by Computer Vision microservice.</p>
          </div>

          {/* Clinical action */}
          <div className="pt-3 border-t border-slate-800/80">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Recommended Clinical Action</p>
            <p className="text-xs text-slate-300">
              {result.label === 'parasitized'
                ? '⚠️ Parasitized cells detected. Initiate ACT therapy immediately. Confirm with thick blood film. Report to regional surveillance officer.'
                : '✅ No parasitized cells detected. Continue standard malaria prevention protocols and bed net usage.'}
            </p>
          </div>
        </div>
      )}

      {/* Recent Diagnoses */}
      {history.length > 0 && (
        <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 shadow-xl backdrop-blur-xl">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-400 text-base">history</span>
            Recent Diagnoses (Supabase)
          </h2>
          <div className="space-y-2">
            {history.map((h: any) => (
              <div key={h.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-800/60">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${h.label === 'parasitized' ? 'bg-red-400' : 'bg-emerald-400'}`} />
                  <span className="text-slate-300 font-medium">{h.region || '—'}</span>
                </div>
                <span className={`font-bold ${h.label === 'parasitized' ? 'text-red-400' : 'text-emerald-400'}`}>
                  {h.label} ({(h.confidence * 100).toFixed(1)}%)
                </span>
                <span className="text-slate-600">{h.created_at ? new Date(h.created_at).toLocaleDateString() : '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
