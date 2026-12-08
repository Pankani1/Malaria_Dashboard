'use client';
import React from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Panel } from '@/components/ui/Page';

interface Props { historyData: any[] }

const AXIS = { stroke: '#6F7B76', tick: { fontSize: 12, fill: '#54605B' } };
const TIP = { contentStyle: { backgroundColor: '#fff', borderColor: '#C9D1CD', borderRadius: 6, fontSize: 13 } };

/** Two stacked charts on one time axis instead of one chart with two y-scales. */
export const ClimateCorrelationChart: React.FC<Props> = ({ historyData }) => {
  const data = historyData.slice(-12).map((i) => ({ date: i.date, cases: i.cases, rainfall: i.rainfall_mm }));
  return (
    <Panel title="Rainfall and cases, last 12 months"
      note="Synthetic data. Co-movement does not show causation.">
      <div className="space-y-2">
        <p className="text-sm font-medium text-slate-300">Cases</p>
        <div className="h-40" role="img" aria-label="Line chart of monthly cases, last 12 months">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} syncId="climate" margin={{ left: 0, right: 8 }}>
              <CartesianGrid stroke="#DDE3E0" vertical={false} />
              <XAxis dataKey="date" hide />
              <YAxis {...AXIS} width={56} />
              <Tooltip {...TIP} />
              <Line dataKey="cases" name="Cases (synthetic)" stroke="#0F6B5C" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="pt-2 text-sm font-medium text-slate-300">Rainfall (mm)</p>
        <div className="h-40" role="img" aria-label="Bar chart of monthly rainfall, last 12 months">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} syncId="climate" margin={{ left: 0, right: 8 }}>
              <CartesianGrid stroke="#DDE3E0" vertical={false} />
              <XAxis dataKey="date" {...AXIS} minTickGap={24} />
              <YAxis {...AXIS} width={56} />
              <Tooltip {...TIP} />
              <Bar dataKey="rainfall" name="Rainfall mm (synthetic)" fill="#3462A0" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Panel>
  );
};
