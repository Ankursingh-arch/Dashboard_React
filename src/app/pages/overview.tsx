import { useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { useStations } from '../lib/station-context';
import { useTheme } from '../lib/theme-context';
import { OperationsMap } from '../components/operations-map';
import { CityStats, FAILURE_LABELS } from '../types/station';

// ─── KPI Card ────────────────────────────────────────────────────────────────

function KpiCard({
  label, value, sub, valueColor,
}: { label: string; value: string | number; sub?: string; valueColor?: string }) {
  return (
    <div className="flex flex-col bg-card border border-border rounded flex-1 min-w-0"
      style={{ padding: '10px 14px', boxShadow: '0 1px 2px rgba(60,64,67,0.08)' }}
    >
      <span className="text-muted-foreground" style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: 1.4 }}>
        {label}
      </span>
      <span className="text-foreground" style={{ fontSize: 22, fontWeight: 600, color: valueColor, lineHeight: 1.3, marginTop: 2 }}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </span>
      {sub && (
        <span className="text-muted-foreground" style={{ fontSize: 11, marginTop: 2, lineHeight: 1.4 }}>{sub}</span>
      )}
    </div>
  );
}

// ─── Overview Page ────────────────────────────────────────────────────────────

export function Overview() {
  const { cityStats, alerts, networkTotals, stations } = useStations();
  const { darkMode } = useTheme();

  const [selectedCityName, setSelectedCityName] = useState<string | null>(null);

  const selectedCity: CityStats | null = selectedCityName
    ? (cityStats.find((c) => c.city === selectedCityName) ?? null)
    : null;

  function handleCitySelect(city: { city: string; state: string } | null) {
    setSelectedCityName(city?.city ?? null);
  }

  const unackedTotal = alerts.filter((a) => !a.acknowledged).length;
  const critCount    = alerts.filter((a) => a.severity === 'critical' && !a.acknowledged).length;
  const warnCount    = alerts.filter((a) => a.severity === 'warning'  && !a.acknowledged).length;

  // Decide which data to show in the KPI strip
  const isCity = selectedCity !== null;

  const successRate = isCity ? selectedCity!.successRate : networkTotals.successRate;
  const successColor = successRate >= 70 ? 'var(--status-healthy)' : successRate >= 40 ? 'var(--status-warning)' : 'var(--status-critical)';

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: 'calc(100vh - 48px)' }}>
      {/* Map */}
      <div className="flex-1 overflow-hidden">
        <OperationsMap
          cityStats={cityStats}
          stations={stations}
          darkMode={darkMode}
          onCitySelect={handleCitySelect}
        />
      </div>

      {/* KPI strip */}
      <div className="bg-background border-t border-border flex-shrink-0" style={{ padding: '8px 14px 10px' }}>
        {/* Region label row */}
        <div className="flex items-center justify-between mb-2" style={{ minHeight: 22 }}>
          {isCity ? (
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--primary)', flexShrink: 0 }} />
              <span className="text-foreground" style={{ fontSize: 12, fontWeight: 600 }}>
                {selectedCity!.city}, {selectedCity!.state}
              </span>
              <span className="text-muted-foreground" style={{ fontSize: 11, marginLeft: 4 }}>
                · {selectedCity!.stationCount} stations
              </span>
              <button
                onClick={() => setSelectedCityName(null)}
                className="flex items-center gap-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                style={{ fontSize: 11, padding: '1px 6px', border: 'none', cursor: 'pointer', marginLeft: 6, background: 'transparent', display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <X className="w-3 h-3" /> Back to network
              </button>
            </div>
          ) : (
            <span className="text-muted-foreground" style={{ fontSize: 11 }}>Network-wide · All India</span>
          )}
        </div>

        {/* Cards */}
        <div className="flex gap-2">
          {isCity ? (
            <>
              <KpiCard
                label="Stations"
                value={selectedCity!.stationCount}
                sub={`${selectedCity!.totalMachines} machines`}
              />
              <KpiCard
                label="Success Rate"
                value={`${selectedCity!.successRate.toFixed(1)}%`}
                sub="swap attempts succeeded"
                valueColor={successColor}
              />
              <KpiCard
                label="Transactions"
                value={selectedCity!.totalTransactions.toLocaleString()}
                sub="last 7 days"
              />
              <KpiCard
                label="Station Health"
                value={`${selectedCity!.healthyCount}H · ${selectedCity!.warningCount}W · ${selectedCity!.criticalCount}C`}
                sub={selectedCity!.downCount > 0 ? `${selectedCity!.downCount} down` : 'no outages'}
                valueColor={selectedCity!.criticalCount > 0 ? 'var(--status-critical)' : selectedCity!.warningCount > 0 ? 'var(--status-warning)' : 'var(--status-healthy)'}
              />
              <KpiCard
                label="Top Issue"
                value={selectedCity!.topFailure ? FAILURE_LABELS[selectedCity!.topFailure] : '—'}
                sub={selectedCity!.topFailure ? 'most common failure' : 'no dominant failure'}
                valueColor={selectedCity!.topFailure ? 'var(--status-critical)' : undefined}
              />
            </>
          ) : (
            <>
              <KpiCard
                label="Total Sites"
                value={networkTotals.totalSites.toLocaleString()}
                sub={`${networkTotals.totalStations.toLocaleString()} stations`}
              />
              <KpiCard
                label="Success Rate"
                value={`${networkTotals.successRate.toFixed(1)}%`}
                sub="swap attempts succeeded"
                valueColor={successColor}
              />
              <KpiCard
                label="Transactions"
                value={networkTotals.totalTransactions.toLocaleString()}
                sub="last 7 days"
              />
              <KpiCard
                label="Active Alerts"
                value={unackedTotal.toLocaleString()}
                sub={`${critCount} critical, ${warnCount} warning`}
                valueColor={critCount > 0 ? 'var(--status-critical)' : undefined}
              />
              <KpiCard
                label="Top Issue"
                value={networkTotals.topFailureLabel}
                sub={`${networkTotals.topFailureCount.toLocaleString()} occurrences`}
                valueColor="var(--status-critical)"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
