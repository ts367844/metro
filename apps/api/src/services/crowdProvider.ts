import { CrowdLevelValue, CrowdSource } from '@metrovoice/shared';
import { getSupabaseAdmin } from '../lib/supabase.js';

export interface CrowdReading {
  station_id: string;
  line_id: string;
  source: CrowdSource;
  level: CrowdLevelValue;
  occupancy_percent: number;
  observed_at: string;
}

export interface CrowdProvider {
  estimateForStation(stationId: string, lineId: string, now?: Date): CrowdReading;
}

export class PatternCrowdProvider implements CrowdProvider {
  estimateForStation(stationId: string, lineId: string, now = new Date()): CrowdReading {
    const hour = now.getHours();
    const isPeak = (hour >= 8 && hour <= 11) || (hour >= 17 && hour <= 20);
    const isMajorHub = ['stn-district-court', 'stn-swargate', 'stn-shivajinagar', 'stn-hinjawadi-p1'].includes(stationId);

    let occupancy = isPeak ? 65 : 35;
    if (isMajorHub) occupancy += 15;

    const level: CrowdLevelValue =
      occupancy >= 85 ? 'severe' : occupancy >= 65 ? 'high' : occupancy >= 40 ? 'moderate' : 'low';

    return {
      station_id: stationId,
      line_id: lineId,
      source: 'estimated',
      level,
      occupancy_percent: Math.min(100, occupancy),
      observed_at: now.toISOString(),
    };
  }
}

const provider = new PatternCrowdProvider();

export async function getCrowdLevels(params: { stationId?: string; lineId?: string }): Promise<CrowdReading[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    let query = supabase.from('crowd_levels').select('*').order('observed_at', { ascending: false }).limit(30);
    if (params.stationId) query = query.eq('station_id', params.stationId);
    if (params.lineId) query = query.eq('line_id', params.lineId);
    const { data } = await query;
    if (data && data.length > 0) return data as CrowdReading[];
  }

  const defaults = [
    provider.estimateForStation(params.stationId ?? 'stn-district-court', params.lineId ?? 'line-1'),
    provider.estimateForStation('stn-swargate', 'line-1'),
    provider.estimateForStation('stn-hinjawadi-p1', 'line-3'),
  ];
  return params.stationId ? defaults.filter((d) => d.station_id === params.stationId) : defaults;
}
