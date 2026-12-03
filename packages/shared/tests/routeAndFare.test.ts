import { describe, expect, it } from 'vitest';
import {
  checkZomatoEligibility,
  FareEngine,
  IntentParser,
  PUNE_METRO_DEFAULT_BUNDLE,
  RouteEngine,
  StationMatcher,
} from '../src/index.js';

describe('FareEngine', () => {
  const fareEngine = new FareEngine(
    PUNE_METRO_DEFAULT_BUNDLE.fare_slabs,
    PUNE_METRO_DEFAULT_BUNDLE.fare_rules,
  );

  it('calculates exact distance slabs for regular rider', () => {
    expect(fareEngine.calculateFare(1.5, 'regular').final_fare_inr).toBe(10);
    expect(fareEngine.calculateFare(3.2, 'regular').final_fare_inr).toBe(20);
    expect(fareEngine.calculateFare(8.5, 'regular').final_fare_inr).toBe(30);
    expect(fareEngine.calculateFare(15.7, 'regular').final_fare_inr).toBe(40);
    expect(fareEngine.calculateFare(22.0, 'regular').final_fare_inr).toBe(50);
  });

  it('applies 10% smart_card discount with floor', () => {
    expect(fareEngine.calculateFare(1.5, 'smart_card').final_fare_inr).toBe(9);
    expect(fareEngine.calculateFare(10.0, 'smart_card').final_fare_inr).toBe(27);
  });
});

describe('RouteEngine', () => {
  const routeEngine = new RouteEngine(PUNE_METRO_DEFAULT_BUNDLE);

  it('finds direct Purple Line route from Shivajinagar to Swargate', () => {
    const res = routeEngine.findRoute({
      originStationId: 'stn-shivajinagar',
      destinationStationId: 'stn-swargate',
      departAt: new Date('2026-12-03T09:00:00'),
    });
    expect(res.interchanges_count).toBe(0);
    expect(res.total_stops).toBe(4);
    expect(res.segments[0]?.line_id).toBe('line-1');
    expect(res.fare.final_fare_inr).toBe(30);
  });

  it('finds multi-line route with District Court interchange (Vanaz to Swargate)', () => {
    const res = routeEngine.findRoute({
      originStationId: 'stn-vanaz',
      destinationStationId: 'stn-swargate',
      departAt: new Date('2026-12-03T09:00:00'),
    });
    expect(res.interchanges_count).toBe(1);
    expect(res.interchanges[0]?.station_id).toBe('stn-district-court');
    expect(res.segments.length).toBe(2);
    expect(res.segments[0]?.line_id).toBe('line-2');
    expect(res.segments[1]?.line_id).toBe('line-1');
  });

  it('finds Line 3 to Purple Line route via District Court', () => {
    const res = routeEngine.findRoute({
      originStationId: 'stn-hinjawadi-p1',
      destinationStationId: 'stn-swargate',
      departAt: new Date('2026-12-03T18:00:00'),
    });
    expect(res.interchanges_count).toBe(1);
    expect(res.interchanges[0]?.station_id).toBe('stn-district-court');
    expect(res.total_distance_km).toBeCloseTo(19.99, 1);
    expect(res.fare.final_fare_inr).toBe(50);
  });
});

describe('StationMatcher & IntentParser', () => {
  const matcher = new StationMatcher(
    PUNE_METRO_DEFAULT_BUNDLE.stations,
    PUNE_METRO_DEFAULT_BUNDLE.aliases,
  );
  const parser = new IntentParser(
    PUNE_METRO_DEFAULT_BUNDLE.stations,
    PUNE_METRO_DEFAULT_BUNDLE.aliases,
  );

  it('matches English, Marathi, and colloquial aliases', () => {
    expect(matcher.match('Civil Court')[0]?.station_id).toBe('stn-district-court');
    expect(matcher.match('स्वारगेट')[0]?.station_id).toBe('stn-swargate');
    expect(matcher.match('Hinjewadi Phase 1')[0]?.station_id).toBe('stn-hinjawadi-p1');
  });

  it('parses route, fare, and voice-control intents on-device', () => {
    const routeIntent = parser.parse('Vanaz to Swargate', 'en');
    expect(routeIntent.intent).toBe('FIND_ROUTE');
    expect(routeIntent.origin_station_id).toBe('stn-vanaz');
    expect(routeIntent.destination_station_id).toBe('stn-swargate');

    const fareIntent = parser.parse('fare from PCMC to Swargate smart card', 'en');
    expect(fareIntent.intent).toBe('GET_FARE');
    expect(fareIntent.rider_type).toBe('smart_card');

    expect(parser.parse('repeat', 'en').intent).toBe('REPEAT_LAST');
    expect(parser.parse('I boarded', 'en').intent).toBe('BOARDED_TRAIN');
    expect(parser.parse('order zomato at District Court', 'en').intent).toBe('ORDER_ZOMATO');

    const natural = parser.parse('take me from Wanaz station to Swar Gate please', 'en');
    expect(natural.intent).toBe('FIND_ROUTE');
    expect(natural.origin_station_id).toBe('stn-vanaz');
    expect(natural.destination_station_id).toBe('stn-swargate');

    const between = parser.parse('fare between Vanaz and Swargate', 'en');
    expect(between.intent).toBe('GET_FARE');
    expect(between.origin_station_id).toBe('stn-vanaz');
    expect(between.destination_station_id).toBe('stn-swargate');
  });

  it('allows Zomato only at District Court and terminal stations, blocking middle stations', () => {
    expect(checkZomatoEligibility('stn-district-court', PUNE_METRO_DEFAULT_BUNDLE).eligible).toBe(true);
    expect(checkZomatoEligibility('stn-vanaz', PUNE_METRO_DEFAULT_BUNDLE).eligible).toBe(true);
    expect(checkZomatoEligibility('stn-swargate', PUNE_METRO_DEFAULT_BUNDLE).eligible).toBe(true);
    expect(checkZomatoEligibility('stn-kasba-peth', PUNE_METRO_DEFAULT_BUNDLE).eligible).toBe(false);
    expect(checkZomatoEligibility('stn-deccan-gymkhana', PUNE_METRO_DEFAULT_BUNDLE).eligible).toBe(false);
  });
});
