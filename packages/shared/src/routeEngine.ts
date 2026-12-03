import { FareEngine } from './fareEngine.js';
import {
  DayType,
  Interchange,
  InterchangeInstruction,
  LineStation,
  MetroLine,
  OfflineBundle,
  RiderType,
  RoutePreference,
  RouteResult,
  RouteSchedule,
  RouteSegment,
  Station,
} from './types.js';

interface GraphEdge {
  toStationId: string;
  lineId: string;
  distanceKm: number;
  travelTimeMin: number;
  direction: string;
  platform: string | null;
}

interface DijkstraState {
  key: string; // `${stationId}::${lineId}`
  stationId: string;
  lineId: string;
  cost: number;
  stops: number;
  interchanges: number;
  distanceKm: number;
  inVehicleMin: number;
  walkMin: number;
}

interface PrevStep {
  prevKey: string | null;
  edge?: GraphEdge;
  interchange?: Interchange;
}

export class RouteEngine {
  private readonly lineMap = new Map<string, MetroLine>();
  private readonly stationMap = new Map<string, Station>();
  private readonly adjacency = new Map<string, GraphEdge[]>();
  private readonly interchangeMap = new Map<string, Interchange[]>();
  private readonly fareEngine: FareEngine;
  private readonly schedules: RouteSchedule[];

  constructor(bundle: OfflineBundle) {
    for (const line of bundle.lines) {
      this.lineMap.set(line.id, line);
    }
    for (const station of bundle.stations) {
      this.stationMap.set(station.id, station);
    }
    for (const ic of bundle.interchanges) {
      const list = this.interchangeMap.get(ic.station_id) ?? [];
      list.push(ic);
      this.interchangeMap.set(ic.station_id, list);
    }
    this.schedules = bundle.schedules;
    this.fareEngine = new FareEngine(bundle.fare_slabs, bundle.fare_rules);
    this.buildGraph(bundle.line_stations);
  }

  private buildGraph(lineStations: LineStation[]): void {
    const byLine = new Map<string, LineStation[]>();
    for (const ls of lineStations) {
      if (ls.status !== 'operational') continue;
      const line = this.lineMap.get(ls.line_id);
      if (!line || line.status !== 'operational') continue;
      const list = byLine.get(ls.line_id) ?? [];
      list.push(ls);
      byLine.set(ls.line_id, list);
    }

    for (const [lineId, stops] of byLine.entries()) {
      stops.sort((a, b) => a.ordering - b.ordering);
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i];
        const b = stops[i + 1];
        const dist = Math.max(0.2, Number((b.distance_from_start_km - a.distance_from_start_km).toFixed(2)));
        const time = Math.max(1, b.travel_time_from_prev_min);

        this.addEdge(a.station_id, {
          toStationId: b.station_id,
          lineId,
          distanceKm: dist,
          travelTimeMin: time,
          direction: a.direction_forward,
          platform: a.platform_forward,
        });

        this.addEdge(b.station_id, {
          toStationId: a.station_id,
          lineId,
          distanceKm: dist,
          travelTimeMin: time,
          direction: b.direction_reverse,
          platform: b.platform_reverse,
        });
      }
    }
  }

  private addEdge(fromStationId: string, edge: GraphEdge): void {
    const list = this.adjacency.get(fromStationId) ?? [];
    list.push(edge);
    this.adjacency.set(fromStationId, list);
  }

  private getEdgeWeight(edge: GraphEdge, preference: RoutePreference): number {
    switch (preference) {
      case 'fewest_stops':
        return 100 + edge.travelTimeMin * 0.01;
      case 'fewest_interchanges':
        return edge.travelTimeMin;
      case 'fastest':
      default:
        return edge.travelTimeMin;
    }
  }

  private getInterchangeWeight(ic: Interchange, preference: RoutePreference): number {
    const penaltyMin = ic.penalty_sec / 60;
    switch (preference) {
      case 'fewest_interchanges':
        return 10000 + penaltyMin;
      case 'fewest_stops':
        return 50 + penaltyMin;
      case 'fastest':
      default:
        return penaltyMin;
    }
  }

  findRoute(params: {
    originStationId: string;
    destinationStationId: string;
    preference?: RoutePreference;
    riderType?: RiderType;
    departAt?: Date;
    dayType?: DayType;
  }): RouteResult {
    const {
      originStationId,
      destinationStationId,
      preference = 'fastest',
      riderType = 'regular',
      departAt = new Date(),
      dayType = this.inferDayType(departAt),
    } = params;

    if (!this.stationMap.has(originStationId)) {
      throw new Error(`Unknown origin station: ${originStationId}`);
    }
    if (!this.stationMap.has(destinationStationId)) {
      throw new Error(`Unknown destination station: ${destinationStationId}`);
    }
    if (originStationId === destinationStationId) {
      const station = this.stationMap.get(originStationId)!;
      return {
        origin_station_id: originStationId,
        destination_station_id: destinationStationId,
        preference,
        total_stops: 0,
        interchanges_count: 0,
        total_distance_km: 0,
        in_vehicle_time_min: 0,
        interchange_walk_time_min: 0,
        estimated_wait_time_min: 0,
        total_eta_min: 0,
        service_active: true,
        segments: [],
        interchanges: [],
        exit_guidance: station.gates,
        fare: this.fareEngine.calculateFare(0, riderType),
      };
    }

    const originEdges = this.adjacency.get(originStationId) ?? [];
    const startingLines = Array.from(new Set(originEdges.map((e) => e.lineId)));
    if (startingLines.length === 0) {
      throw new Error(`Origin station ${originStationId} has no operational service`);
    }

    const dist = new Map<string, DijkstraState>();
    const prev = new Map<string, PrevStep>();
    const visited = new Set<string>();
    const queue: DijkstraState[] = [];

    for (const lineId of startingLines) {
      const key = `${originStationId}::${lineId}`;
      const state: DijkstraState = {
        key,
        stationId: originStationId,
        lineId,
        cost: 0,
        stops: 0,
        interchanges: 0,
        distanceKm: 0,
        inVehicleMin: 0,
        walkMin: 0,
      };
      dist.set(key, state);
      prev.set(key, { prevKey: null });
      queue.push(state);
    }

    let bestDestState: DijkstraState | null = null;

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const current = queue.shift()!;
      if (visited.has(current.key)) continue;
      visited.add(current.key);

      if (current.stationId === destinationStationId) {
        bestDestState = current;
        break;
      }

      // 1. Travel along same line
      const edges = (this.adjacency.get(current.stationId) ?? []).filter(
        (e) => e.lineId === current.lineId,
      );
      for (const edge of edges) {
        const nextKey = `${edge.toStationId}::${edge.lineId}`;
        if (visited.has(nextKey)) continue;
        const newCost = current.cost + this.getEdgeWeight(edge, preference);
        const existing = dist.get(nextKey);
        if (!existing || newCost < existing.cost) {
          const nextState: DijkstraState = {
            key: nextKey,
            stationId: edge.toStationId,
            lineId: edge.lineId,
            cost: newCost,
            stops: current.stops + 1,
            interchanges: current.interchanges,
            distanceKm: Number((current.distanceKm + edge.distanceKm).toFixed(2)),
            inVehicleMin: current.inVehicleMin + edge.travelTimeMin,
            walkMin: current.walkMin,
          };
          dist.set(nextKey, nextState);
          prev.set(nextKey, { prevKey: current.key, edge });
          queue.push(nextState);
        }
      }

      // 2. Interchange to another line at current station
      const ics = (this.interchangeMap.get(current.stationId) ?? []).filter(
        (ic) => ic.from_line_id === current.lineId,
      );
      for (const ic of ics) {
        const nextKey = `${current.stationId}::${ic.to_line_id}`;
        if (visited.has(nextKey)) continue;
        const newCost = current.cost + this.getInterchangeWeight(ic, preference);
        const existing = dist.get(nextKey);
        if (!existing || newCost < existing.cost) {
          const walkMin = Math.round(ic.walking_time_sec / 60);
          const nextState: DijkstraState = {
            key: nextKey,
            stationId: current.stationId,
            lineId: ic.to_line_id,
            cost: newCost,
            stops: current.stops,
            interchanges: current.interchanges + 1,
            distanceKm: current.distanceKm,
            inVehicleMin: current.inVehicleMin,
            walkMin: current.walkMin + walkMin,
          };
          dist.set(nextKey, nextState);
          prev.set(nextKey, { prevKey: current.key, interchange: ic });
          queue.push(nextState);
        }
      }
    }

    if (!bestDestState) {
      throw new Error(`No operational route found from ${originStationId} to ${destinationStationId}`);
    }

    // Reconstruct path
    const steps: PrevStep[] = [];
    let cursor: string | null = bestDestState.key;
    while (cursor) {
      const step = prev.get(cursor);
      if (!step) break;
      if (step.edge || step.interchange) {
        steps.push(step);
      }
      cursor = step.prevKey;
    }
    steps.reverse();

    const segments: RouteSegment[] = [];
    const interchanges: InterchangeInstruction[] = [];
    let currentSegment: RouteSegment | null = null;
    let currentOriginId = originStationId;

    for (const step of steps) {
      if (step.edge) {
        const edge = step.edge;
        if (!currentSegment || currentSegment.line_id !== edge.lineId) {
          const line = this.lineMap.get(edge.lineId);
          const fromStn = this.stationMap.get(currentOriginId)!;
          currentSegment = {
            line_id: edge.lineId,
            line_name_en: line?.name_en ?? edge.lineId,
            direction: edge.direction,
            platform: edge.platform,
            from_station_id: currentOriginId,
            from_station_name: fromStn.name_en,
            to_station_id: edge.toStationId,
            to_station_name: this.stationMap.get(edge.toStationId)!.name_en,
            stops_count: 1,
            station_ids: [currentOriginId, edge.toStationId],
            distance_km: edge.distanceKm,
            travel_time_min: edge.travelTimeMin,
          };
          segments.push(currentSegment);
        } else {
          currentSegment.to_station_id = edge.toStationId;
          currentSegment.to_station_name = this.stationMap.get(edge.toStationId)!.name_en;
          currentSegment.stops_count += 1;
          currentSegment.station_ids.push(edge.toStationId);
          currentSegment.distance_km = Number((currentSegment.distance_km + edge.distanceKm).toFixed(2));
          currentSegment.travel_time_min += edge.travelTimeMin;
        }
        currentOriginId = edge.toStationId;
      } else if (step.interchange) {
        const ic = step.interchange;
        const stn = this.stationMap.get(ic.station_id)!;
        const toLine = this.lineMap.get(ic.to_line_id);
        interchanges.push({
          station_id: ic.station_id,
          station_name: stn.name_en,
          from_line_id: ic.from_line_id,
          to_line_id: ic.to_line_id,
          walking_time_sec: ic.walking_time_sec,
          is_paid_area: ic.is_paid_area,
          instruction_en: `Change at ${stn.name_en} to ${toLine?.name_en ?? ic.to_line_id} (${Math.round(ic.walking_time_sec / 60)} min walk).`,
        });
        currentSegment = null;
      }
    }

    const firstLineId = segments[0]?.line_id ?? 'line-1';
    const timing = this.estimateWaitTime(firstLineId, departAt, dayType);
    const destStation = this.stationMap.get(destinationStationId)!;
    const fare = this.fareEngine.calculateFare(bestDestState.distanceKm, riderType);

    return {
      origin_station_id: originStationId,
      destination_station_id: destinationStationId,
      preference,
      total_stops: bestDestState.stops,
      interchanges_count: bestDestState.interchanges,
      total_distance_km: bestDestState.distanceKm,
      in_vehicle_time_min: bestDestState.inVehicleMin,
      interchange_walk_time_min: bestDestState.walkMin,
      estimated_wait_time_min: timing.waitMin,
      total_eta_min: bestDestState.inVehicleMin + bestDestState.walkMin + timing.waitMin,
      service_active: timing.serviceActive,
      segments,
      interchanges,
      exit_guidance: destStation.gates,
      fare,
    };
  }

  estimateWaitTime(
    lineId: string,
    departAt: Date,
    dayType: DayType = this.inferDayType(departAt),
  ): { serviceActive: boolean; waitMin: number; headwayMin: number; firstTrain: string; lastTrain: string } {
    const schedule =
      this.schedules.find((s) => s.line_id === lineId && s.day_type === dayType) ??
      this.schedules.find((s) => s.line_id === lineId);

    if (!schedule) {
      return { serviceActive: true, waitMin: 5, headwayMin: 10, firstTrain: '06:00:00', lastTrain: '22:30:00' };
    }

    const hhmm = departAt.toTimeString().slice(0, 8);
    const serviceActive = hhmm >= schedule.first_train && hhmm <= schedule.last_train;
    const hhmmShort = hhmm.slice(0, 5);
    const isPeak = schedule.peak_windows.some((w) => hhmmShort >= w.start && hhmmShort <= w.end);
    const headwayMin = isPeak ? schedule.peak_headway_min : schedule.offpeak_headway_min;
    const waitMin = serviceActive ? Math.max(1, Math.round(headwayMin / 2)) : 0;

    return {
      serviceActive,
      waitMin,
      headwayMin,
      firstTrain: schedule.first_train,
      lastTrain: schedule.last_train,
    };
  }

  private inferDayType(date: Date): DayType {
    const day = date.getDay();
    if (day === 0) return 'sunday';
    if (day === 6) return 'saturday';
    return 'weekday';
  }
}
