export type TransitStatus = 'operational' | 'under_construction' | 'proposed';
export type StationLevel = 'underground' | 'elevated' | 'at_grade';
export type VerificationStatus = 'verified' | 'partial' | 'unverified';
export type DayType = 'weekday' | 'saturday' | 'sunday' | 'holiday';
export type RiderType = 'regular' | 'smart_card' | 'student' | 'weekend_discount';
export type SupportedLanguage = 'en' | 'mr' | 'hi';
export type RoutePreference = 'fastest' | 'fewest_stops' | 'fewest_interchanges';
export type CrowdSource = 'measured' | 'reported' | 'estimated';
export type CrowdLevelValue = 'low' | 'moderate' | 'high' | 'severe';
export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface StationGate {
  id: string;
  direction: string;
}

export interface StationAmenities {
  lifts: boolean;
  escalators: boolean;
  washrooms: boolean;
  parking: boolean;
  wheelchair_access: boolean;
}

export interface StationFeederInfo {
  pmpml_routes: string[];
  auto_rickshaw_stand: boolean;
  e_rickshaw_available: boolean;
  best_effort_note: string;
}

export interface MetroLine {
  id: string;
  code: string;
  name_en: string;
  name_mr: string;
  name_hi: string;
  color_hex: string;
  operator: string;
  status: TransitStatus;
  is_extension: boolean;
  parent_line_id: string | null;
  length_km: number | null;
  source_url: string;
  verified_at: string | null;
  verification_status: VerificationStatus;
}

export interface Station {
  id: string;
  code: string;
  name_en: string;
  name_mr: string;
  name_hi: string;
  lat: number;
  lng: number;
  level: StationLevel;
  status: TransitStatus;
  is_interchange: boolean;
  gates: StationGate[];
  amenities: StationAmenities;
  feeder_info: StationFeederInfo;
  source_url: string;
  verified_at: string | null;
  verification_status: VerificationStatus;
}

export interface StationAlias {
  station_id: string;
  language: SupportedLanguage;
  text: string;
  is_primary: boolean;
  phonetic_key?: string;
}

export interface LineStation {
  line_id: string;
  station_id: string;
  ordering: number;
  direction_forward: string;
  direction_reverse: string;
  distance_from_start_km: number;
  travel_time_from_prev_min: number;
  platform_forward: string | null;
  platform_reverse: string | null;
  status: TransitStatus;
}

export interface Interchange {
  station_id: string;
  from_line_id: string;
  to_line_id: string;
  walking_time_sec: number;
  penalty_sec: number;
  is_paid_area: boolean;
  notes?: string;
}

export interface PeakWindow {
  start: string;
  end: string;
}

export interface RouteSchedule {
  line_id: string;
  day_type: DayType;
  first_train: string;
  last_train: string;
  peak_headway_min: number;
  offpeak_headway_min: number;
  peak_windows: PeakWindow[];
  is_holiday_override: boolean;
}

export interface FareSlab {
  min_km: number;
  max_km: number;
  base_fare_inr: number;
  effective_from: string;
  source_url: string;
  verified_at: string | null;
}

export interface FareRule {
  rider_type: RiderType;
  discount_percent: number;
  multiplier: number;
  min_fare_inr: number;
  description: string;
  source_url: string;
  verified_at: string | null;
}

export interface OfflineBundle {
  version: string;
  checksum: string;
  generated_at: string;
  lines: MetroLine[];
  stations: Station[];
  aliases: StationAlias[];
  line_stations: LineStation[];
  interchanges: Interchange[];
  schedules: RouteSchedule[];
  fare_slabs: FareSlab[];
  fare_rules: FareRule[];
}

export interface RouteSegment {
  line_id: string;
  line_name_en: string;
  direction: string;
  platform: string | null;
  from_station_id: string;
  from_station_name: string;
  to_station_id: string;
  to_station_name: string;
  stops_count: number;
  station_ids: string[];
  distance_km: number;
  travel_time_min: number;
}

export interface InterchangeInstruction {
  station_id: string;
  station_name: string;
  from_line_id: string;
  to_line_id: string;
  walking_time_sec: number;
  is_paid_area: boolean;
  instruction_en: string;
}

export interface FareBreakdown {
  distance_km: number;
  base_fare_inr: number;
  rider_type: RiderType;
  discount_percent: number;
  final_fare_inr: number;
  source_url: string;
  verified_at: string | null;
}

export interface RouteResult {
  origin_station_id: string;
  destination_station_id: string;
  preference: RoutePreference;
  total_stops: number;
  interchanges_count: number;
  total_distance_km: number;
  in_vehicle_time_min: number;
  interchange_walk_time_min: number;
  estimated_wait_time_min: number;
  total_eta_min: number;
  service_active: boolean;
  segments: RouteSegment[];
  interchanges: InterchangeInstruction[];
  exit_guidance: StationGate[];
  fare: FareBreakdown;
}
