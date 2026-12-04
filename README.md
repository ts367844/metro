# MetroVoice Pune

**MetroVoice Pune** is an offline-fir st, hands-free voice commuter assistant built for Pune Metro (Maha-Metro and PMRDA Line 3) in English, Marathi, and Hindi.  
It combines instant voice-driven route planning, fare comparison, live crowd/traffic updates, last-mile auto/PMPML estimates, and station food booking across a responsive Day/Night web app and Express the API.  
Designed for crowded commutes and zero-signal underground tunnels, it ensures every commuter can navigate Pune Metro effortlessly with voice or touch.

---

## Key Features

- **Voice & Route Planner (`/`)**: Web Speech API + on-device intent parser & phonetic `StationMatcher` (EN/MR/HI), TTS readout with speed/mute controls, related-station auto-fill, Dijkstra routing (`fastest`, `fewest_stops`, `fewest_interchanges`), fare comparison matrix (Regular, Smart Card, Weekend, Student), and glanceable Trip Mode.
- **Network Map & Custom Stations (`/map`)**: Interactive Schematic Network Map + Leaflet Geo Map (OSM), Station Explorer (gates, amenities, feeders), and manual custom station & voice alias creation.
- **Last-Mile & Hub Intelligence (`/last-mile`)**: Door-to-door PMPML feeder & auto-rickshaw fare estimator, peak-hour coach position tips (e.g., District Court interchange), and hub parking/EV charging indicators.
- **Live Status & Crowd (`/live`)**: Live timetable & next-train countdown, crowd-sourced station crowd reporting, service alerts, crowd estimates (`measured | reported | estimated`), and approach road traffic.
- **Zomato Station Pickup (`/food`)**: 13-item Veg/Non-Veg menu with dietary toggle, auto-filled customer details from Login, restricted to District Court interchange and line start/end terminals.
- **Auth & Theme (`/login`, Navbar)**: Login-first flow (Email/Password, Magic Link, Google OAuth, Guest Mode), Log Out redirect, and **☀️ Day / 🌙 Night** UI mode.
- **Admin Operations Console (`/admin`)**: Role-based management for multilingual alerts (with TTS preview), line statuses, fare slabs, push notifications, and audit logs.

---

## Monorepo Structure

```text
metro/
├── apps/
│   ├── api/                 # Node.js + Express + TypeScript + Zod + Pino + OpenAPI
│   ├── web/                 # Next.js 14+ App Router (Commuter PWA + Admin Console)
│   └── android/             # Kotlin + Jetpack Compose + Room + Media3 (optional native client)
├── packages/
│   └── shared/              # Shared TS types, RouteEngine, FareEngine, IntentParser, StationMatcher
├── supabase/
│   ├── migrations/          # PostgreSQL + PostGIS schema & RLS policies
│   └── seed.sql             # Verified Maha-Metro & PMRDA seed data
├── docs/                    # Architecture, setup guide, manual test script
├── docker-compose.yml       # API container setup
└── .github/workflows/ci.yml # CI pipeline
```

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Build & test shared core + API
npm run build --workspace=@metrovoice/shared
npm run test --workspace=@metrovoice/shared
npm run build --workspace=@metrovoice/api
npm run test --workspace=@metrovoice/api

# 3. Build web app
npm run build --workspace=@metrovoice/web

# 4. Start Express API (port 4000) and Next.js Web (port 3000)
npm run start --workspace=@metrovoice/api
npm run start --workspace=@metrovoice/web
```

- **Web App**: `http://localhost:3000`
- **Express API & Swagger Docs**: `http://localhost:4000/api/v1/docs`

*(On Windows PowerShell, use `npm.cmd` if `npm.ps1` script execution is restricted.)*

---

## Free Hosting (Supabase + Render + Vercel)

1. **Supabase**: Run [202612030001_initial_schema.sql](supabase/migrations/202612030001_initial_schema.sql), [202612030002_rls_policies.sql](supabase/migrations/202612030002_rls_policies.sql), and [seed.sql](supabase/seed.sql) in Supabase SQL Editor.
2. **Render**: Deploy `apps/api` using [apps/api/Dockerfile](apps/api/Dockerfile) (Docker Context: `.`) with `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CORS_ORIGIN`.
3. **Vercel**: Deploy `apps/web` with Root Directory `apps/web` and `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

---

## Documentation

- [Architecture & Data Verification](docs/architecture.md)
- [Detailed Setup Guide](docs/setup.md)
- [Manual Field Test Script](docs/manual-test-script.md)
