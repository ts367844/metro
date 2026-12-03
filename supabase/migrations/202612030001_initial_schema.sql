-- MetroVoice Pune: Initial Schema (PostgreSQL + PostGIS + Supabase)
-- Migration: 202612030001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================================
-- ENUMS
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE transit_status AS ENUM ('operational', 'under_construction', 'proposed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE station_level AS ENUM ('underground', 'elevated', 'at_grade');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM ('verified', 'partial', 'unverified');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE day_type AS ENUM ('weekday', 'saturday', 'sunday', 'holiday');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE rider_type AS ENUM ('regular', 'smart_card', 'student', 'weekend_discount');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE crowd_source AS ENUM ('measured', 'reported', 'estimated');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE crowd_level AS ENUM ('low', 'moderate', 'high', 'severe');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE alert_severity AS ENUM ('info', 'warning', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('commuter', 'operator', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE supported_language AS ENUM ('en', 'mr', 'hi');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- CORE TRANSIT REFERENCE TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS metro_lines (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  operator TEXT NOT NULL DEFAULT 'Maha-Metro',
  status transit_status NOT NULL DEFAULT 'operational',
  is_extension BOOLEAN NOT NULL DEFAULT FALSE,
  parent_line_id TEXT REFERENCES metro_lines(id) ON DELETE SET NULL,
  length_km NUMERIC(6, 2),
  source_url TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  verification_status verification_status NOT NULL DEFAULT 'verified',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stations (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326),
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  level station_level NOT NULL DEFAULT 'elevated',
  status transit_status NOT NULL DEFAULT 'operational',
  is_interchange BOOLEAN NOT NULL DEFAULT FALSE,
  gates JSONB NOT NULL DEFAULT '[]'::jsonb,
  amenities JSONB NOT NULL DEFAULT '{
    "lifts": true,
    "escalators": true,
    "washrooms": true,
    "parking": false,
    "wheelchair_access": true
  }'::jsonb,
  feeder_info JSONB NOT NULL DEFAULT '{
    "pmpml_routes": [],
    "auto_rickshaw_stand": true,
    "e_rickshaw_available": false,
    "best_effort_note": "Feeder availability is best-effort"
  }'::jsonb,
  source_url TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  verification_status verification_status NOT NULL DEFAULT 'verified',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS station_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  language supported_language NOT NULL DEFAULT 'en',
  text TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  phonetic_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (station_id, language, text)
);

CREATE TABLE IF NOT EXISTS line_stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line_id TEXT NOT NULL REFERENCES metro_lines(id) ON DELETE CASCADE,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  ordering INTEGER NOT NULL,
  direction_forward TEXT NOT NULL,
  direction_reverse TEXT NOT NULL,
  distance_from_start_km NUMERIC(6, 2) NOT NULL DEFAULT 0,
  travel_time_from_prev_min INTEGER NOT NULL DEFAULT 2,
  platform_forward TEXT,
  platform_reverse TEXT,
  status transit_status NOT NULL DEFAULT 'operational',
  UNIQUE (line_id, station_id),
  UNIQUE (line_id, ordering)
);

CREATE TABLE IF NOT EXISTS interchanges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  from_line_id TEXT NOT NULL REFERENCES metro_lines(id) ON DELETE CASCADE,
  to_line_id TEXT NOT NULL REFERENCES metro_lines(id) ON DELETE CASCADE,
  walking_time_sec INTEGER NOT NULL DEFAULT 180,
  penalty_sec INTEGER NOT NULL DEFAULT 240,
  is_paid_area BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  source_url TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  UNIQUE (station_id, from_line_id, to_line_id)
);

CREATE TABLE IF NOT EXISTS routes_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line_id TEXT NOT NULL REFERENCES metro_lines(id) ON DELETE CASCADE,
  day_type day_type NOT NULL,
  first_train TIME NOT NULL DEFAULT '06:00:00',
  last_train TIME NOT NULL DEFAULT '22:00:00',
  peak_headway_min INTEGER NOT NULL DEFAULT 7,
  offpeak_headway_min INTEGER NOT NULL DEFAULT 12,
  peak_windows JSONB NOT NULL DEFAULT '[
    {"start": "08:00", "end": "11:00"},
    {"start": "17:30", "end": "20:30"}
  ]'::jsonb,
  is_holiday_override BOOLEAN NOT NULL DEFAULT FALSE,
  effective_date DATE,
  source_url TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fare_slabs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  min_km NUMERIC(5, 2) NOT NULL,
  max_km NUMERIC(5, 2) NOT NULL,
  base_fare_inr INTEGER NOT NULL CHECK (base_fare_inr >= 0),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  source_url TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (min_km, max_km, effective_from)
);

CREATE TABLE IF NOT EXISTS fare_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rider_type rider_type NOT NULL UNIQUE,
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  multiplier NUMERIC(4, 2) NOT NULL DEFAULT 1.00,
  min_fare_inr INTEGER NOT NULL DEFAULT 9,
  description TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- LIVE DATA TABLES (SUPABASE REALTIME ENABLED)
-- ============================================================================

CREATE TABLE IF NOT EXISTS traffic_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  corridor_name TEXT NOT NULL,
  congestion_level TEXT NOT NULL CHECK (congestion_level IN ('low', 'moderate', 'heavy', 'severe')),
  delay_minutes INTEGER NOT NULL DEFAULT 0,
  speed_kmph NUMERIC(5, 1),
  provider TEXT NOT NULL DEFAULT 'simulated',
  observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 minutes')
);

CREATE TABLE IF NOT EXISTS crowd_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  line_id TEXT NOT NULL REFERENCES metro_lines(id) ON DELETE CASCADE,
  source crowd_source NOT NULL DEFAULT 'estimated',
  level crowd_level NOT NULL DEFAULT 'moderate',
  occupancy_percent INTEGER CHECK (occupancy_percent >= 0 AND occupancy_percent <= 100),
  observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS service_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en TEXT NOT NULL,
  title_mr TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  body_en TEXT NOT NULL,
  body_mr TEXT NOT NULL,
  body_hi TEXT NOT NULL,
  severity alert_severity NOT NULL DEFAULT 'info',
  affected_line_ids TEXT[] NOT NULL DEFAULT '{}',
  affected_station_ids TEXT[] NOT NULL DEFAULT '{}',
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  source_url TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- NOTIFICATIONS, DEVICES, USER DATA & ADMIN AUDIT
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  topic TEXT NOT NULL,
  severity alert_severity NOT NULL DEFAULT 'info',
  sent_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  delivery_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS device_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL CHECK (platform IN ('android', 'web')),
  topics TEXT[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS commuter_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'commuter',
  preferred_language supported_language NOT NULL DEFAULT 'en',
  rider_type rider_type NOT NULL DEFAULT 'regular',
  voice_speed REAL NOT NULL DEFAULT 1.0 CHECK (voice_speed >= 0.5 AND voice_speed <= 2.0),
  mic_sensitivity REAL NOT NULL DEFAULT 0.6 CHECK (mic_sensitivity >= 0.1 AND mic_sensitivity <= 1.0),
  wake_word_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  bone_conduction_eq BOOLEAN NOT NULL DEFAULT FALSE,
  vibration_only BOOLEAN NOT NULL DEFAULT FALSE,
  quiet_hours_start TIME DEFAULT '22:30:00',
  quiet_hours_end TIME DEFAULT '06:00:00',
  alert_categories TEXT[] NOT NULL DEFAULT '{info,warning,critical}',
  dpdp_consent_at TIMESTAMPTZ,
  dpdp_telemetry_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  address TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  line_id TEXT REFERENCES metro_lines(id) ON DELETE SET NULL,
  report_type TEXT NOT NULL DEFAULT 'crowd' CHECK (report_type IN ('crowd', 'amenity', 'alert_tip')),
  crowd_level crowd_level,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role user_role NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  before_data JSONB,
  after_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL UNIQUE,
  checksum TEXT NOT NULL,
  notes TEXT,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_stations_location_gist ON stations USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_station_aliases_station_id ON station_aliases (station_id);
CREATE INDEX IF NOT EXISTS idx_station_aliases_trgm ON station_aliases USING GIN (text gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_line_stations_line_id ON line_stations (line_id);
CREATE INDEX IF NOT EXISTS idx_line_stations_station_id ON line_stations (station_id);
CREATE INDEX IF NOT EXISTS idx_interchanges_station_id ON interchanges (station_id);
CREATE INDEX IF NOT EXISTS idx_routes_schedules_line_id ON routes_schedules (line_id);
CREATE INDEX IF NOT EXISTS idx_traffic_updates_station_obs ON traffic_updates (station_id, observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_crowd_levels_station_obs ON crowd_levels (station_id, observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_crowd_levels_line_obs ON crowd_levels (line_id, observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_alerts_active ON service_alerts (is_active, starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_places_user ON saved_places (user_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_station ON user_reports (station_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_log (created_at DESC);

-- ============================================================================
-- REALTIME PUBLICATION
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE service_alerts;
    ALTER PUBLICATION supabase_realtime ADD TABLE crowd_levels;
    ALTER PUBLICATION supabase_realtime ADD TABLE traffic_updates;
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
