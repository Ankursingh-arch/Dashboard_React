export type StationStatus = 'healthy' | 'warning' | 'critical' | 'down';
export type AlertSeverity = 'critical' | 'warning';

export type FailureCategory =
  | 'NO_BATTERY'
  | 'API_ERROR'
  | 'DOCK_MECHANICAL'
  | 'VIN_BLACKLISTED'
  | 'DOCK_FULL'
  | 'OTHER';

export const FAILURE_LABELS: Record<FailureCategory, string> = {
  NO_BATTERY: 'No Battery Available',
  API_ERROR: 'API / System Error',
  DOCK_MECHANICAL: 'Dock Mechanical Issue',
  VIN_BLACKLISTED: 'VIN Blacklisted',
  DOCK_FULL: 'Dock Full',
  OTHER: 'Other',
};

export const FAILURE_COLORS: Record<FailureCategory, string> = {
  NO_BATTERY: '#d93025',
  API_ERROR: '#e37400',
  DOCK_MECHANICAL: '#f9ab00',
  VIN_BLACKLISTED: '#78909c',
  DOCK_FULL: '#7b1fa2',
  OTHER: '#9e9e9e',
};

export type BatteryReadinessState = 'ready' | 'early_eligible' | 'charging' | 'faulty' | 'not_ready';

export interface BatteryInventory {
  ready: number;
  earlyEligible: number;
  charging: number;
  faulty: number;
  notReady: number;
  total: number;
}

export interface StationMetrics {
  totalTransactions: number;
  successfulSwaps: number;
  failedSwaps: number;
  successRate: number;      // 0–100
  avgDuration: number;      // seconds
  duplicateTaps: number;
  anomalyScore: number;     // 0–1; lower = more anomalous (Isolation Forest)
  noBatteryFailures: number;
}

export interface Station {
  id: string;
  name: string;
  machineCount: number;
  location: {
    city: string;
    state: string;
    lat: number;
    lng: number;
  };
  status: StationStatus;
  metrics: StationMetrics;
  failures: Partial<Record<FailureCategory, number>>;
  batteries: BatteryInventory;
  lastActivity: Date;
  isAnomalyFlagged: boolean;
  // Hourly data for charts (last 24 hours)
  hourlyData: Array<{ hour: number; attempts: number; successes: number; successRate: number }>;
}

export interface Alert {
  id: string;
  stationId: string;
  stationName: string;
  city: string;
  severity: AlertSeverity;
  type: 'station_down' | 'low_success' | 'no_battery' | 'high_failure' | 'mechanical' | 'vin_blacklist';
  message: string;
  timestamp: Date;
  acknowledged: boolean;
}

export interface CityStats {
  city: string;
  state: string;
  stationCount: number;
  totalMachines: number;
  totalTransactions: number;
  successRate: number;
  criticalCount: number;
  warningCount: number;
  healthyCount: number;
  downCount: number;
  topFailure: FailureCategory | null;
  lat: number;
  lng: number;
}
