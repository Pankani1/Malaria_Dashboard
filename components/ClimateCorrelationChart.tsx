import React from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface ClimateCorrelationProps {
  historyData: any[];
}

export const ClimateCorrelationChart: React.FC<ClimateCorrelationProps> = ({ historyData }) => {
  const formattedData = historyData.slice(-12).map((item) => ({
    date: item.date,
    cases: item.cases,
    rainfall: item.rainfall_mm,
    temperature: item.temp_c,
  }));

  return (
    <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-blue-400">rainy</span>
            <span>Climate Factor Correlation (Rainfall vs Transmission)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Observing the 1–2 month lag between heavy rainfall (vector breeding) and malaria case surges.
          </p>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={formattedData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="left" stroke="#38bdf8" label={{ value: 'Cases', angle: -90, position: 'insideLeft', fill: '#38bdf8', fontSize: 11 }} />
            <YAxis yAxisId="right" orientation="right" stroke="#60a5fa" label={{ value: 'Rainfall (mm)', angle: 90, position: 'insideRight', fill: '#60a5fa', fontSize: 11 }} />
            <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
            <Legend wrapperStyle={{ paddingTop: 10, fontSize: 12 }} />
            <Bar yAxisId="right" dataKey="rainfall" fill="#3b82f6" opacity={0.4} name="Rainfall (mm)" radius={[4, 4, 0, 0]} />
            <Line yAxisId="left" type="monotone" dataKey="cases" stroke="#f43f5e" strokeWidth={3} name="Malaria Cases" dot={{ r: 4 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
