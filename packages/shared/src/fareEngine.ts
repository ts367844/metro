import { FareBreakdown, FareRule, FareSlab, RiderType } from './types.js';

export class FareEngine {
  constructor(
    private readonly slabs: FareSlab[],
    private readonly rules: FareRule[],
  ) {}

  calculateFare(distanceKm: number, riderType: RiderType = 'regular'): FareBreakdown {
    const safeDistance = Math.max(0, Number(distanceKm.toFixed(2)));
    const sortedSlabs = [...this.slabs].sort((a, b) => a.min_km - b.min_km);

    const matchedSlab =
      sortedSlabs.find((s) => safeDistance >= s.min_km && safeDistance <= s.max_km) ??
      sortedSlabs[sortedSlabs.length - 1];

    if (!matchedSlab) {
      throw new Error('No fare slabs configured');
    }

    const rule = this.rules.find((r) => r.rider_type === riderType) ?? {
      rider_type: riderType,
      discount_percent: 0,
      multiplier: 1,
      min_fare_inr: matchedSlab.base_fare_inr,
      description: 'Default fallback rule',
      source_url: matchedSlab.source_url,
      verified_at: matchedSlab.verified_at,
    };

    const discounted = Math.round(matchedSlab.base_fare_inr * rule.multiplier);
    const finalFare = Math.max(rule.min_fare_inr, discounted);

    return {
      distance_km: safeDistance,
      base_fare_inr: matchedSlab.base_fare_inr,
      rider_type: riderType,
      discount_percent: rule.discount_percent,
      final_fare_inr: finalFare,
      source_url: matchedSlab.source_url,
      verified_at: matchedSlab.verified_at,
    };
  }
}
