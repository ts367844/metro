import { OfflineBundle, Station } from './types.js';

export interface ZomatoEligibility {
  eligible: boolean;
  reason: string;
  station: Station | null;
}

/**
 * Zomato station pickup/delivery is ONLY allowed at:
 * 1. District Court (Civil Court) interchange ('stn-district-court')
 * 2. Starting or ending (terminal) stations of operational lines
 * Middle (intermediate) stations are NOT eligible.
 */
export function getZomatoEligibleStationIds(bundle: OfflineBundle): Set<string> {
  const eligible = new Set<string>(['stn-district-court']);
  const byLine = new Map<string, Array<{ station_id: string; ordering: number }>>();

  for (const ls of bundle.line_stations) {
    if (ls.status !== 'operational') continue;
    const list = byLine.get(ls.line_id) ?? [];
    list.push({ station_id: ls.station_id, ordering: ls.ordering });
    byLine.set(ls.line_id, list);
  }

  for (const stops of byLine.values()) {
    if (stops.length === 0) continue;
    stops.sort((a, b) => a.ordering - b.ordering);
    eligible.add(stops[0].station_id);
    eligible.add(stops[stops.length - 1].station_id);
  }

  return eligible;
}

export function checkZomatoEligibility(stationId: string, bundle: OfflineBundle): ZomatoEligibility {
  const station = bundle.stations.find((s) => s.id === stationId) ?? null;
  if (!station) {
    return { eligible: false, reason: 'Station not found.', station: null };
  }
  const eligibleIds = getZomatoEligibleStationIds(bundle);
  if (eligibleIds.has(stationId)) {
    const isDc = stationId === 'stn-district-court';
    return {
      eligible: true,
      reason: isDc
        ? 'Eligible: District Court central interchange hub.'
        : 'Eligible: Line starting/ending terminal station.',
      station,
    };
  }
  return {
    eligible: false,
    reason: `${station.name_en} is a middle station. Zomato pickup is only available at District Court and line start/end stations.`,
    station,
  };
}
