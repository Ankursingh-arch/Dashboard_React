import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as h3 from 'h3-js';
import { useNavigate } from 'react-router';
import { ArrowLeft, X } from 'lucide-react';
import type { Feature, FeatureCollection } from 'geojson';
import { CityStats, Station, StationStatus, FailureCategory, FAILURE_LABELS } from '../types/station';

const DARK_STYLE  = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const LIGHT_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

const INDIA_CENTER: [number, number] = [80.0, 22.0];
const INDIA_ZOOM = 4.2;
const REGION_ZOOM_THRESHOLD = 6.8;

const STATUS_COLOR: Record<StationStatus, string> = {
  healthy: '#34a853',
  warning: '#f9ab00',
  critical: '#ea4335',
  down:     '#ea4335',
};
const STATUS_LABEL: Record<StationStatus, string> = {
  healthy: 'Healthy', warning: 'Warning', critical: 'Critical', down: 'Down',
};
const SEVERITY_RANK: Record<StationStatus, number> = { healthy: 1, warning: 2, critical: 3, down: 3 };

function cityBubbleColor(rate: number) {
  if (rate >= 70) return '#34a853';
  if (rate >= 40) return '#f9ab00';
  return '#ea4335';
}

function resolutionForZoom(zoom: number) {
  if (zoom < 8.5)  return 6;
  if (zoom < 10.5) return 7;
  if (zoom < 12.5) return 8;
  return 9;
}

function emptyFC(): FeatureCollection {
  return { type: 'FeatureCollection', features: [] };
}

interface HexPanel {
  cell: string;
  stationCount: number;
  healthy: number;
  warning: number;
  critical: number;
  avgSuccessRate: number;
  avgBatteryReadiness: number;
  topFailure: string | null;
  stations: Station[];
}

interface OperationsMapProps {
  cityStats: CityStats[];
  stations: Station[];
  darkMode: boolean;
  onCitySelect: (city: { city: string; state: string } | null) => void;
}

export function OperationsMap({ cityStats, stations, darkMode, onCitySelect }: OperationsMapProps) {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef      = useRef<maplibregl.Map | null>(null);
  const popupRef    = useRef<maplibregl.Popup | null>(null);

  const stationsRef    = useRef(stations);
  stationsRef.current  = stations;
  const cityStatsRef   = useRef(cityStats);
  cityStatsRef.current = cityStats;
  const onCitySelectRef = useRef(onCitySelect);
  onCitySelectRef.current = onCitySelect;

  const [ready, setReady]               = useState(false);
  const [mode, setMode]                 = useState<'network' | 'region'>('network');
  const [hexRes, setHexRes]             = useState(7);
  const hexResRef                       = useRef(7);
  const [visibleCount, setVisibleCount] = useState(0);
  const [nearLabel, setNearLabel]       = useState<{ city: string; state: string } | null>(null);
  const [hexPanel, setHexPanel]         = useState<HexPanel | null>(null);

  // ── overlay theme helpers ───────────────────────────────────────────────
  const ovBg     = darkMode ? 'rgba(26,31,46,0.92)' : 'rgba(255,255,255,0.92)';
  const ovText   = darkMode ? '#fff'                : '#202124';
  const ovSub    = darkMode ? 'rgba(255,255,255,0.55)' : '#5f6368';
  const ovBorder = darkMode ? 'rgba(255,255,255,0.1)' : '#dadce0';

  // ── GeoJSON builders ───────────────────────────────────────────────────
  function cityFeatureCollection(stats: CityStats[]): FeatureCollection {
    const maxTxns = Math.max(1, ...stats.map((c) => c.totalTransactions));
    return {
      type: 'FeatureCollection',
      features: stats.map((cs) => ({
        type: 'Feature',
        properties: {
          city: cs.city,
          state: cs.state,
          radius: Math.max(6, Math.min(20, (cs.totalTransactions / maxTxns) * 22)),
          color: cityBubbleColor(cs.successRate),
          successRate: cs.successRate,
          stationCount: cs.stationCount,
          totalTransactions: cs.totalTransactions,
          criticalCount: cs.criticalCount,
          warningCount: cs.warningCount,
          healthyCount: cs.healthyCount,
          topFailure: cs.topFailure ? FAILURE_LABELS[cs.topFailure] : '',
        },
        geometry: { type: 'Point', coordinates: [cs.lng, cs.lat] },
      })),
    };
  }

  // ── add all map sources + layers (called on init and after style switch) ──
  function setupMapContent(m: maplibregl.Map, dark: boolean) {
    m.addSource('cities',  { type: 'geojson', data: cityFeatureCollection(cityStatsRef.current) });
    m.addSource('hexgrid', { type: 'geojson', data: emptyFC() });
    m.addSource('stations',{ type: 'geojson', data: emptyFC() });

    m.addLayer({
      id: 'city-circles', type: 'circle', source: 'cities',
      paint: {
        'circle-radius':       ['get', 'radius'],
        'circle-color':        ['get', 'color'],
        'circle-opacity':       0.85,
        'circle-stroke-color': 'rgba(255,255,255,0.35)',
        'circle-stroke-width':  1,
      },
    });
    m.addLayer({
      id: 'city-labels', type: 'symbol', source: 'cities',
      layout: {
        'text-field':  ['get', 'city'],
        'text-size':    10.5,
        'text-offset': [0, 1.6],
        'text-anchor': 'top',
        'text-font':   ['Noto Sans Regular'],
      },
      paint: {
        'text-color':      dark ? 'rgba(255,255,255,0.75)' : 'rgba(32,33,36,0.85)',
        'text-halo-color': dark ? 'rgba(0,0,0,0.6)'        : 'rgba(255,255,255,0.9)',
        'text-halo-width': 1.5,
      },
    });

    m.addLayer({
      id: 'hex-fill', type: 'fill', source: 'hexgrid',
      layout: { visibility: 'none' },
      paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['get', 'opacity'] },
    });
    m.addLayer({
      id: 'hex-line', type: 'line', source: 'hexgrid',
      layout: { visibility: 'none' },
      paint: { 'line-color': dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.1)', 'line-width': 1 },
    });

    m.addLayer({
      id: 'station-points', type: 'circle', source: 'stations',
      layout: { visibility: 'none' },
      paint: {
        'circle-radius':       5.5,
        'circle-color':        ['get', 'color'],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1,
      },
    });
  }

  // ── region layer refresh (only cells that contain stations) ────────────
  function refreshRegionLayers() {
    const map = mapRef.current;
    if (!map) return;
    const bounds = map.getBounds();
    const north = bounds.getNorth(), south = bounds.getSouth();
    const east  = bounds.getEast(),  west  = bounds.getWest();

    const res = resolutionForZoom(map.getZoom());
    hexResRef.current = res;
    setHexRes(res);

    const stationsInView = stationsRef.current.filter(
      (s) => s.location.lat <= north && s.location.lat >= south &&
             s.location.lng <= east  && s.location.lng >= west,
    );
    setVisibleCount(stationsInView.length);

    // Build cell → statuses map (only occupied cells)
    const cellStatuses = new Map<string, StationStatus[]>();
    stationsInView.forEach((s) => {
      const cell = h3.latLngToCell(s.location.lat, s.location.lng, res);
      const arr  = cellStatuses.get(cell);
      if (arr) arr.push(s.status); else cellStatuses.set(cell, [s.status]);
    });

    const hexFeatures: Feature[] = [...cellStatuses.entries()].map(([cell, statuses]) => {
      const boundary = h3.cellToBoundary(cell, true) as [number, number][];
      const worst = statuses.reduce((acc, s) => Math.max(acc, SEVERITY_RANK[s]), 0);
      const color  = worst === 3 ? '#ea4335' : worst === 2 ? '#f9ab00' : '#34a853';
      return {
        type: 'Feature',
        properties: { color, opacity: 0.22, count: statuses.length, cell },
        geometry: { type: 'Polygon', coordinates: [boundary] },
      };
    });

    const stationFeatures: Feature[] = stationsInView.map((s) => ({
      type: 'Feature',
      properties: {
        id: s.id, name: s.name, status: s.status, color: STATUS_COLOR[s.status],
        successRate: s.metrics.successRate, txns: s.metrics.totalTransactions,
      },
      geometry: { type: 'Point', coordinates: [s.location.lng, s.location.lat] },
    }));

    (map.getSource('hexgrid')   as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: hexFeatures });
    (map.getSource('stations')  as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: stationFeatures });

    // nearest city label
    const center = map.getCenter();
    let best: CityStats | null = null, bestD = Infinity;
    for (const c of cityStatsRef.current) {
      const d = (c.lat - center.lat) ** 2 + (c.lng - center.lng) ** 2;
      if (d < bestD) { bestD = d; best = c; }
    }
    setNearLabel(best ? { city: best.city, state: best.state } : null);
  }

  function applyMode(zoom: number) {
    const map = mapRef.current;
    if (!map) return;
    const inRegion = zoom >= REGION_ZOOM_THRESHOLD;
    setMode((prev) => (prev === (inRegion ? 'region' : 'network') ? prev : (inRegion ? 'region' : 'network')));
    if (!inRegion) setHexPanel(null);
    const vis = (id: string, show: boolean) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', show ? 'visible' : 'none');
    };
    vis('city-circles',   !inRegion);
    vis('city-labels',    !inRegion);
    vis('hex-fill',        inRegion);
    vis('hex-line',        inRegion);
    vis('station-points',  inRegion);
    if (inRegion) refreshRegionLayers();
    else if (popupRef.current) popupRef.current.remove();
  }

  // ── map init (once) ────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: darkMode ? DARK_STYLE : LIGHT_STYLE,
      center: INDIA_CENTER,
      zoom:   INDIA_ZOOM,
      minZoom: 3.2,
      maxZoom: 15,
      attributionControl: false,
    });
    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }));

    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, maxWidth: '220px' });
    popupRef.current = popup;

    map.on('load', () => {
      setupMapContent(map, darkMode);
      applyMode(map.getZoom());
      setReady(true);

      map.on('moveend', () => applyMode(map.getZoom()));

      // City bubble click → fly in + notify parent
      map.on('click', 'city-circles', (e) => {
        const f = e.features?.[0];
        if (!f || f.geometry.type !== 'Point') return;
        const [lng, lat] = f.geometry.coordinates as [number, number];
        const p = f.properties as Record<string, unknown>;
        onCitySelectRef.current?.({ city: p.city as string, state: p.state as string });
        map.flyTo({ center: [lng, lat], zoom: 10.5, duration: 1100 });
      });

      // Hex cell click → show KPI panel
      map.on('click', 'hex-fill', (e) => {
        const cell = e.features?.[0]?.properties?.cell as string | undefined;
        if (!cell) return;
        const res = hexResRef.current;
        const inCell = stationsRef.current.filter(
          (s) => h3.latLngToCell(s.location.lat, s.location.lng, res) === cell,
        );
        if (!inCell.length) return;

        const healthy  = inCell.filter((s) => s.status === 'healthy').length;
        const warning  = inCell.filter((s) => s.status === 'warning').length;
        const critical = inCell.filter((s) => s.status === 'critical' || s.status === 'down').length;
        const avgSuccessRate = inCell.reduce((sum, s) => sum + s.metrics.successRate, 0) / inCell.length;
        const avgBatteryReadiness = inCell.reduce((sum, s) => sum + (s.batteries.total > 0 ? (s.batteries.ready / s.batteries.total) * 100 : 0), 0) / inCell.length;

        const failCounts: Partial<Record<string, number>> = {};
        inCell.forEach((s) => Object.entries(s.failures).forEach(([k, v]) => { if (v) failCounts[k] = (failCounts[k] || 0) + v; }));
        const topFail = Object.entries(failCounts).sort(([, a], [, b]) => (b || 0) - (a || 0))[0];

        setHexPanel({
          cell: cell.substring(0, 12) + '…',
          stationCount: inCell.length,
          healthy, warning, critical,
          avgSuccessRate,
          avgBatteryReadiness,
          topFailure: topFail ? (FAILURE_LABELS[topFail[0] as FailureCategory] ?? topFail[0]) : null,
          stations: inCell.slice(0, 6),
        });
      });

      // Station point click → navigate to detail
      map.on('click', 'station-points', (e) => {
        const id = e.features?.[0]?.properties?.id;
        if (id) navigate(`/stations/${id}`);
      });

      map.on('mouseenter', 'city-circles',   () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'city-circles',   () => { map.getCanvas().style.cursor = ''; popup.remove(); });
      map.on('mouseenter', 'hex-fill',       () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'hex-fill',       () => { map.getCanvas().style.cursor = ''; });
      map.on('mouseenter', 'station-points', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'station-points', () => { map.getCanvas().style.cursor = ''; popup.remove(); });

      map.on('mousemove', 'city-circles', (e) => {
        const f = e.features?.[0];
        if (!f || f.geometry.type !== 'Point') return;
        const p = f.properties as Record<string, unknown>;
        const color = cityBubbleColor(p.successRate as number);
        popup.setLngLat(f.geometry.coordinates as [number, number])
          .setHTML(`
            <div style="font-family:Inter,sans-serif;min-width:150px">
              <div style="font-size:12px;font-weight:600;color:#202124;margin-bottom:2px">${p.city}</div>
              <div style="font-size:10px;color:#5f6368;margin-bottom:6px">${p.state} · ${p.stationCount} sites</div>
              <div style="font-size:10.5px;font-weight:700;color:${color};margin-bottom:4px">${(p.successRate as number).toFixed(1)}% success</div>
              <div style="font-size:9.5px;color:#9aa0a6">${(p.totalTransactions as number).toLocaleString()} txns · ${p.criticalCount}C ${p.warningCount}W ${p.healthyCount}H</div>
              ${p.topFailure ? `<div style="font-size:9px;color:#d93025;margin-top:4px">Top issue: ${p.topFailure}</div>` : ''}
              <div style="font-size:9px;color:#9aa0a6;margin-top:6px">Click to zoom in →</div>
            </div>
          `).addTo(map);
      });

      map.on('mousemove', 'station-points', (e) => {
        const f = e.features?.[0];
        if (!f || f.geometry.type !== 'Point') return;
        const p = f.properties as Record<string, unknown>;
        popup.setLngLat(f.geometry.coordinates as [number, number])
          .setHTML(`
            <div style="font-family:Inter,sans-serif;min-width:130px">
              <div style="font-size:11.5px;font-weight:700;color:#202124">${p.id}</div>
              <div style="font-size:10px;color:#5f6368;margin-bottom:5px">${p.name}</div>
              <div style="display:flex;align-items:center;gap:5px;margin-bottom:3px">
                <span style="width:7px;height:7px;border-radius:50%;background:${p.color};display:inline-block"></span>
                <span style="font-size:10px;font-weight:700;color:${p.color}">${STATUS_LABEL[p.status as StationStatus]}</span>
                <span style="font-size:10px;font-weight:700;color:${p.color};margin-left:auto">${(p.successRate as number).toFixed(0)}%</span>
              </div>
              <div style="font-size:9px;color:#9aa0a6">${(p.txns as number).toLocaleString()} txns · click for detail →</div>
            </div>
          `).addTo(map);
      });
    });

    return () => {
      map.remove();
      mapRef.current  = null;
      popupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── switch basemap when darkMode changes ───────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const zoom   = map.getZoom();
    const center = map.getCenter();
    popupRef.current?.remove();
    map.setStyle(darkMode ? DARK_STYLE : LIGHT_STYLE);
    map.once('style.load', () => {
      setupMapContent(map, darkMode);
      map.jumpTo({ center, zoom });
      applyMode(zoom);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [darkMode, ready]);

  // ── keep live data in sync ─────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource('cities') as maplibregl.GeoJSONSource | undefined)?.setData(cityFeatureCollection(cityStats));
    if (mode === 'region') refreshRegionLayers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityStats, stations, ready]);

  function flyHome() {
    mapRef.current?.flyTo({ center: INDIA_CENTER, zoom: INDIA_ZOOM, duration: 1100 });
    onCitySelectRef.current?.(null);
    setHexPanel(null);
  }

  return (
    <div className="relative w-full h-full" style={{ background: darkMode ? '#1a1f2e' : '#e8edf2' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ color: darkMode ? 'rgba(255,255,255,0.5)' : 'rgba(32,33,36,0.45)', fontFamily: 'Inter', fontSize: 12 }}>
          Loading map…
        </div>
      )}

      {/* Header / mode banner */}
      <div
        className="absolute top-3 left-3 flex items-center gap-2 rounded"
        style={{ background: ovBg, border: `1px solid ${ovBorder}`, padding: mode === 'region' ? '6px 12px 6px 6px' : '8px 12px', backdropFilter: 'blur(6px)' }}
      >
        {mode === 'region' && (
          <button
            onClick={flyHome}
            className="flex items-center justify-center rounded transition-colors"
            style={{ width: 26, height: 26, background: 'rgba(128,128,128,0.12)', border: 'none', cursor: 'pointer', flexShrink: 0 }}
            title="Back to network map"
          >
            <ArrowLeft className="w-3.5 h-3.5" style={{ color: ovText }} />
          </button>
        )}
        <div>
          {mode === 'network' ? (
            <span style={{ fontSize: 11.5, color: ovSub, fontFamily: 'Inter' }}>
              Scroll or pinch to zoom in for station-level detail
            </span>
          ) : (
            <>
              <div style={{ fontSize: 13, fontWeight: 600, color: ovText, fontFamily: 'Inter', lineHeight: 1.2 }}>
                {nearLabel ? `Near ${nearLabel.city}` : 'Regional view'}
              </div>
              <div style={{ fontSize: 10.5, color: ovSub, fontFamily: 'Inter', lineHeight: 1.2 }}>
                {nearLabel?.state ?? ''} · H3 res {hexRes} · {visibleCount} stations in view
              </div>
            </>
          )}
        </div>
      </div>

      {/* Legend */}
      <div
        className="absolute bottom-3 left-3 flex flex-col gap-1 rounded"
        style={{ background: ovBg, border: `1px solid ${ovBorder}`, padding: '8px 10px', backdropFilter: 'blur(6px)' }}
      >
        {[
          { color: '#34a853', label: mode === 'network' ? 'Healthy  ≥70%'  : 'Healthy station' },
          { color: '#f9ab00', label: mode === 'network' ? 'Warning  40–70%' : 'Warning station' },
          { color: '#ea4335', label: mode === 'network' ? 'Critical  <40%'  : 'Critical / down' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-2">
            <div className="rounded-full" style={{ width: 8, height: 8, background: color, flexShrink: 0 }} />
            <span style={{ fontSize: 10, color: ovSub, fontFamily: 'Inter' }}>{label}</span>
          </div>
        ))}
        <div style={{ borderTop: `1px solid ${ovBorder}`, marginTop: 4, paddingTop: 4 }}>
          <span style={{ fontSize: 9, color: ovSub, opacity: 0.7, fontFamily: 'Inter' }}>
            {mode === 'network' ? 'Dot size ∝ transaction volume' : 'Hex tint = worst status inside cell'}
          </span>
        </div>
      </div>

      {/* Hex KPI panel */}
      {hexPanel && (
        <div
          className="absolute top-14 right-3 bottom-14 flex flex-col rounded overflow-hidden"
          style={{
            width: 252,
            background: ovBg,
            border: `1px solid ${ovBorder}`,
            backdropFilter: 'blur(8px)',
          }}
        >
          {/* Panel header */}
          <div
            className="flex items-center justify-between flex-shrink-0"
            style={{ padding: '10px 12px', borderBottom: `1px solid ${ovBorder}` }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: ovText, fontFamily: 'Inter' }}>
                Hex Region · {hexPanel.stationCount} {hexPanel.stationCount === 1 ? 'station' : 'stations'}
              </div>
              <div style={{ fontSize: 9.5, color: ovSub, fontFamily: 'Inter', marginTop: 1 }}>{hexPanel.cell}</div>
            </div>
            <button
              onClick={() => setHexPanel(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: ovSub, padding: 4, display: 'flex' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Panel body */}
          <div className="flex-1 overflow-y-auto" style={{ padding: '10px 12px' }}>
            {/* Status chips */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {hexPanel.healthy > 0 && (
                <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 10, background: 'rgba(52,168,83,0.15)', color: '#34a853' }}>
                  {hexPanel.healthy} Healthy
                </span>
              )}
              {hexPanel.warning > 0 && (
                <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 10, background: 'rgba(249,171,0,0.15)', color: '#f9ab00' }}>
                  {hexPanel.warning} Warning
                </span>
              )}
              {hexPanel.critical > 0 && (
                <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 10, background: 'rgba(234,67,53,0.15)', color: '#ea4335' }}>
                  {hexPanel.critical} Critical
                </span>
              )}
            </div>

            {/* Avg success rate */}
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: ovSub, fontFamily: 'Inter', marginBottom: 2 }}>Avg. Success Rate</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'Inter', color: hexPanel.avgSuccessRate >= 70 ? '#34a853' : hexPanel.avgSuccessRate >= 40 ? '#f9ab00' : '#ea4335' }}>
                {hexPanel.avgSuccessRate.toFixed(1)}%
              </div>
            </div>

            {/* Battery readiness */}
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: ovSub, fontFamily: 'Inter', marginBottom: 2 }}>Battery Readiness</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'Inter', color: ovText }}>
                {isNaN(hexPanel.avgBatteryReadiness) ? '—' : `${hexPanel.avgBatteryReadiness.toFixed(0)}%`}
              </div>
            </div>

            {/* Top failure */}
            {hexPanel.topFailure && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, color: ovSub, fontFamily: 'Inter', marginBottom: 2 }}>Top Failure</div>
                <div style={{ fontSize: 11, color: '#ea4335', fontFamily: 'Inter', fontWeight: 500 }}>{hexPanel.topFailure}</div>
              </div>
            )}

            {/* Station list */}
            <div style={{ borderTop: `1px solid ${ovBorder}`, paddingTop: 8, marginTop: 4 }}>
              <div style={{ fontSize: 9.5, color: ovSub, fontFamily: 'Inter', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 7 }}>
                Stations
              </div>
              {hexPanel.stations.map((s) => (
                <button
                  key={s.id}
                  onClick={() => navigate(`/stations/${s.id}`)}
                  className="w-full flex items-center justify-between"
                  style={{ marginBottom: 6, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  <div className="flex items-center gap-1.5">
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: STATUS_COLOR[s.status], flexShrink: 0 }} />
                    <span style={{ fontSize: 10.5, color: ovSub, fontFamily: 'Inter' }}>{s.id}</span>
                  </div>
                  <span style={{
                    fontSize: 10.5, fontWeight: 600, fontFamily: 'Inter',
                    color: s.metrics.successRate >= 70 ? '#34a853' : s.metrics.successRate >= 40 ? '#f9ab00' : '#ea4335',
                  }}>
                    {s.metrics.successRate.toFixed(0)}%
                  </span>
                </button>
              ))}
              {hexPanel.stationCount > 6 && (
                <div style={{ fontSize: 9.5, color: ovSub, fontFamily: 'Inter', marginTop: 4 }}>
                  +{hexPanel.stationCount - 6} more
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
