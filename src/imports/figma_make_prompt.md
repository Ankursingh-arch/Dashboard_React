# Figma Make Prompt — SunMobility Station Intelligence Dashboard

Copy everything below this line into Figma Make.

---

## Project Overview

Design a **real-time operations intelligence dashboard** for **SunMobility**, a company that operates 850+ battery swap stations across India. Drivers of electric vehicles arrive at these stations, tap a keyfob, and swap their depleted battery for a fully charged one. The dashboard monitors all stations in real-time, detects anomalies, and alerts operations teams when stations are underperforming or running out of batteries.

This is an **internal B2B operations tool** — not a consumer app. The users are operations managers, regional supervisors, and field technicians who monitor station health all day. Design accordingly: dense information, professional tone, no playful elements.

---

## Design Direction

**Visual style**: Google Cloud Console / Google Analytics / Grafana — clean, professional, information-dense. Think "enterprise SaaS monitoring tool," not "startup landing page."

**Key principles**:
- **Light theme** with a white/off-white surface. Clean, breathable layout.
- **Information density over whitespace** — ops teams want to see as much data as possible without scrolling. Use compact cards, dense tables, and small multiples.
- **Muted, purposeful color** — color is reserved for semantic meaning (red = critical, amber = warning, green = healthy). Do NOT use bright gradients, neon glows, or decorative color.
- **No emojis, no playful icons** — use simple geometric indicators (dots, bars, filled/outlined icons). Status communicated through color and shape, not illustration.
- **Typography**: Use a clean sans-serif (Inter, Roboto, or Google Sans). Hierarchy through weight and size, not color variety. Body text in dark grey (#202124), secondary text in medium grey (#5f6368), muted/tertiary in light grey (#9aa0a6).
- **Elevation**: Subtle box-shadows for cards. No glowing borders, no neon outlines.
- **Data visualization**: Clean charts with muted fills, thin axis lines, no 3D effects. Use Google Charts / Material Design chart style.

**References for visual style**:
- Google Cloud Console dashboard
- Google Analytics 4 home screen
- Grafana dashboards (light theme)
- Datadog infrastructure monitoring
- Linear.app (for clean card design)
- Vercel dashboard (for deployment status patterns)

---

## Data Context (Real Numbers)

These are actual production metrics the dashboard displays:

| Metric | Typical Value | What It Means |
|---|---|---|
| Total Sites | 846 | Physical locations with swap stations |
| Total Stations | 1,552 | Individual swap machines (multiple per site) |
| Total Transactions | 192,212 | Swap attempts in the loaded data window |
| Overall Success Rate | 60.7% | Percentage of swap attempts that succeeded |
| Duplicate Taps Filtered | 63,185 | Frustrated drivers re-tapping keyfob within 5 min |
| Active Alerts (Critical) | 29 | Stations with 0% success or severe anomalies |
| Active Alerts (Warning) | 928 | Stations with unusual behavior patterns |
| Top Failure Reason | "No Battery Available" | 24,414 occurrences — station ran out of charged batteries |

**Failure categories** (with approximate counts):
- No Battery Available: 24,414 (most critical — means drivers are being turned away)
- API / System Error: 18,855
- Dock Mechanical Issue: 13,835
- VIN Blacklisted: 12,635
- Dock Full: 3,477

**Station status distribution**:
- Healthy (success rate ≥70%): ~55% of stations
- Warning (40-70% success rate): ~25% of stations
- Critical (below 40% or station down): ~20% of stations

---

## Pages to Design

### Page 1: Network Overview (Main Dashboard)

This is the primary view operators use all day. It combines a geographic map with a data panel.

**Layout**: Full viewport, no scrolling. Three-column layout:

```
┌──────────────────────────────────────────────────────────────────────┐
│  Header Bar (48px height)                                           │
├──────────────┬────────────────────────────────┬──────────────────────┤
│              │                                │                      │
│  Navigation  │         Map Area               │    Alert Feed        │
│  + Filters   │     (interactive map with      │    (scrollable       │
│  (240px)     │      station markers)          │     alert cards)     │
│              │                                │    (320px)           │
│              │                                │                      │
│              ├────────────────────────────────┤                      │
│              │  KPI Summary Strip             │                      │
│              │  (4-5 metric cards in a row)   │                      │
│              │  (fixed at bottom of map area) │                      │
├──────────────┴────────────────────────────────┴──────────────────────┤
│  Optional: Collapsible detail panel (shows when a station is        │
│  selected from the map or alert list)                               │
└──────────────────────────────────────────────────────────────────────┘
```

#### Header Bar
- **Left**: Product name "SunMobility Station Intelligence" with a simple battery/station icon (monochrome, not colorful)
- **Center**: Data timestamp / status indicator — small green dot + "Live" or "Batch data — last updated 2h ago"
- **Right**: User avatar circle, settings gear icon. Compact — not attention-grabbing.
- **Style**: White background, thin bottom border (#dadce0), 48px height. Very similar to Google Cloud Console's top bar.

#### Left Panel — Navigation + Filters (240px wide)
- **Navigation section** (top):
  - "Network Overview" (currently active, highlighted)
  - "Station Detail"
  - "Battery Readiness"
  - "Demand Analysis"
  - Each item: icon + label, like Google Cloud's left nav
- **Filter section** (below nav):
  - Region dropdown (All India / Bangalore / Chennai / Hyderabad / Mumbai / Delhi-NCR / etc.)
  - Time window toggle: 1H | 4H | 24H (pill-style segmented control)
  - Station status filter: All | Healthy | Warning | Critical (checkboxes or chips)
- **Style**: White or very light grey (#f8f9fa) background, subtle right border, compact spacing

#### Map Area
- **Map**: Dark basemap (like CARTO Dark Matter or Mapbox Dark) — works best for colored data markers
- **Station markers**: Circles on the map, one per site location
  - **Color**: Green (#34a853) = healthy, Amber (#f9ab00) = warning, Red (#ea4335) = critical
  - **Size**: Proportional to swap volume (busier stations = larger dots)
  - **On hover**: Tooltip showing site name, station count, success rate, top failure
  - **On click**: Opens the station detail panel at the bottom
- **Marker clusters**: At zoom-out levels, nearby stations cluster into a single circle with count

#### KPI Summary Strip (below map, above bottom edge)
A horizontal row of 5 compact metric cards. Each card has:
- A label (small, grey, uppercase)
- A large number (the metric value)
- A secondary line (context or comparison)

Cards to show:
1. **Total Sites**: "846" with sub "1,552 stations"
2. **Success Rate**: "60.7%" — colored green/amber/red based on value
3. **Transactions**: "192,212" with sub "last 7 days"
4. **Active Alerts**: "957" with sub "29 critical, 928 warning" — the number in red if critical > 0
5. **Top Issue**: "No Battery" with sub "24,414 occurrences" — in red

**Style**: White cards with subtle shadow, compact padding (12px), aligned in a tight row. Numbers should be large (20-24px, semibold). Labels should be small (11px, medium grey).

#### Alert Feed (Right panel, 320px)
A scrollable list of active alerts, sorted by severity (critical first, then warning).

**Panel header**:
- Icon (bell/notification, outlined) + "Active Alerts" + count badge (red pill, "957")
- Filter tabs below: All | Critical | Warning (underline-style tab indicator, like Google's)

**Each alert card**:
- Severity indicator: small colored dot (8px circle) — red for critical, amber for warning
- Severity label text: "CRITICAL" or "WARNING" (10px, uppercase, colored to match)
- Station ID: "WMQISXM1V1-00733" (13px, semibold, dark)
- Alert message: "Station DOWN: 0% success over last 10 transactions" (12px, grey)
- Footer row: timestamp left ("05:39 AM"), alert type tag right ("Station Down" in a light blue pill)

**Style**: Cards with 1px border (#dadce0), 8px border-radius, 12px padding. Very light hover effect (slightly darker background). Scrollable with thin scrollbar.

---

### Page 2: Station Detail View

Shows when a user clicks on a station from the map or alert list. This can be a full page or a slide-up panel.

**Layout**:
```
┌──────────────────────────────────────────────────────────────────────┐
│  Header: Station name + ID + status badge + Back button             │
├──────────────────────────────────────────────────────────────────────┤
│  KPI Row: 6 compact metric cards                                    │
│  [Success Rate] [Total Swaps] [Failed Swaps] [Avg Duration]        │
│  [No-BP Failures] [Anomaly Score]                                   │
├───────────────────────────────┬──────────────────────────────────────┤
│                               │                                      │
│  Swap Timeline Chart          │  Failure Breakdown                   │
│  (line chart: swaps per hour, │  (horizontal stacked bar or donut   │
│   success vs. failed,         │   showing % by failure category)     │
│   last 7 days)                │                                      │
│                               │                                      │
├───────────────────────────────┼──────────────────────────────────────┤
│                               │                                      │
│  Success Rate Trend           │  Alert History                       │
│  (line chart with hourly      │  (table: recent alerts for this     │
│   success rate, baseline      │   station, with severity, message,   │
│   shown as dashed line)       │   and timestamp)                     │
│                               │                                      │
└───────────────────────────────┴──────────────────────────────────────┘
```

**Station header**:
- Back arrow (←) to return to network overview
- Station name: "SunMobility Swap Station" (or the actual name if available)
- Station ID: "WMQISXM1V1-00733" (smaller, grey)
- Status badge: "Critical" (red pill) or "Healthy" (green pill) or "Warning" (amber pill)
- Location: "Bangalore, Karnataka" (small text)

**KPI cards**: Same style as network overview but with station-specific metrics:
- Success Rate: percentage with color coding
- Total Swaps: count for the selected time window
- Failed Swaps: count, red-tinted
- Avg Swap Duration: in seconds
- No-Battery Failures: count of "no dispensable BP" failures (this is the most critical metric)
- Anomaly Score: from the Isolation Forest model (lower = more anomalous)

**Charts**:
- **Swap Timeline**: Line chart showing swaps per hour. Two lines: total attempts (blue) and successful swaps (green). The gap between them is the failure volume. X-axis: hours. Y-axis: swap count.
- **Failure Breakdown**: Horizontal stacked bar or donut chart showing the proportion of each failure category. Use the category colors:
  - No Battery: #d93025 (red)
  - API Error: #e37400 (orange)
  - Dock Mechanical: #f9ab00 (amber)
  - VIN Blacklisted: #78909c (blue-grey)
  - Dock Full: #7b1fa2 (purple)
  - Other: #9e9e9e (grey)
- **Success Rate Trend**: Line chart showing hourly success rate (0-100%). Include a dashed horizontal line for the station's historical baseline. Shade the area below baseline in light red when the rate drops below it.
- **Alert History**: Simple table with columns: Severity (dot), Type, Message, Time. Show the last 10 alerts for this station.

---

### Page 3: Battery Readiness View

Shows the battery inventory status across stations.

**Layout**:
```
┌──────────────────────────────────────────────────────────────────────┐
│  Header: "Battery Readiness" + Region filter + Time filter          │
├──────────────────────────────────────────────────────────────────────┤
│  KPI Row: [Ready] [Early Eligible] [Charging] [Faulty] [Not Ready] │
├───────────────────────────────┬──────────────────────────────────────┤
│                               │                                      │
│  Station Readiness Table      │  Readiness Distribution              │
│  (sortable table showing      │  (stacked bar chart per station,    │
│   each station's battery      │   showing Ready/Charging/Faulty     │
│   inventory breakdown)        │   proportions)                       │
│                               │                                      │
└───────────────────────────────┴──────────────────────────────────────┘
```

**Battery readiness categories** (each battery is classified as one):
- **Ready**: Fully charged, temp OK, voltage OK — can be dispensed immediately (green)
- **Early Eligible**: 95%+ SOC, temp OK — can be dispensed in high-demand situations (light green/teal)
- **Charging**: Currently charging, not yet ready (blue)
- **Faulty**: Has active hardware faults, needs maintenance (red)
- **Not Ready**: In vehicle or other non-dispensable state (grey)

**Station table columns**: Station ID, Total Batteries, Ready, Early Eligible, Charging, Faulty, Readiness Score (Ready / Total as percentage), Risk Level (red if readiness < 30%)

---

## Component Library

Design these as reusable components:

### 1. Metric Card
- Label (11px, uppercase, #9aa0a6)
- Value (22px, semibold, #202124)
- Sub-text (11px, #5f6368)
- Optional: trend indicator (small up/down arrow with percentage change)
- Background: white, 8px border-radius, subtle shadow or 1px border

### 2. Alert Card
- Severity dot (8px circle, red or amber)
- Severity label (10px, uppercase, bold, colored)
- Station ID (13px, semibold)
- Message (12px, grey, 2 lines max)
- Footer: timestamp + type tag pill
- Border: 1px #dadce0, 8px radius
- Hover: slightly darker background

### 3. Status Badge / Pill
- Three variants: Critical (red bg, red text), Warning (amber bg, amber text), Healthy (green bg, green text)
- Compact: 24px height, 100px radius (fully rounded), 10px font
- Used in headers and table cells

### 4. Filter Chip
- Unselected: 1px border, white bg, grey text
- Selected: filled primary color (#1a73e8), white text
- 28px height, fully rounded

### 5. Data Table Row
- Alternating row colors (white / #f8f9fa)
- Compact row height (36-40px)
- Column headers: 11px, uppercase, #5f6368, with sort indicator
- Cell text: 13px, #202124

### 6. Chart Container
- White card with title (14px, semibold), optional subtitle (12px, grey)
- Chart area with light grey gridlines (#f1f3f4)
- Legend below or to the right of chart
- 12px padding, 8px radius, subtle shadow

---

## Color System

| Token | Hex | Usage |
|---|---|---|
| Primary | #1a73e8 | Active nav items, selected filters, links |
| On Surface | #202124 | Primary text, headings |
| On Surface Variant | #5f6368 | Secondary text, labels |
| On Surface Muted | #9aa0a6 | Tertiary text, timestamps, placeholders |
| Surface | #ffffff | Card backgrounds, header |
| Surface Dim | #f8f9fa | Page background, alternating rows |
| Surface Container | #f1f3f4 | Sidebars, filter panels |
| Outline | #dadce0 | Borders, dividers |
| Error / Critical | #d93025 | Critical alerts, failed metrics |
| Error Surface | #fce8e6 | Critical badge background |
| Warning | #e37400 | Warning alerts |
| Warning Surface | #fef7e0 | Warning badge background |
| Success | #188038 | Healthy status, good metrics |
| Success Surface | #e6f4ea | Healthy badge background |

---

## Typography

| Style | Size | Weight | Color | Usage |
|---|---|---|---|---|
| Page Title | 20px | 600 | #202124 | Page headers |
| Section Title | 14px | 600 | #202124 | Card titles, section headers |
| Body | 13px | 400 | #202124 | Table cells, descriptions |
| Body Secondary | 12px | 400 | #5f6368 | Alert messages, subtitles |
| Caption | 11px | 500 | #9aa0a6 | KPI labels, timestamps |
| Label | 10px | 600 | varies | Severity labels, badge text |
| Metric Value | 22px | 600 | varies | KPI numbers |

---

## Viewport

Design at **1440 × 900px** (standard laptop). The layout should feel dense but not cramped — every pixel should serve a purpose. No large empty areas.

---

## What NOT to Include

- No emojis anywhere (🔴 ⚠️ ✅ etc.)
- No decorative illustrations or mascots
- No rounded "bubbly" card styles — use straight, slightly rounded corners (8px max)
- No dark theme — this is a light-theme dashboard
- No animated gradients or glowing effects
- No sidebar hamburger menu — the left nav is always visible
- No marketing language or placeholder lorem ipsum — use the real metric labels and numbers provided above
