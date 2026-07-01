import { useMemo, useState } from 'react';
import { useStations } from '../lib/station-context';
import { Station } from '../types/station';
import { Link } from 'react-router';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const READINESS_CONFIG = [
  { key: 'ready',         label: 'Ready',          color: '#188038', bg: '#e6f4ea' },
  { key: 'earlyEligible', label: 'Early Eligible',  color: '#1e8e3e', bg: '#ceead6' },
  { key: 'charging',      label: 'Charging',         color: '#1a73e8', bg: '#e8f0fe' },
  { key: 'faulty',        label: 'Faulty',           color: '#d93025', bg: '#fce8e6' },
  { key: 'notReady',      label: 'Not Ready',        color: '#9aa0a6', bg: '#f1f3f4' },
] as const;

function riskLevel(score: number): { label: string; color: string; bg: string } {
  if (score < 30) return { label: 'High Risk', color: '#d93025', bg: '#fce8e6' };
  if (score < 55) return { label: 'Medium',    color: '#e37400', bg: '#fef7e0' };
  return           { label: 'Low Risk',  color: '#188038', bg: '#e6f4ea' };
}

type SortKey = 'name' | 'readiness' | 'ready' | 'faulty';

export function BatteryReadiness() {
  const { stations } = useStations();
  const [sortKey, setSortKey] = useState<SortKey>('readiness');
  const [sortAsc, setSortAsc] = useState(true);

  const tableData = useMemo(() => {
    const rows = stations.map((s: Station) => {
      const { batteries } = s;
      const readinessScore = batteries.total > 0
        ? Math.round(((batteries.ready + batteries.earlyEligible) / batteries.total) * 100)
        : 0;
      return { id: s.id, name: s.name, city: s.location.city, batteries, readinessScore, status: s.status };
    });

    return rows.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'readiness') cmp = a.readinessScore - b.readinessScore;
      else if (sortKey === 'ready') cmp = a.batteries.ready - b.batteries.ready;
      else if (sortKey === 'faulty') cmp = a.batteries.faulty - b.batteries.faulty;
      return sortAsc ? cmp : -cmp;
    });
  }, [stations, sortKey, sortAsc]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSort(key, !sortAsc);
    else setSort(key, false); // default to descending for numeric
  }
  function setSort(key: SortKey, asc: boolean) { setSortKey(key); setSortAsc(asc); }

  // KPIs
  const totalReady = stations.reduce((s, st) => s + st.batteries.ready, 0);
  const totalEarly = stations.reduce((s, st) => s + st.batteries.earlyEligible, 0);
  const totalCharging = stations.reduce((s, st) => s + st.batteries.charging, 0);
  const totalFaulty = stations.reduce((s, st) => s + st.batteries.faulty, 0);
  const totalNotReady = stations.reduce((s, st) => s + st.batteries.notReady, 0);
  const grandTotal = totalReady + totalEarly + totalCharging + totalFaulty + totalNotReady;

  // Chart data: top 20 stations by readiness score (ascending — most at-risk first)
  const chartData = tableData.slice(0, 20).map((r) => ({
    name: r.id,
    ready: r.batteries.ready,
    early: r.batteries.earlyEligible,
    charging: r.batteries.charging,
    faulty: r.batteries.faulty,
    notReady: r.batteries.notReady,
  }));

  const SortTH = ({ label, sk }: { label: string; sk: SortKey }) => (
    <th
      style={{
        textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368',
        padding: '6px 10px', textTransform: 'uppercase', letterSpacing: '0.04em',
        borderBottom: '1px solid #dadce0', cursor: 'pointer', userSelect: 'none',
        whiteSpace: 'nowrap', background: sortKey === sk ? '#f1f3f4' : '#f8f9fa',
      }}
      onClick={() => toggleSort(sk)}
    >
      {label} {sortKey === sk ? (sortAsc ? '↑' : '↓') : ''}
    </th>
  );

  return (
    <div className="overflow-y-auto" style={{ height: 'calc(100vh - 48px)', background: '#f8f9fa' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '16px 20px' }}>

        {/* Page title */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 600, color: '#202124' }}>Battery Readiness</h1>
            <p style={{ fontSize: 13, color: '#5f6368', marginTop: 2 }}>
              Inventory status across all {stations.length} sites
            </p>
          </div>
        </div>

        {/* KPI strip */}
        <div className="flex gap-3 mb-4">
          {[
            { label: 'Ready',          value: totalReady,    color: '#188038', bg: '#e6f4ea', pct: (totalReady / grandTotal * 100).toFixed(1) },
            { label: 'Early Eligible', value: totalEarly,    color: '#1e8e3e', bg: '#ceead6', pct: (totalEarly / grandTotal * 100).toFixed(1) },
            { label: 'Charging',       value: totalCharging, color: '#1a73e8', bg: '#e8f0fe', pct: (totalCharging / grandTotal * 100).toFixed(1) },
            { label: 'Faulty',         value: totalFaulty,   color: '#d93025', bg: '#fce8e6', pct: (totalFaulty / grandTotal * 100).toFixed(1) },
            { label: 'Not Ready',      value: totalNotReady, color: '#9aa0a6', bg: '#f1f3f4', pct: (totalNotReady / grandTotal * 100).toFixed(1) },
          ].map(({ label, value, color, bg, pct }) => (
            <div
              key={label}
              style={{ flex: 1, background: '#fff', border: '1px solid #dadce0', borderRadius: 8, padding: '10px 14px', boxShadow: '0 1px 2px rgba(60,64,67,0.08)' }}
            >
              <div style={{ fontSize: 11, fontWeight: 500, color: '#9aa0a6', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 600, color, lineHeight: 1.3, marginTop: 2 }}>{value.toLocaleString()}</div>
              <div style={{ fontSize: 11, color: '#5f6368', marginTop: 2 }}>{pct}% of total</div>
            </div>
          ))}
        </div>

        {/* Content: table + chart */}
        <div className="grid gap-3" style={{ gridTemplateColumns: '1fr 420px' }}>
          {/* Table */}
          <div style={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 8, boxShadow: '0 1px 2px rgba(60,64,67,0.08)', overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid #dadce0', fontSize: 14, fontWeight: 600, color: '#202124' }}>
              Station Readiness
            </div>
            <div style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 280px)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                  <tr>
                    <SortTH label="Station" sk="name" />
                    <th style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '6px 10px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0', background: '#f8f9fa' }}>Total</th>
                    <SortTH label="Ready" sk="ready" />
                    <th style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '6px 10px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0', background: '#f8f9fa' }}>Early Elig.</th>
                    <th style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '6px 10px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0', background: '#f8f9fa' }}>Charging</th>
                    <SortTH label="Faulty" sk="faulty" />
                    <SortTH label="Readiness %" sk="readiness" />
                    <th style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '6px 10px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0', background: '#f8f9fa' }}>Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {tableData.map((row, i) => {
                    const risk = riskLevel(row.readinessScore);
                    return (
                      <tr
                        key={row.id}
                        style={{ background: i % 2 === 0 ? '#fff' : '#f8f9fa', cursor: 'pointer' }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = '#e8f0fe30'; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = i % 2 === 0 ? '#fff' : '#f8f9fa'; }}
                      >
                        <td style={{ padding: '5px 10px', borderBottom: '1px solid #f1f3f4' }}>
                          <Link to={`/stations/${row.id}`} style={{ textDecoration: 'none' }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: '#1a73e8' }}>{row.id}</div>
                            <div style={{ fontSize: 11, color: '#5f6368' }}>{row.city}</div>
                          </Link>
                        </td>
                        {[row.batteries.total, row.batteries.ready, row.batteries.earlyEligible, row.batteries.charging, row.batteries.faulty].map((v, ci) => (
                          <td key={ci} style={{ padding: '5px 10px', fontSize: 13, color: '#202124', borderBottom: '1px solid #f1f3f4' }}>{v}</td>
                        ))}
                        <td style={{ padding: '5px 10px', borderBottom: '1px solid #f1f3f4' }}>
                          <div className="flex items-center gap-1.5">
                            <div style={{ flex: 1, height: 6, background: '#f1f3f4', borderRadius: 3, minWidth: 40 }}>
                              <div style={{ width: `${row.readinessScore}%`, height: '100%', borderRadius: 3, background: risk.color }} />
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 600, color: risk.color, minWidth: 30 }}>{row.readinessScore}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '5px 10px', borderBottom: '1px solid #f1f3f4' }}>
                          <span style={{ fontSize: 10, fontWeight: 600, borderRadius: 100, padding: '2px 8px', background: risk.bg, color: risk.color }}>{risk.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Readiness distribution chart */}
          <div style={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 8, padding: '14px 16px', boxShadow: '0 1px 2px rgba(60,64,67,0.08)' }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#202124', marginBottom: 4 }}>Readiness Distribution</div>
            <div style={{ fontSize: 12, color: '#5f6368', marginBottom: 12 }}>Top 20 stations at risk (stacked by battery state)</div>
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 9, fill: '#9aa0a6' }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 9, fill: '#5f6368' }} width={72} />
                <Tooltip
                  contentStyle={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 6, fontSize: 11, color: '#202124' }}
                />
                <Bar dataKey="ready"    stackId="a" fill="#188038" name="Ready" />
                <Bar dataKey="early"    stackId="a" fill="#34a853" name="Early Eligible" />
                <Bar dataKey="charging" stackId="a" fill="#1a73e8" name="Charging" />
                <Bar dataKey="faulty"   stackId="a" fill="#d93025" name="Faulty" />
                <Bar dataKey="notReady" stackId="a" fill="#9aa0a6" name="Not Ready" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
