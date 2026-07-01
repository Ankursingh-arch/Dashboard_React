import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router';
import { LayoutDashboard, Server, Battery, BarChart3, Settings, User, RefreshCw, ChevronLeft, ChevronRight, Sun, Moon } from 'lucide-react';
import { useStations } from '../lib/station-context';
import { useTheme } from '../lib/theme-context';
import { cn } from './ui/utils';

const NAV_ITEMS = [
  { path: '/',         label: 'Network Overview',   icon: LayoutDashboard },
  { path: '/stations', label: 'Station Detail',      icon: Server },
  { path: '/battery',  label: 'Battery Readiness',   icon: Battery },
  { path: '/analytics',label: 'Demand Analysis',     icon: BarChart3 },
];

const SIDEBAR_STORAGE_KEY = 'sm_sidebar_collapsed';
const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 56;

export function DashboardLayout() {
  const location = useLocation();
  const { isLoading, refreshData } = useStations();
  const { darkMode, toggleDark } = useTheme();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1'; } catch { return false; }
  });

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try { window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      {/* Header */}
      <header
        className="flex-shrink-0 flex items-center justify-between px-4 bg-card border-b border-border"
        style={{ height: 48, zIndex: 10 }}
      >
        {/* Left: brand */}
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center rounded"
            style={{ width: 28, height: 28, background: 'var(--primary)' }}
          >
            <Battery className="w-4 h-4 text-white" />
          </div>
          <span className="text-foreground" style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.01em' }}>
            SunMobility
          </span>
          <span className="text-muted-foreground border-l border-border" style={{ fontSize: 13, paddingLeft: 10, marginLeft: 2 }}>
            Station Intelligence
          </span>
        </div>

        {/* Center: live indicator */}
        <div className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: '#188038', boxShadow: '0 0 0 2px #e6f4ea' }}
          />
          <span className="text-muted-foreground" style={{ fontSize: 12 }}>Live</span>
          <span className="text-muted-foreground" style={{ fontSize: 12, marginLeft: 4, opacity: 0.7 }}>
            · Updated just now
          </span>
        </div>

        {/* Right: controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={refreshData}
            disabled={isLoading}
            className="flex items-center justify-center rounded hover:bg-secondary transition-colors text-muted-foreground"
            style={{ width: 32, height: 32 }}
            title="Refresh"
          >
            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
          </button>
          <button
            onClick={toggleDark}
            className="flex items-center justify-center rounded hover:bg-secondary transition-colors text-muted-foreground"
            style={{ width: 32, height: 32 }}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            className="flex items-center justify-center rounded hover:bg-secondary transition-colors text-muted-foreground"
            style={{ width: 32, height: 32 }}
          >
            <Settings className="w-4 h-4" />
          </button>
          <div
            className="flex items-center justify-center rounded-full ml-1"
            style={{ width: 28, height: 28, background: 'var(--primary)', cursor: 'pointer' }}
          >
            <User className="w-3.5 h-3.5 text-white" />
          </div>
        </div>
      </header>

      {/* Body: sidebar + content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar */}
        <aside
          className="flex-shrink-0 flex flex-col overflow-y-auto bg-sidebar border-r border-sidebar-border"
          style={{
            width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
            transition: 'width 0.16s ease',
            overflowX: 'hidden',
          }}
        >
          {/* Collapse / expand toggle */}
          <div
            className={cn('flex flex-shrink-0', collapsed ? 'justify-center' : 'justify-end')}
            style={{ padding: '6px 8px 0' }}
          >
            <button
              onClick={toggleCollapsed}
              className="flex items-center justify-center rounded hover:bg-secondary transition-colors text-muted-foreground"
              style={{ width: 24, height: 24, border: 'none', background: 'transparent', cursor: 'pointer' }}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>
          </div>

          <nav className="pt-2 pb-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path);

              return (
                <Link key={item.path} to={item.path} title={collapsed ? item.label : undefined}>
                  <div
                    className={cn(
                      'flex items-center rounded transition-colors',
                      collapsed ? 'justify-center mx-2 px-0' : 'gap-3 mx-2 px-3',
                      active
                        ? 'text-primary bg-accent'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                    )}
                    style={{ height: 36, fontSize: 13, fontWeight: active ? 500 : 400, whiteSpace: 'nowrap' }}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && item.label}
                  </div>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-sidebar-border mx-4 my-1" />

          {/* Filter section */}
          {!collapsed && (
            <div className="px-4 pt-3">
              <p className="text-muted-foreground" style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 10 }}>
                Filters
              </p>

              {/* Region */}
              <div className="mb-3">
                <label className="text-muted-foreground" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>Region</label>
                <select
                  className="w-full rounded border border-border bg-input text-foreground"
                  style={{ height: 32, fontSize: 12, paddingLeft: 8, paddingRight: 8, outline: 'none' }}
                >
                  <option>All India</option>
                  <option>Bangalore</option>
                  <option>Mumbai</option>
                  <option>Delhi-NCR</option>
                  <option>Hyderabad</option>
                  <option>Chennai</option>
                  <option>Kolkata</option>
                </select>
              </div>

              {/* Time window */}
              <div className="mb-3">
                <label className="text-muted-foreground" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>Time Window</label>
                <TimeWindowToggle />
              </div>

              {/* Status filter */}
              <div>
                <label className="text-muted-foreground" style={{ fontSize: 11, display: 'block', marginBottom: 6 }}>Station Status</label>
                <div className="flex flex-col gap-1.5">
                  {[
                    { label: 'Healthy', color: '#188038', bg: 'var(--status-healthy-surface)' },
                    { label: 'Warning', color: '#e37400', bg: 'var(--status-warning-surface)' },
                    { label: 'Critical', color: '#d93025', bg: 'var(--status-critical-surface)' },
                  ].map(({ label, color, bg }) => (
                    <label key={label} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        defaultChecked
                        className="rounded"
                        style={{ accentColor: color, width: 14, height: 14 }}
                      />
                      <span
                        className="px-2 py-0.5 rounded-full"
                        style={{ fontSize: 11, fontWeight: 500, color, background: bg }}
                      >
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-hidden flex flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function TimeWindowToggle() {
  const options = ['1H', '4H', '24H'];
  const [selected, setSelected] = useState('24H');
  return (
    <div
      className="flex rounded overflow-hidden border border-border"
      style={{ display: 'inline-flex', width: '100%' }}
    >
      {options.map((o) => (
        <button
          key={o}
          onClick={() => setSelected(o)}
          className="flex-1 transition-colors"
          style={{
            height: 28,
            fontSize: 12,
            fontWeight: 500,
            background: selected === o ? 'var(--primary)' : 'var(--card)',
            color: selected === o ? '#fff' : 'var(--muted-foreground)',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
