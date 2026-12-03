# MetroVoice Pune — System Architecture & Verification Guide

## 1. Overview
**MetroVoice Pune** is a production-grade, hands-free, offline-first voice commuter assistant for **Pune Metro (Maha-Metro & PMRDA Line 3)**. It is designed for commuters on crowded trains who cannot hold a phone or type, operating seamlessly via earbuds or bone-conduction headsets, while providing a high-contrast touch/typing UI as a full 1:1 fallback.

### Key Architectural Decisions
1. **Realtime Split**:
   - **Supabase Realtime** pushes live database row updates (`service_alerts`, `crowd_levels`, `traffic_updates`) directly to subscribed clients.
   - **Express API (`apps/api`)** handles computation and orchestration: graph routing, LLM-backed NLU fallback, fare calculation, scheduled ingestion jobs (traffic/crowd), and FCM/Web Push triggers. No second WebSocket layer is built.
2. **Offline-First**:
   - Station graph, aliases, timetables, fare slabs/rules, and rule-based intent grammars are cached locally (Room on Android, IndexedDB/Dexie on Web) and versioned via `GET /api/v1/static/version` and `GET /api/v1/static/bundle`.
   - Core queries (routes, fares, timings, station exits/amenities) execute in `< 300 ms` with zero cellular signal (e.g., underground Purple Line stations from Shivajinagar to Swargate).
3. **NLU Order (Never Block on LLM Offline)**:
   - Step 1: On-device rule/grammar intent parser + phonetic `StationMatcher` (`< 1 s`).
   - Step 2: Only when online AND on-device confidence is below threshold, call Express `POST /api/v1/voice/intent` (LLM-backed structured NLU returning strict Zod-validated JSON).
4. **Data-Driven Configuration**:
   - All lines, stations, statuses (`operational`, `under_construction`, `proposed`), fare slabs, timetables, and aliases live in PostgreSQL with `source_url`, `verified_at`, and `verification_status` columns so operators/admins can update them via the Admin Operations Console without an app release.

---

## 2. System Architecture & Voice Pipeline Diagram

```mermaid
flowchart LR
    subgraph Device["Commuter Device (Android / PWA)"]
        EB["Earbud / Bone-Conduction Headset\n(MediaSession / Tap / Optional 'Hey Metro')"]
        MIC["Audio Path\n(NS + AGC + VAD, No Raw Audio Saved)"]
        SE["SpeechEngine\n(System SpeechRecognizer Offline -> Whisper ONNX)"]
        NLU_LOCAL["On-Device IntentParser\n& Phonetic StationMatcher (EN/MR/HI)"]
        CACHE["Local Offline Store\n(Room / IndexedDB Bundle)"]
        RC["ResponseComposer\n(<12 words, EN/MR/HI)"]
        TTS["TtsPlayer + AudioFocusManager\n(Ducking, Bone-Conduction Mono/Mid-EQ)"]
    end

    subgraph Backend["Express API (apps/api)"]
        API_INTENT["POST /api/v1/voice/intent\n(LLM NLU Fallback + Zod)"]
        API_COMP["Compute Engines\n(RouteEngine, FareEngine, Timings)"]
        JOBS["Scheduled Jobs\n(Traffic Poller, Crowd Estimator, FCM Fan-out)"]
    end

    subgraph Data["Supabase (PostgreSQL + PostGIS + Auth + Realtime)"]
        DB[("Transit Graph, Fares, Schedules,\nAliases, Alerts, Crowd, Traffic")]
        RT["Supabase Realtime\n(Live Alerts, Crowd, Traffic)"]
    end

    EB --> MIC --> SE --> NLU_LOCAL
    NLU_LOCAL -- "High confidence OR Offline" --> CACHE
    CACHE --> RC
    NLU_LOCAL -- "Low confidence AND Online" --> API_INTENT
    API_INTENT --> API_COMP --> DB
    API_COMP --> RC
    DB --> RT -. "Live row push" .-> Device
    JOBS --> DB
    RC --> TTS --> EB
```

---

## 3. Monorepo Folder Structure

```text
metro/
├── apps/
│   ├── android/                 # Kotlin, Jetpack Compose, Hilt, Room, Media3, MapLibre
│   │   ├── app/                 # Application entry, DI root, MainActivity, navigation
│   │   ├── core/                # Config, Dispatcher, Result, DPDP privacy helpers
│   │   ├── data/                # Room DB, Retrofit API, OfflineBundleRepository, SyncWorker, FCM
│   │   ├── domain/              # Use cases, RouteEngine & FareEngine (mirrored with TS)
│   │   ├── speech/              # SpeechEngine, SystemSpeechEngine, WhisperOnnxEngine, WakeWordDetector, IntentParser, StationMatcher, ResponseComposer
│   │   ├── audio/               # TtsPlayer, AudioFocusManager, MediaButtonHandler, VoiceService
│   │   ├── feature-assistant/   # Voice Home screen & 1:1 touch controls
│   │   ├── feature-map/         # MapLibre offline PMTiles + schematic metro map
│   │   ├── feature-route/       # Route planner, fare breakdown, station detail
│   │   ├── feature-trip/        # Trip Mode (glanceable UI + TripTracker)
│   │   ├── feature-alerts/      # Live alerts, crowd & traffic feed
│   │   └── feature-settings/    # Language, voice speed, mic sensitivity, quiet hours, DPDP export/delete
│   ├── api/                     # Node.js + Express + TypeScript + Zod + Pino + OpenAPI
│   └── web/                     # Next.js 14+ App Router (Commuter PWA + Admin Operations Console)
├── packages/
│   └── shared/                  # Shared TS types, Dijkstra RouteEngine, FareEngine, Intent schema (Zod)
├── supabase/
│   ├── migrations/              # SQL schema, PostGIS indexes, RLS policies
│   └── seed.sql                 # Verified Maha-Metro & PMRDA seed data
├── docs/                        # Architecture, API spec, setup guide, manual test scripts
├── .github/workflows/           # CI pipelines (Node, Web, Android, Playwright)
├── package.json                 # Workspace root
└── tsconfig.base.json
```

---

## 4. Assumptions Stated Upfront
1. **Supabase Local / Cloud**: Local development uses Supabase CLI (`supabase start`) or a hosted Supabase project; `SUPABASE_SERVICE_ROLE_KEY` is strictly server-side in `apps/api`.
2. **LLM NLU Fallback**: Express `POST /api/v1/voice/intent` uses an OpenAI-compatible or Gemini API key via environment variable, with a deterministic server-side rule fallback if no LLM key is configured.
3. **Traffic Provider**: Uses a pluggable `TrafficProvider` interface with adapters for Google Maps / TomTom / HERE and a deterministic simulated fallback when API keys are absent.
4. **Crowd Data**: Maha-Metro does not expose a public real-time train occupancy API. All seeded/computed crowd values carry `source: 'estimated'` (or `'reported'` / `'measured'` when submitted by users or admin overrides) and are labeled accordingly in UI and voice output.
5. **Whisper ONNX & Wake Word**: `WhisperOnnxEngine` and `WakeWordDetector` implement the production interfaces with model-path configuration and graceful fallback to Android's offline `SpeechRecognizer` when model binaries are not bundled in the repo.

---

## 5. Data Verification Checklist (Maha-Metro / PMRDA)

| Entity | Verification Status | Primary Source(s) | Notes / Flagged Items |
| :--- | :--- | :--- | :--- |
| **Purple Line (Line 1)** — 14 stations (PCMC Bhavan to Swargate; 9 elevated, 5 underground) | **Verified** | `https://www.punemetrorail.org` | Underground section: Shivajinagar, District Court, Kasba Peth, Mandai, Swargate. |
| **Aqua Line (Line 2)** — 15 stations (Vanaz to Ramwadi; all elevated) | **Verified** | `https://www.punemetrorail.org` | Interchanges with Purple Line & Line 3 at District Court. |
| **Line 3 / Pink Line (PMRDA PPP)** — 23 stations (Maan to District Court; elevated) | **Verified (Station List)** / **Partial (Rollout & Exact Coords)** | `https://www.punerimetro.in`, PMRDA | Phased commercial rollout noted; exact platform numbers and some station coordinates are flagged `partial` / `unverified` for admin confirmation. |
| **District Court (Civil Court) Interchange** | **Verified** | `https://www.punemetrorail.org` | Central multi-level interchange connecting Line 1, Line 2, and Line 3. |
| **Fare Slabs (₹10–₹50) & Smart Card 10% Discount** | **Verified** | `https://www.punemetrorail.org` | Distance slabs: 0–2 km (₹10), 2–4 km (₹20), 4–12 km (₹30), 12–18 km (₹40), 18+ km (₹50). |
| **Timings & Headways** | **Verified** | `https://www.punemetrorail.org` | 6:00 AM to 10:00 PM/11:00 PM; peak 5–8 min, off-peak 10–15 min. |
| **Helpline** | **Verified** | `https://www.punemetrorail.org` | Toll-free: `1800-270-5501`. |
| **Proposed / Under-Construction Extensions** (Nigdi, Swargate–Katraj, Vanaz–Chandani Chowk, Ramwadi–Wagholi, Khadakwasla–Kharadi, Hadapsar) | **Partial / Unverified Intermediate Stations** | `https://www.punemetrorail.org`, PMRDA | Corridor endpoints and statuses (`under_construction` / `proposed`) verified; intermediate station lists for Khadakwasla–Kharadi and Hadapsar are flagged `unverified` until DPR/tender confirmation. |
| **Station Gates, Exact GPS Coordinates, Feeder Buses/Autos** | **Partial** | OpenStreetMap / Maha-Metro | Major hubs have verified coordinates; secondary gates and PMPML/auto stands are marked `partial` / best-effort for Admin Console refinement. |
