package com.metrovoice.pune.domain

import kotlin.math.max
import kotlin.math.roundToInt

class FareEngine(
    private val slabs: List<FareSlabModel>,
    private val rules: List<FareRuleModel>,
) {
    fun calculateFare(distanceKm: Double, riderType: RiderType = RiderType.regular): FareBreakdown {
        val safeDist = max(0.0, (distanceKm * 100.0).roundToInt() / 100.0)
        val sorted = slabs.sortedBy { it.min_km }
        val slab = sorted.firstOrNull { safeDist >= it.min_km && safeDist <= it.max_km }
            ?: sorted.lastOrNull()
            ?: error("No fare slabs configured")

        val rule = rules.firstOrNull { it.rider_type == riderType }
            ?: FareRuleModel(riderType, 0.0, 1.0, slab.base_fare_inr, "Fallback")

        val discounted = (slab.base_fare_inr * rule.multiplier).roundToInt()
        val finalFare = max(rule.min_fare_inr, discounted)

        return FareBreakdown(
            distanceKm = safeDist,
            baseFareInr = slab.base_fare_inr,
            riderType = riderType,
            discountPercent = rule.discount_percent,
            finalFareInr = finalFare,
            sourceUrl = slab.source_url,
        )
    }
}
