import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

interface DemographicBreakdownProps {
  selectedAgeGroup: string;
  onSelectAgeGroup: (ageGroup: string) => void;
}

const AGE_DISTRIBUTION = [
  { name: '< 5 Years (High Risk)', value: 42.5, color: '#f43f5e', deathsPct: 68.0 },
  { name: '5 - 14 Years', value: 32.5, color: '#f59e0b', deathsPct: 18.0 },
  { name: '15+ Years (Adults)', value: 25.0, color: '#3b82f6', deathsPct: 14.0 },
];

export const DemographicBreakdown: React.FC<DemographicBreakdownProps> = ({
  selectedAgeGroup,
  onSelectAgeGroup,
}) => {
  return (
    <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-rose-400">child_care</span>
            <span>Vulnerable Population & Demographic Impact</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Children under 5 represent 42.5% of total infections and 68.0% of malaria mortality in Ghana.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* Pie Chart */}
        <div className="h-64 w-full">
          <h4 className="text-xs font-semibold text-slate-400 uppercase text-center mb-2">
            Malaria Case Distribution by Age
          </h4>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={AGE_DISTRIBUTION}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {AGE_DISTRIBUTION.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Severe Outcomes vs Age */}
        <div className="h-64 w-full">
          <h4 className="text-xs font-semibold text-slate-400 uppercase text-center mb-2">
            Mortality Share (% of Total Deaths)
          </h4>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={AGE_DISTRIBUTION} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#94a3b8" unit="%" />
              <YAxis dataKey="name" type="category" stroke="#94a3b8" tick={{ fontSize: 10 }} width={110} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
              <Bar dataKey="deathsPct" fill="#f43f5e" radius={[0, 6, 6, 0]} name="Mortality Share %" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
