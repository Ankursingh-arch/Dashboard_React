import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { Search } from 'lucide-react';
import { useStations } from '../lib/station-context';
import { StationStatus } from '../types/station';

type SortKey = 'name' | 'transactions' | 'successRate' | 'status';

const STATUS_CFG: Record<StationStatus, { label: string; color: string; bg: string }> = {
  healthy:  { label: 'Healthy',  color: '#188038', bg: '#e6f4ea' },
  warning:  { label: 'Warning',  color: '#e37400', bg: '#fef7e0' },
  critical: { label: 'Critical', color: '#d93025', bg: '#fce8e6' },
  down:     { label: 'Down',     color: '#d93025', bg: '#fce8e6' },
};

export function Stations() {
  const { stations } = useStations();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StationStatus | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('successRate');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const PER_PAGE = 25;

  const filtered = useMemo(() => {
    let list = stations;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((s) =>
        s.id.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.location.city.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') list = list.filter((s) => s.status === statusFilter);

    list = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'transactions') cmp = a.metrics.totalTransactions - b.metrics.totalTransactions;
      else if (sortKey === 'successRate') cmp = a.metrics.successRate - b.metrics.successRate;
      else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [stations, search, statusFilter, sortKey, sortAsc]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function toggleSort(k: SortKey) {
    if (k === sortKey) setSortAsc(!sortAsc);
    else { setSortKey(k); setSortAsc(false); }
    setPage(1);
  }

  const TH = ({ label, sk }: { label: string; sk: SortKey }) => (
    <th
      style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '7px 12px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0', cursor: 'pointer', background: sortKey === sk ? '#f1f3f4' : '#f8f9fa', userSelect: 'none', whiteSpace: 'nowrap' }}
      onClick={() => toggleSort(sk)}
    >
      {label} {sortKey === sk ? (sortAsc ? '↑' : '↓') : ''}
    </th>
  );

  const stats = {
    total: filtered.length,
    healthy: filtered.filter((s) => s.status === 'healthy').length,
    warning: filtered.filter((s) => s.status === 'warning').length,
    critical: filtered.filter((s) => s.status === 'critical' || s.status === 'down').length,
  };

  return (
    <div className="overflow-y-auto" style={{ height: 'calc(100vh - 48px)', background: '#f8f9fa' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '16px 20px' }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, color: '#202124', marginBottom: 4 }}>Station Detail</h1>
        <p style={{ fontSize: 13, color: '#5f6368', marginBottom: 16 }}>
          {stations.length} sites · click a row to view details
        </p>

        {/* Summary chips */}
        <div className="flex gap-2 mb-4">
          {[
            { label: 'All', value: stats.total, status: 'all' as const },
            { label: 'Healthy', value: stats.healthy, status: 'healthy' as StationStatus },
            { label: 'Warning', value: stats.warning, status: 'warning' as StationStatus },
            { label: 'Critical/Down', value: stats.critical, status: 'critical' as StationStatus },
          ].map(({ label, value, status }) => {
            const cfg = status === 'all' ? { color: '#202124', bg: statusFilter === 'all' ? '#1a73e8' : '#f1f3f4', textColor: statusFilter === 'all' ? '#fff' : '#202124' }
              : { color: STATUS_CFG[status].color, bg: statusFilter === status ? STATUS_CFG[status].color : STATUS_CFG[status].bg, textColor: statusFilter === status ? '#fff' : STATUS_CFG[status].color };
            return (
              <button
                key={label}
                onClick={() => { setStatusFilter(status); setPage(1); }}
                style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 100, padding: '4px 12px', fontSize: 12, fontWeight: 500, background: cfg.bg, color: cfg.textColor, border: 'none', cursor: 'pointer', transition: 'all 0.15s' }}
              >
                {label} <span style={{ fontWeight: 700 }}>{value}</span>
              </button>
            );
          })}
          <div className="flex-1" />
          {/* Search */}
          <div className="flex items-center gap-2 rounded" style={{ background: '#fff', border: '1px solid #dadce0', paddingInline: 10, height: 32 }}>
            <Search className="w-3.5 h-3.5" style={{ color: '#9aa0a6', flexShrink: 0 }} />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search station, city..."
              style={{ border: 'none', outline: 'none', fontSize: 13, color: '#202124', width: 200, background: 'transparent' }}
            />
          </div>
        </div>

        {/* Table */}
        <div style={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 8, boxShadow: '0 1px 2px rgba(60,64,67,0.08)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
              <tr>
                <TH label="Station ID" sk="name" />
                <th style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '7px 12px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0', background: '#f8f9fa' }}>Location</th>
                <TH label="Transactions" sk="transactions" />
                <TH label="Success Rate" sk="successRate" />
                <th style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '7px 12px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0', background: '#f8f9fa' }}>Failed</th>
                <th style={{ textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#5f6368', padding: '7px 12px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #dadce0', background: '#f8f9fa' }}>No Battery</th>
                <TH label="Status" sk="status" />
              </tr>
            </thead>
            <tbody>
              {paged.map((s, i) => {
                const cfg = STATUS_CFG[s.status];
                const srColor = s.metrics.successRate >= 70 ? '#188038' : s.metrics.successRate >= 40 ? '#e37400' : '#d93025';
                return (
                  <tr
                    key={s.id}
                    style={{ background: i % 2 === 0 ? '#fff' : '#f8f9fa', cursor: 'pointer' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = '#e8f0fe30'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = i % 2 === 0 ? '#fff' : '#f8f9fa'; }}
                  >
                    <td style={{ padding: '6px 12px', borderBottom: '1px solid #f1f3f4' }}>
                      <Link to={`/stations/${s.id}`} style={{ textDecoration: 'none' }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#1a73e8' }}>{s.id}</div>
                        <div style={{ fontSize: 11, color: '#5f6368' }}>{s.name}</div>
                      </Link>
                    </td>
                    <td style={{ padding: '6px 12px', fontSize: 12, color: '#5f6368', borderBottom: '1px solid #f1f3f4' }}>{s.location.city}, {s.location.state}</td>
                    <td style={{ padding: '6px 12px', fontSize: 13, color: '#202124', borderBottom: '1px solid #f1f3f4' }}>{s.metrics.totalTransactions.toLocaleString()}</td>
                    <td style={{ padding: '6px 12px', borderBottom: '1px solid #f1f3f4' }}>
                      <div className="flex items-center gap-2">
                        <div style={{ width: 48, height: 5, background: '#f1f3f4', borderRadius: 3 }}>
                          <div style={{ width: `${s.metrics.successRate}%`, height: '100%', borderRadius: 3, background: srColor }} />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600, color: srColor }}>{s.metrics.successRate.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '6px 12px', fontSize: 12, color: '#d93025', borderBottom: '1px solid #f1f3f4' }}>{s.metrics.failedSwaps.toLocaleString()}</td>
                    <td style={{ padding: '6px 12px', fontSize: 12, color: s.metrics.noBatteryFailures > 0 ? '#d93025' : '#9aa0a6', borderBottom: '1px solid #f1f3f4' }}>{s.metrics.noBatteryFailures.toLocaleString()}</td>
                    <td style={{ padding: '6px 12px', borderBottom: '1px solid #f1f3f4' }}>
                      <span style={{ fontSize: 11, fontWeight: 600, borderRadius: 100, padding: '2px 9px', background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination */}
          <div
            className="flex items-center justify-between"
            style={{ padding: '8px 16px', borderTop: '1px solid #dadce0', background: '#f8f9fa' }}
          >
            <span style={{ fontSize: 12, color: '#5f6368' }}>
              {filtered.length} results · page {page} of {totalPages}
            </span>
            <div className="flex gap-1">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                style={{ padding: '4px 12px', fontSize: 12, borderRadius: 4, border: '1px solid #dadce0', background: '#fff', color: page === 1 ? '#dadce0' : '#5f6368', cursor: page === 1 ? 'not-allowed' : 'pointer' }}
              >
                Prev
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                style={{ padding: '4px 12px', fontSize: 12, borderRadius: 4, border: '1px solid #dadce0', background: '#fff', color: page === totalPages ? '#dadce0' : '#5f6368', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}
              >
                Next
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
