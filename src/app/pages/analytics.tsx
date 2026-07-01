import { useMemo } from 'react';
import { useStations } from '../lib/station-context';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from 'recharts';
import { FAILURE_LABELS, FAILURE_COLORS, FailureCategory } from '../types/station';

const TT_STYLE = {
  contentStyle: {
    background: '#fff', border: '1px solid #dadce0', borderRadius: 6,
    fontSize: 12, color: '#202124', boxShadow: '0 2px 4px rgba(60,64,67,0.15)',
  },
};

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 8, padding: '14px 16px', boxShadow: '0 1px 2px rgba(60,64,67,0.08)' }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: '#202124', marginBottom: 2 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 12, color: '#5f6368', marginBottom: 12 }}>{subtitle}</div>}
      {children}
    </div>
  );
}

import React from 'react';

export function Analytics() {
  const { stations, cityStats } = useStations();

  // Failure totals
  const failTotals = useMemo(() => {
    const counts: Partial<Record<FailureCategory, number>> = {};
    stations.forEach((s) =>
      (Object.entries(s.failures) as [FailureCategory, number][]).forEach(([k, v]) => {
        counts[k] = (counts[k] || 0) + v;
      })
    );
    return (Object.entries(counts) as [FailureCategory, number][])
      .sort(([, a], [, b]) => b - a)
      .map(([k, v]) => ({ name: FAILURE_LABELS[k], value: v, color: FAILURE_COLORS[k] }));
  }, [stations]);

  // City performance
  const cityPerf = useMemo(() =>
    [...cityStats]
      .sort((a, b) => b.totalTransactions - a.totalTransactions)
      .slice(0, 10)
      .map((c) => ({
        city: c.city,
        successRate: parseFloat(c.successRate.toFixed(1)),
        transactions: c.totalTransactions,
        color: c.successRate >= 70 ? '#188038' : c.successRate >= 40 ? '#f9ab00' : '#d93025',
      })),
    [cityStats]
  );

  // Status distribution
  const statusDist = [
    { name: 'Healthy',  value: stations.filter((s) => s.status === 'healthy').length,  color: '#188038' },
    { name: 'Warning',  value: stations.filter((s) => s.status === 'warning').length,  color: '#e37400' },
    { name: 'Critical', value: stations.filter((s) => s.status === 'critical').length, color: '#d93025' },
    { name: 'Down',     value: stations.filter((s) => s.status === 'down').length,     color: '#a50e0e' },
  ];

  return (
    <div className="overflow-y-auto" style={{ height: 'calc(100vh - 48px)', background: '#f8f9fa' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '16px 20px' }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, color: '#202124', marginBottom: 4 }}>Demand Analysis</h1>
        <p style={{ fontSize: 13, color: '#5f6368', marginBottom: 16 }}>Network-wide performance metrics and failure analysis</p>

        <div className="grid gap-3 mb-3" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <ChartCard title="Failure Categories" subtitle="Total failures by type across all stations">
            <div style={{ marginTop: 4 }}>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={failTotals} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#f1f3f4" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#5f6368' }} angle={-20} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 10, fill: '#9aa0a6' }} />
                  <Tooltip {...TT_STYLE} />
                  <Bar dataKey="value" name="Failures" radius={[3, 3, 0, 0]}>
                    {failTotals.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Station Status Distribution" subtitle="Current health across all sites">
            <div style={{ marginTop: 4, display: 'flex', alignItems: 'center' }}>
              <ResponsiveContainer width="60%" height={220}>
                <PieChart>
                  <Pie data={statusDist} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={2} dataKey="value">
                    {statusDist.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip {...TT_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2" style={{ flex: 1 }}>
                {statusDist.map(({ name, value, color }) => (
                  <div key={name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div style={{ width: 10, height: 10, borderRadius: 2, background: color, flexShrink: 0 }} />
                      <span style={{ fontSize: 12, color: '#5f6368' }}>{name}</span>
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#202124' }}>{value}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between" style={{ borderTop: '1px solid #dadce0', paddingTop: 8, marginTop: 4 }}>
                  <span style={{ fontSize: 12, color: '#9aa0a6' }}>Total</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#202124' }}>{stations.length}</span>
                </div>
              </div>
            </div>
          </ChartCard>
        </div>

        <ChartCard title="Success Rate by City" subtitle="Top 10 cities by transaction volume · colored by health">
          <div style={{ marginTop: 4 }}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={cityPerf} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#f1f3f4" />
                <XAxis dataKey="city" tick={{ fontSize: 11, fill: '#5f6368' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#9aa0a6' }} tickFormatter={(v) => `${v}%`} />
                <Tooltip {...TT_STYLE} formatter={(v: number) => [`${v}%`, 'Success Rate']} />
                <Bar dataKey="successRate" name="Success Rate" radius={[3, 3, 0, 0]}>
                  {cityPerf.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

      </div>
    </div>
  );
}
