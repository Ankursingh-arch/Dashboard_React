import {
  Station, Alert, StationStatus, FailureCategory,
  FAILURE_LABELS, CityStats, BatteryInventory
} from '../types/station';

export const CITY_CENTERS = [
  { city: 'Bangalore', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.0760, lng: 72.8777 },
  { city: 'Delhi', state: 'Delhi', lat: 28.7041, lng: 77.1025 },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.3850, lng: 78.4867 },
  { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { city: 'Chandigarh', state: 'Punjab', lat: 30.7333, lng: 76.7794 },
  { city: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 },
  { city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { city: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  { city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
];

const STATION_AREAS = [
  'Central Hub', 'East Zone', 'West Zone', 'North Zone', 'South Zone',
  'Airport Road', 'Railway Station', 'Bus Depot', 'Tech Park', 'Mall Road',
  'Industrial Area', 'University Road', 'Market Complex', 'Highway Junction',
  'Ring Road', 'Cyber City', 'Old Town', 'Sector 12', 'Phase II', 'Outer Ring',
];

const ALL_FAILURES: FailureCategory[] = [
  'NO_BATTERY', 'API_ERROR', 'DOCK_MECHANICAL', 'VIN_BLACKLISTED', 'DOCK_FULL', 'OTHER',
];

// Proportional weights matching the spec (~60.7% overall success rate)
// NO_BATTERY: 24,414  API_ERROR: 18,855  DOCK_MECH: 13,835  VIN: 12,635  DOCK_FULL: 3,477
const FAILURE_WEIGHTS: Record<FailureCategory, number> = {
  NO_BATTERY: 0.33,
  API_ERROR: 0.25,
  DOCK_MECHANICAL: 0.19,
  VIN_BLACKLISTED: 0.17,
  DOCK_FULL: 0.05,
  OTHER: 0.01,
};

function rnd(min: number, max: number) { return Math.random() * (max - min) + min; }
function rndInt(min: number, max: number) { return Math.floor(rnd(min, max + 1)); }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

function generateStatus(): StationStatus {
  const r = Math.random();
  // ~55% healthy, ~25% warning, ~15% critical, ~5% down
  if (r < 0.55) return 'healthy';
  if (r < 0.80) return 'warning';
  if (r < 0.95) return 'critical';
  return 'down';
}

function generateFailures(total: number, status: StationStatus): Partial<Record<FailureCategory, number>> {
  const failRate = status === 'down' ? 1.0 : status === 'critical' ? rnd(0.6, 0.9) : status === 'warning' ? rnd(0.3, 0.6) : rnd(0.05, 0.3);
  const failCount = Math.round(total * failRate);
  if (failCount === 0) return {};

  const out: Partial<Record<FailureCategory, number>> = {};
  let remaining = failCount;
  const categories = ALL_FAILURES.filter(() => Math.random() > 0.3).slice(0, rndInt(1, 4));
  if (categories.length === 0) categories.push('NO_BATTERY');

  categories.forEach((cat, i) => {
    const portion = i === categories.length - 1
      ? remaining
      : Math.round(remaining * FAILURE_WEIGHTS[cat] * rnd(0.7, 1.3));
    const clamped = Math.min(portion, remaining);
    if (clamped > 0) { out[cat] = clamped; remaining -= clamped; }
  });

  return out;
}

function generateHourlyData(avgAttempts: number, successRate: number) {
  return Array.from({ length: 24 }, (_, hour) => {
    const peakFactor = hour >= 7 && hour <= 21 ? rnd(0.8, 1.4) : rnd(0.2, 0.6);
    const attempts = Math.round(avgAttempts * peakFactor);
    const rate = Math.min(100, Math.max(0, successRate + rnd(-10, 10)));
    const successes = Math.round(attempts * rate / 100);
    return { hour, attempts, successes, successRate: rate };
  });
}

function generateBatteries(status: StationStatus): BatteryInventory {
  const total = rndInt(24, 48);
  if (status === 'down') return { ready: 0, earlyEligible: 0, charging: 0, faulty: total, notReady: 0, total };
  const faultyPct = status === 'critical' ? rnd(0.1, 0.3) : rnd(0, 0.05);
  const faulty = Math.round(total * faultyPct);
  const remaining = total - faulty;
  const readyPct = status === 'healthy' ? rnd(0.4, 0.65) : status === 'warning' ? rnd(0.15, 0.35) : rnd(0.05, 0.15);
  const ready = Math.round(remaining * readyPct);
  const earlyEligible = Math.round(remaining * rnd(0.05, 0.12));
  const charging = Math.round(remaining * rnd(0.2, 0.35));
  const notReady = remaining - ready - earlyEligible - Math.min(charging, remaining - ready - earlyEligible);
  return { ready, earlyEligible, charging: Math.min(charging, remaining - ready - earlyEligible), faulty, notReady: Math.max(0, notReady), total };
}

export function generateStations(count = 846): Station[] {
  const stations: Station[] = [];

  for (let i = 0; i < count; i++) {
    const loc = pick(CITY_CENTERS);
    const area = pick(STATION_AREAS);
    const status = generateStatus();
    const machineCount = rndInt(1, 3);

    // ~226 avg transactions per station (~192k / 846) — match spec
    const avgTxns = rndInt(80, 420);
    const successRate = status === 'down' ? 0
      : status === 'critical' ? rnd(0, 40)
      : status === 'warning' ? rnd(40, 70)
      : rnd(70, 98);

    const totalTxns = avgTxns * machineCount;
    const successfulSwaps = Math.round(totalTxns * successRate / 100);
    const failedSwaps = totalTxns - successfulSwaps;
    const failures = generateFailures(totalTxns, status);
    const noBatteryFail = failures['NO_BATTERY'] || 0;
    const dupTaps = Math.round(totalTxns * rnd(0.2, 0.45)); // ~33% dup tap rate per spec

    const isAnomaly = status === 'critical' || status === 'down' || (status === 'warning' && Math.random() > 0.5);

    stations.push({
      id: `SUN-${String(i + 1).padStart(4, '0')}`,
      name: `${loc.city} ${area}`,
      machineCount,
      location: {
        ...loc,
        lat: loc.lat + (Math.random() - 0.5) * 0.3,
        lng: loc.lng + (Math.random() - 0.5) * 0.3,
      },
      status,
      metrics: {
        totalTransactions: totalTxns,
        successfulSwaps,
        failedSwaps,
        successRate,
        avgDuration: rndInt(55, 180),
        duplicateTaps: dupTaps,
        anomalyScore: isAnomaly ? rnd(0.0, 0.35) : rnd(0.5, 1.0),
        noBatteryFailures: noBatteryFail,
      },
      failures,
      batteries: generateBatteries(status),
      lastActivity: new Date(Date.now() - rnd(0, 3600000 * (status === 'down' ? 12 : 1))),
      isAnomalyFlagged: isAnomaly,
      hourlyData: generateHourlyData(avgTxns / 12, successRate),
    });
  }

  return stations;
}

export function generateAlerts(stations: Station[]): Alert[] {
  const alerts: Alert[] = [];

  stations.forEach((s) => {
    if (s.status === 'down') {
      alerts.push({
        id: `ALT-${s.id}-DOWN`,
        stationId: s.id,
        stationName: s.name,
        city: s.location.city,
        severity: 'critical',
        type: 'station_down',
        message: `Station DOWN: 0% success over last 10 transactions`,
        timestamp: new Date(Date.now() - rnd(0, 3600000 * 4)),
        acknowledged: false,
      });
    } else if (s.status === 'critical') {
      const topFail = (Object.entries(s.failures) as [FailureCategory, number][])
        .sort(([, a], [, b]) => b - a)[0];
      alerts.push({
        id: `ALT-${s.id}-CRIT`,
        stationId: s.id,
        stationName: s.name,
        city: s.location.city,
        severity: 'critical',
        type: topFail?.[0] === 'NO_BATTERY' ? 'no_battery' : 'low_success',
        message: `Success rate ${s.metrics.successRate.toFixed(0)}%${topFail ? ` — top failure: ${FAILURE_LABELS[topFail[0]]} (${topFail[1]})` : ''}`,
        timestamp: new Date(Date.now() - rnd(0, 3600000 * 6)),
        acknowledged: Math.random() > 0.85,
      });
    } else if (s.status === 'warning' && Math.random() > 0.2) {
      const topFail = (Object.entries(s.failures) as [FailureCategory, number][])
        .sort(([, a], [, b]) => b - a)[0];
      alerts.push({
        id: `ALT-${s.id}-WARN`,
        stationId: s.id,
        stationName: s.name,
        city: s.location.city,
        severity: 'warning',
        type: topFail?.[0] === 'DOCK_MECHANICAL' ? 'mechanical' : 'high_failure',
        message: `Elevated failure rate ${s.metrics.failedSwaps} failures — ${topFail ? FAILURE_LABELS[topFail[0]] : 'mixed errors'}`,
        timestamp: new Date(Date.now() - rnd(0, 3600000 * 12)),
        acknowledged: Math.random() > 0.6,
      });
    }
  });

  return alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
    return b.timestamp.getTime() - a.timestamp.getTime();
  });
}

export function computeCityStats(stations: Station[]): CityStats[] {
  const byCity: Record<string, Station[]> = {};
  stations.forEach((s) => {
    if (!byCity[s.location.city]) byCity[s.location.city] = [];
    byCity[s.location.city].push(s);
  });

  return Object.entries(byCity).map(([city, list]) => {
    const center = CITY_CENTERS.find((c) => c.city === city)!;
    const totalTxns = list.reduce((s, st) => s + st.metrics.totalTransactions, 0);
    const totalSuccess = list.reduce((s, st) => s + st.metrics.successfulSwaps, 0);
    const failCounts: Partial<Record<FailureCategory, number>> = {};
    list.forEach((s) => {
      (Object.entries(s.failures) as [FailureCategory, number][]).forEach(([k, v]) => {
        failCounts[k] = (failCounts[k] || 0) + v;
      });
    });
    const topFail = (Object.entries(failCounts) as [FailureCategory, number][])
      .sort(([, a], [, b]) => b - a)[0];

    return {
      city,
      state: center?.state || '',
      stationCount: list.length,
      totalMachines: list.reduce((s, st) => s + st.machineCount, 0),
      totalTransactions: totalTxns,
      successRate: totalTxns ? (totalSuccess / totalTxns) * 100 : 0,
      criticalCount: list.filter((s) => s.status === 'critical').length,
      warningCount: list.filter((s) => s.status === 'warning').length,
      healthyCount: list.filter((s) => s.status === 'healthy').length,
      downCount: list.filter((s) => s.status === 'down').length,
      topFailure: topFail ? (topFail[0] as FailureCategory) : null,
      lat: center?.lat || 0,
      lng: center?.lng || 0,
    };
  });
}

export function simulateStationUpdate(station: Station): Station {
  // Slight drift in metrics
  const drift = (Math.random() - 0.5) * 2;
  const newRate = Math.min(100, Math.max(0, station.metrics.successRate + drift));
  const newStatus: StationStatus =
    newRate === 0 ? 'down' : newRate < 40 ? 'critical' : newRate < 70 ? 'warning' : 'healthy';

  return {
    ...station,
    status: newStatus,
    metrics: { ...station.metrics, successRate: newRate },
    isAnomalyFlagged: newStatus === 'critical' || newStatus === 'down',
    lastActivity: Math.random() > 0.7 ? new Date() : station.lastActivity,
  };
}
