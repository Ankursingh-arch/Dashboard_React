import { useParams, Link } from 'react-router';
import { ArrowLeft, MapPin } from 'lucide-react';
import { useStations } from '../lib/station-context';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, Legend, ReferenceLine,
} from 'recharts';
import { FAILURE_LABELS, FAILURE_COLORS, FailureCategory } from '../types/station';

function KpiCard({ label, value, sub, valueColor }: { label: string; value: string | number; sub?: string; valueColor?: string }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 8, padding: '10px 14px', flex: 1, minWidth: 0, boxShadow: '0 1px 2px rgba(60,64,67,0.08)' }}>
      <div style={{ fontSize: 11, fontWeight: 500, color: '#9aa0a6', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, color: valueColor || '#202124', lineHeight: 1.3, marginTop: 2 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: '#5f6368', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 8, padding: '14px 16px', boxShadow: '0 1px 2px rgba(60,64,67,0.08)' }}>
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#202124' }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: '#5f6368', marginTop: 2 }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { label: string; bg: string; color: string }> = {
    healthy:  { label: 'Healthy',  bg: '#e6f4ea', color: '#188038' },
    warning:  { label: 'Warning',  bg: '#fef7e0', color: '#e37400' },
    critical: { label: 'Critical', bg: '#fce8e6', color: '#d93025' },
    down:     { label: 'Down',     bg: '#fce8e6', color: '#d93025' },
  };
  const c = cfg[status] || { label: status, bg: '#f1f3f4', color: '#5f6368' };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', borderRadius: 100, padding: '2px 10px', fontSize: 12, fontWeight: 600, background: c.bg, color: c.color }}>
      {c.label}
    </span>
  );
}

const TT = { contentStyle: { background: '#fff', border: '1px solid #dadce0', borderRadius: 6, fontSize: 12, color: '#202124', boxShadow: '0 2px 4px rgba(60,64,67,0.15)' } };

import React from 'react';

export function StationDetail() {
  const { id } = useParams<{ id: string }>();
  const { getStationById, alerts } = useStations();
  const station = id ? getStationById(id) : undefined;
  const stationAlerts = alerts.filter((a) => a.stationId === id).slice(0, 10);

  if (!station) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div style={{ fontSize: 16, fontWeight: 600, color: '#202124', marginBottom: 8 }}>Station not found</div>
          <Link to="/stations"><button style={{ fontSize: 13, color: '#1a73e8', background: 'none', border: 'none', cursor: 'pointer' }}>← Back to stations</button></Link>
        </div>
      </div>
    );
  }

  const { metrics, failures, hourlyData, batteries, location, status } = station;

  const failureData = (Object.entries(failures) as [FailureCategory, number][])
    .filter(([, v]) => v > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([k, v]) => ({ name: FAILURE_LABELS[k], value: v, color: FAILURE_COLORS[k] }));

  const baseline = Math.min(85, metrics.successRate + 15);
  const successColor = metrics.successRate >= 70 ? '#188038' : metrics.successRate >= 40 ? '#e37400' : '#d93025';

  return (
    <div className="overflow-y-auto" style={{ height: 'calc(100vh - 48px)', background: '#f8f9fa' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '16px 20px' }}>

        <div className="flex items-start gap-3 mb-4">
          <Link to="/stations">
            <button style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: '1px solid #dadce0', background: '#fff', cursor: 'pointer', flexShrink: 0 }}>
              <ArrowLeft className="w-4 h-4" style={{ color: '#5f6368' }} />
            </button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 style={{ fontSize: 20, fontWeight: 600, color: '#202124' }}>{station.name}</h1>
              <StatusBadge status={status} />
            </div>
            <div className="flex items-center gap-4 mt-1">
              <span style={{ fontSize: 12, color: '#5f6368', fontFamily: 'monospace' }}>{station.id}</span>
              <div className="flex items-center gap-1" style={{ fontSize: 12, color: '#5f6368' }}>
                <MapPin className="w-3 h-3" />{location.city}, {location.state}
              </div>
              <span style={{ fontSize: 12, color: '#9aa0a6' }}>{station.machineCount} machine{station.machineCount > 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mb-4">
          <KpiCard label="Success Rate" value={`${metrics.successRate.toFixed(1)}%`} sub="of swap attempts" valueColor={successColor} />
          <KpiCard label="Total Swaps" value={metrics.totalTransactions.toLocaleString()} sub="in selected window" />
          <KpiCard label="Failed Swaps" value={metrics.failedSwaps.toLocaleString()} sub="unsuccessful" valueColor={metrics.failedSwaps > 0 ? '#d93025' : '#202124'} />
          <KpiCard label="Avg Duration" value={`${metrics.avgDuration}s`} sub="per swap" />
          <KpiCard label="No-Battery Fails" value={metrics.noBatteryFailures.toLocaleString()} sub="drivers turned away" valueColor={metrics.noBatteryFailures > 0 ? '#d93025' : '#202124'} />
          <KpiCard label="Anomaly Score" value={metrics.anomalyScore.toFixed(3)} sub="lower = more anomalous" valueColor={metrics.anomalyScore < 0.35 ? '#d93025' : metrics.anomalyScore < 0.6 ? '#e37400' : '#188038'} />
        </div>

        <div className="grid gap-3 mb-3" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <ChartCard title="Swap Timeline — Last 24 Hours" subtitle="Total attempts vs. successful swaps">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={hourlyData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#f1f3f4" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#9aa0a6' }} tickFormatter={(h) => `${h}h`} interval={3} />
                <YAxis tick={{ fontSize: 10, fill: '#9aa0a6' }} />
                <Tooltip {...TT} labelFormatter={(h) => `Hour ${h}:00`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="attempts" stroke="#1a73e8" strokeWidth={1.5} dot={false} name="Attempts" />
                <Line type="monotone" dataKey="successes" stroke="#188038" strokeWidth={1.5} dot={false} name="Successes" />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Failure Breakdown" subtitle="By category">
            {failureData.length === 0 ? (
              <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9aa0a6', fontSize: 13 }}>No failures recorded</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={failureData} layout="vertical" margin={{ top: 0, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid horizontal={false} stroke="#f1f3f4" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#9aa0a6' }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#5f6368' }} width={130} />
                  <Tooltip {...TT} />
                  <Bar dataKey="value" radius={[0, 3, 3, 0]} name="Failures">
                    {failureData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        <div className="grid gap-3" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <ChartCard title="Success Rate Trend" subtitle="Hourly vs. baseline">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={hourlyData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#f1f3f4" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#9aa0a6' }} tickFormatter={(h) => `${h}h`} interval={3} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#9aa0a6' }} tickFormatter={(v) => `${v}%`} />
                <Tooltip {...TT} labelFormatter={(h) => `Hour ${h}:00`} formatter={(v: number) => [`${v.toFixed(1)}%`]} />
                <ReferenceLine y={baseline} stroke="#9aa0a6" strokeDasharray="4 3" label={{ value: 'Baseline', position: 'right', fontSize: 9, fill: '#9aa0a6' }} />
                <Line type="monotone" dataKey="successRate" stroke={successColor} strokeWidth={1.5} dot={false} name="Success %" />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Alert History" subtitle="Recent alerts for this station">
            {stationAlerts.length === 0 ? (
              <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9aa0a6', fontSize: 13 }}>No recent alerts</div>
            ) : (
              <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f8f9fa' }}>
                      {['Sev', 'Message', 'Time'].map((h) => (
                        <th key={h} style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '5px 8px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {stationAlerts.map((a, i) => (
                      <tr key={a.id} style={{ background: i % 2 === 0 ? '#fff' : '#f8f9fa' }}>
                        <td style={{ padding: '5px 8px' }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: a.severity === 'critical' ? '#d93025' : '#e37400', display: 'inline-block' }} />
                        </td>
                        <td style={{ padding: '5px 8px', fontSize: 11, color: '#5f6368', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.message}</td>
                        <td style={{ padding: '5px 8px', fontSize: 11, color: '#9aa0a6', whiteSpace: 'nowrap' }}>{a.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ChartCard>
        </div>

        <div className="mt-3" style={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 8, padding: '14px 16px', boxShadow: '0 1px 2px rgba(60,64,67,0.08)' }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#202124', marginBottom: 12 }}>Battery Inventory</div>
          <div className="flex gap-3">
            {[
              { label: 'Ready', value: batteries.ready, color: '#188038', bg: '#e6f4ea' },
              { label: 'Early Eligible', value: batteries.earlyEligible, color: '#1e8e3e', bg: '#ceead6' },
              { label: 'Charging', value: batteries.charging, color: '#1a73e8', bg: '#e8f0fe' },
              { label: 'Faulty', value: batteries.faulty, color: '#d93025', bg: '#fce8e6' },
              { label: 'Not Ready', value: batteries.notReady, color: '#9aa0a6', bg: '#f1f3f4' },
              { label: 'Total', value: batteries.total, color: '#202124', bg: '#f1f3f4' },
            ].map(({ label, value, color, bg }) => (
              <div key={label} style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 600, color, background: bg, borderRadius: 8, padding: '8px 0' }}>{value}</div>
                <div style={{ fontSize: 11, color: '#5f6368', marginTop: 4 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
