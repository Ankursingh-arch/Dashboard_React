# SunMobility Station Intelligence Dashboard

Real-time operations dashboard for monitoring EV battery swap stations across India.

## Stack

- **Frontend**: React 19 + React Router v7 + Vite
- **Styling**: Tailwind CSS v4 + CSS custom properties (light/dark theme)
- **Map**: MapLibre GL v5 + H3 hexagonal grid
- **Charts**: Recharts
- **UI**: shadcn/ui components

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:5173 — runs with mock data out of the box, no data files needed.

## Pages

| Route | Description |
|---|---|
| `/` | Network overview — interactive map, city-level KPIs, hex region drill-down |
| `/stations` | Paginated station table with search and status filter |
| `/stations/:id` | Individual station detail |
| `/battery` | Battery readiness across the fleet |
| `/analytics` | Failure analysis, status distribution, city success rates |

## Features

- **Dark / Light mode** toggle (persisted to localStorage)
- **Map drill-down**: click a city bubble to zoom in; H3 hex view at street level with per-cell KPI panel
- **Regional KPIs**: KPI strip switches between network-wide and city-level stats on city click
- **Hex panel**: click any hexagon for station count, success rate, battery readiness, top failure

## Project Structure

```
src/
├── app/
│   ├── types/station.ts            # Core data types
│   ├── lib/
│   │   ├── mock-data.ts            # Mock data generator (dev/fallback)
│   │   ├── station-context.tsx     # Global state provider
│   │   └── theme-context.tsx       # Dark/light theme
│   ├── pages/                      # One file per route
│   ├── components/
│   │   ├── operations-map.tsx      # MapLibre GL + H3 hexagonal map
│   │   └── dashboard-layout.tsx    # Shell with sidebar + header
│   └── App.tsx
├── styles/
│   └── theme.css                   # CSS custom property tokens
scripts/
├── preprocess_swaps.py             # May_swap_report.csv → public/data/stations.json
└── preprocess_batteries.py         # battery_summary CSV → public/data/battery_health.json
research/
└── notebooks/                      # ML research: demand forecasting + battery health
```

## Data Files (not in repo — too large)

| File | Size | Description |
|---|---|---|
| `May_swap_report.csv` | 3.4 GB | 5.9M swap transactions for May 2026 |
| `battery_summary_20260527/` | ~10 MB | 233-col battery telemetry per charge cycle |
| `Station Summary.xlsx` | 14 KB | Station coordinates and metadata |

Run `python scripts/preprocess_swaps.py` to generate `public/data/stations.json` from the CSV.

## Contributing

1. Clone the repo and run `npm install`
2. `npm run dev` — mock data loads automatically
3. Run `npm run build` to verify no TypeScript errors before pushing
