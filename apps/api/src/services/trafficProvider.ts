import { env } from '../config/env.js';
import { getSupabaseAdmin } from '../lib/supabase.js';

export interface TrafficCorridorReading {
  station_id: string;
  corridor_name: string;
  congestion_level: 'low' | 'moderate' | 'heavy' | 'severe';
  delay_minutes: number;
  speed_kmph: number;
  provider: string;
  observed_at: string;
}

export interface TrafficProvider {
  fetchCorridor(stationId: string, corridorName: string, lat: number, lng: number): Promise<TrafficCorridorReading>;
}

const FIXED_CORRIDORS = [
  { station_id: 'stn-hinjawadi-p1', corridor_name: 'Hinjawadi Phase 1 Approach', lat: 18.5911, lng: 73.7385 },
  { station_id: 'stn-swargate', corridor_name: 'Swargate Jedhe Chowk Approach', lat: 18.5018, lng: 73.8636 },
  { station_id: 'stn-shivajinagar', corridor_name: 'Shivajinagar Station Approach', lat: 18.5314, lng: 73.849 },
  { station_id: 'stn-deccan-gymkhana', corridor_name: 'Deccan Gymkhana / JM Road', lat: 18.5162, lng: 73.8415 },
];

class SimulatedTrafficProvider implements TrafficProvider {
  async fetchCorridor(stationId: string, corridorName: string): Promise<TrafficCorridorReading> {
    const hour = new Date().getHours();
    const isPeak = (hour >= 8 && hour <= 11) || (hour >= 17 && hour <= 20);
    return {
      station_id: stationId,
      corridor_name: corridorName,
      congestion_level: isPeak ? 'heavy' : 'moderate',
      delay_minutes: isPeak ? 14 : 5,
      speed_kmph: isPeak ? 14.5 : 26.0,
      provider: 'simulated',
      observed_at: new Date().toISOString(),
    };
  }
}

class TomTomTrafficProvider implements TrafficProvider {
  async fetchCorridor(stationId: string, corridorName: string, lat: number, lng: number): Promise<TrafficCorridorReading> {
    if (!env.TRAFFIC_API_KEY) {
      return new SimulatedTrafficProvider().fetchCorridor(stationId, corridorName);
    }
    const url = `https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json?point=${lat},${lng}&key=${env.TRAFFIC_API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) {
      return new SimulatedTrafficProvider().fetchCorridor(stationId, corridorName);
    }
    const json = (await res.json()) as { flowSegmentData?: { currentSpeed?: number; freeFlowSpeed?: number } };
    const current = json.flowSegmentData?.currentSpeed ?? 20;
    const freeFlow = json.flowSegmentData?.freeFlowSpeed ?? 40;
    const ratio = current / Math.max(1, freeFlow);
    const congestion_level = ratio < 0.35 ? 'severe' : ratio < 0.55 ? 'heavy' : ratio < 0.8 ? 'moderate' : 'low';
    return {
      station_id: stationId,
      corridor_name: corridorName,
      congestion_level,
      delay_minutes: Math.max(0, Math.round((1 - ratio) * 20)),
      speed_kmph: current,
      provider: 'tomtom',
      observed_at: new Date().toISOString(),
    };
  }
}

const memoryTrafficCache = new Map<string, TrafficCorridorReading>();

export function getTrafficProvider(): TrafficProvider {
  if (env.TRAFFIC_PROVIDER === 'tomtom') return new TomTomTrafficProvider();
  return new SimulatedTrafficProvider();
}

export async function refreshTrafficCorridors(): Promise<TrafficCorridorReading[]> {
  const provider = getTrafficProvider();
  const readings = await Promise.all(
    FIXED_CORRIDORS.map((c) => provider.fetchCorridor(c.station_id, c.corridor_name, c.lat, c.lng)),
  );
  for (const r of readings) {
    memoryTrafficCache.set(r.station_id, r);
  }
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from('traffic_updates').insert(readings);
  }
  return readings;
}

export async function getTrafficReadings(stationId?: string): Promise<TrafficCorridorReading[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    let query = supabase.from('traffic_updates').select('*').order('observed_at', { ascending: false }).limit(20);
    if (stationId) query = query.eq('station_id', stationId);
    const { data } = await query;
    if (data && data.length > 0) return data as TrafficCorridorReading[];
  }
  if (memoryTrafficCache.size === 0) {
    await refreshTrafficCorridors();
  }
  const all = Array.from(memoryTrafficCache.values());
  return stationId ? all.filter((r) => r.station_id === stationId) : all;
}
