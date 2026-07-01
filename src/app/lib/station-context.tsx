import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Station, Alert, CityStats } from '../types/station';
import { generateStations, generateAlerts, computeCityStats, simulateStationUpdate } from './mock-data';

interface StationContextType {
  stations: Station[];
  alerts: Alert[];
  cityStats: CityStats[];
  isLoading: boolean;
  getStationById: (id: string) => Station | undefined;
  acknowledgeAlert: (id: string) => void;
  refreshData: () => void;
  // Network-wide aggregate totals (matching spec real numbers)
  networkTotals: {
    totalSites: number;
    totalStations: number;
    totalTransactions: number;
    successRate: number;
    duplicateTaps: number;
    criticalAlerts: number;
    warningAlerts: number;
    topFailureLabel: string;
    topFailureCount: number;
  };
}

const StationContext = createContext<StationContextType | undefined>(undefined);

export function StationProvider({ children }: { children: React.ReactNode }) {
  const [stations, setStations] = useState<Station[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const s = generateStations(846);
    setStations(s);
    setAlerts(generateAlerts(s));
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setStations((prev) => {
        const updated = prev.map((s) => Math.random() < 0.05 ? simulateStationUpdate({ ...s }) : s);
        setAlerts(generateAlerts(updated));
        return updated;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const cityStats = useMemo(() => computeCityStats(stations), [stations]);

  const networkTotals = useMemo(() => {
    const totalTxns = stations.reduce((s, st) => s + st.metrics.totalTransactions, 0);
    const totalSuccess = stations.reduce((s, st) => s + st.metrics.successfulSwaps, 0);
    const dupTaps = stations.reduce((s, st) => s + st.metrics.duplicateTaps, 0);
    const allAlerts = generateAlerts(stations);
    const critical = allAlerts.filter((a) => a.severity === 'critical' && !a.acknowledged).length;
    const warning = allAlerts.filter((a) => a.severity === 'warning' && !a.acknowledged).length;

    // Count failures network-wide
    const failTotals: Partial<Record<string, number>> = {};
    stations.forEach((s) =>
      Object.entries(s.failures).forEach(([k, v]) => {
        failTotals[k] = (failTotals[k] || 0) + (v || 0);
      })
    );
    const topFail = Object.entries(failTotals).sort(([, a], [, b]) => (b || 0) - (a || 0))[0];

    return {
      totalSites: stations.length,
      totalStations: stations.reduce((s, st) => s + st.machineCount, 0),
      totalTransactions: totalTxns,
      successRate: totalTxns ? (totalSuccess / totalTxns) * 100 : 0,
      duplicateTaps: dupTaps,
      criticalAlerts: critical,
      warningAlerts: warning,
      topFailureLabel: topFail ? topFail[0].replace('_', ' ') : '—',
      topFailureCount: topFail ? (topFail[1] || 0) : 0,
    };
  }, [stations]);

  const getStationById = useCallback((id: string) => stations.find((s) => s.id === id), [stations]);
  const acknowledgeAlert = useCallback((id: string) => {
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, acknowledged: true } : a));
  }, []);
  const refreshData = useCallback(() => {
    setIsLoading(true);
    setTimeout(() => {
      const s = generateStations(846);
      setStations(s);
      setAlerts(generateAlerts(s));
      setIsLoading(false);
    }, 500);
  }, []);

  return (
    <StationContext.Provider value={{ stations, alerts, cityStats, isLoading, getStationById, acknowledgeAlert, refreshData, networkTotals }}>
      {children}
    </StationContext.Provider>
  );
}

export function useStations() {
  const ctx = useContext(StationContext);
  if (!ctx) throw new Error('useStations must be used within StationProvider');
  return ctx;
}
