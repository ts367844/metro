package com.metrovoice.pune.domain

import kotlinx.serialization.Serializable

@Serializable
enum class RoutePreference { fastest, fewest_stops, fewest_interchanges }

@Serializable
enum class RiderType { regular, smart_card, student, weekend_discount }

@Serializable
data class StationGate(val id: String, val direction: String)

@Serializable
data class MetroLineModel(
    val id: String,
    val code: String,
    val name_en: String,
    val name_mr: String,
    val name_hi: String,
    val color_hex: String,
    val status: String,
)

@Serializable
data class StationModel(
    val id: String,
    val code: String,
    val name_en: String,
    val name_mr: String,
    val name_hi: String,
    val lat: Double,
    val lng: Double,
    val level: String,
    val status: String,
    val is_interchange: Boolean = false,
    val gates: List<StationGate> = emptyList(),
)

@Serializable
data class StationAliasModel(
    val station_id: String,
    val language: String,
    val text: String,
    val is_primary: Boolean = false,
    val phonetic_key: String? = null,
)

@Serializable
data class LineStationModel(
    val line_id: String,
    val station_id: String,
    val ordering: Int,
    val direction_forward: String,
    val direction_reverse: String,
    val distance_from_start_km: Double,
    val travel_time_from_prev_min: Int,
    val platform_forward: String? = null,
    val platform_reverse: String? = null,
    val status: String = "operational",
)

@Serializable
data class InterchangeModel(
    val station_id: String,
    val from_line_id: String,
    val to_line_id: String,
    val walking_time_sec: Int,
    val penalty_sec: Int,
    val is_paid_area: Boolean = true,
)

@Serializable
data class FareSlabModel(
    val min_km: Double,
    val max_km: Double,
    val base_fare_inr: Int,
    val source_url: String = "https://www.punemetrorail.org",
    val verified_at: String? = null,
)

@Serializable
data class FareRuleModel(
    val rider_type: RiderType,
    val discount_percent: Double,
    val multiplier: Double,
    val min_fare_inr: Int,
    val description: String,
)

@Serializable
data class OfflineBundleModel(
    val version: String,
    val checksum: String,
    val lines: List<MetroLineModel>,
    val stations: List<StationModel>,
    val aliases: List<StationAliasModel>,
    val line_stations: List<LineStationModel>,
    val interchanges: List<InterchangeModel>,
    val fare_slabs: List<FareSlabModel>,
    val fare_rules: List<FareRuleModel>,
)

data class FareBreakdown(
    val distanceKm: Double,
    val baseFareInr: Int,
    val riderType: RiderType,
    val discountPercent: Double,
    val finalFareInr: Int,
    val sourceUrl: String,
)

data class RouteSegment(
    val lineId: String,
    val lineNameEn: String,
    val direction: String,
    val platform: String?,
    val fromStationId: String,
    val fromStationName: String,
    val toStationId: String,
    val toStationName: String,
    val stopsCount: Int,
    val stationIds: List<String>,
    val distanceKm: Double,
    val travelTimeMin: Int,
)

data class RouteResult(
    val originStationId: String,
    val destinationStationId: String,
    val totalStops: Int,
    val interchangesCount: Int,
    val totalDistanceKm: Double,
    val totalEtaMin: Int,
    val segments: List<RouteSegment>,
    val fare: FareBreakdown,
    val exitGuidance: List<StationGate>,
)
