import { createBrowserRouter } from 'react-router';
import { DashboardLayout } from './components/dashboard-layout';
import { Overview } from './pages/overview';
import { Stations } from './pages/stations';
import { StationDetail } from './pages/station-detail';
import { BatteryReadiness } from './pages/battery-readiness';
import { Analytics } from './pages/analytics';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: DashboardLayout,
    children: [
      { index: true, Component: Overview },
      { path: 'stations', Component: Stations },
      { path: 'stations/:id', Component: StationDetail },
      { path: 'battery', Component: BatteryReadiness },
      { path: 'analytics', Component: Analytics },
    ],
  },
]);
