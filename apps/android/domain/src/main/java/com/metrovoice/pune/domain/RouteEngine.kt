package com.metrovoice.pune.domain

import java.util.PriorityQueue
import kotlin.math.max
import kotlin.math.roundToInt

class RouteEngine(private val bundle: OfflineBundleModel) {
    private data class Edge(
        val toStationId: String,
        val lineId: String,
        val distanceKm: Double,
        val travelTimeMin: Int,
        val direction: String,
        val platform: String?,
    )

    private data class State(
        val key: String,
        val stationId: String,
        val lineId: String,
        val cost: Double,
        val stops: Int,
        val interchanges: Int,
        val distanceKm: Double,
        val inVehicleMin: Int,
        val walkMin: Int,
    ) : Comparable<State> {
        override fun compareTo(other: State): Int = cost.compareTo(other.cost)
    }

    private data class PrevStep(
        val prevKey: String?,
        val edge: Edge? = null,
        val interchange: InterchangeModel? = null,
    )

    private val lineMap = bundle.lines.associateBy { it.id }
    private val stationMap = bundle.stations.associateBy { it.id }
    private val interchangeMap = bundle.interchanges.groupBy { it.station_id }
    private val adjacency = mutableMapOf<String, MutableList<Edge>>()
    private val fareEngine = FareEngine(bundle.fare_slabs, bundle.fare_rules)

    init {
        buildGraph()
    }

    private fun buildGraph() {
        val byLine = bundle.line_stations
            .filter { it.status == "operational" && lineMap[it.line_id]?.status == "operational" }
            .groupBy { it.line_id }

        for ((lineId, rawStops) in byLine) {
            val stops = rawStops.sortedBy { it.ordering }
            for (i in 0 until stops.size - 1) {
                val a = stops[i]
                val b = stops[i + 1]
                val dist = max(0.2, ((b.distance_from_start_km - a.distance_from_start_km) * 100.0).roundToInt() / 100.0)
                val time = max(1, b.travel_time_from_prev_min)

                adjacency.getOrPut(a.station_id) { mutableListOf() }.add(
                    Edge(b.station_id, lineId, dist, time, a.direction_forward, a.platform_forward)
                )
                adjacency.getOrPut(b.station_id) { mutableListOf() }.add(
                    Edge(a.station_id, lineId, dist, time, b.direction_reverse, b.platform_reverse)
                )
            }
        }
    }

    fun findRoute(
        originStationId: String,
        destinationStationId: String,
        preference: RoutePreference = RoutePreference.fastest,
        riderType: RiderType = RiderType.regular,
    ): RouteResult {
        require(stationMap.containsKey(originStationId)) { "Unknown origin: $originStationId" }
        require(stationMap.containsKey(destinationStationId)) { "Unknown destination: $destinationStationId" }

        if (originStationId == destinationStationId) {
            val stn = stationMap.getValue(originStationId)
            return RouteResult(
                originStationId = originStationId,
                destinationStationId = destinationStationId,
                totalStops = 0,
                interchangesCount = 0,
                totalDistanceKm = 0.0,
                totalEtaMin = 0,
                segments = emptyList(),
                fare = fareEngine.calculateFare(0.0, riderType),
                exitGuidance = stn.gates,
            )
        }

        val startLines = adjacency[originStationId]?.map { it.lineId }?.distinct().orEmpty()
        require(startLines.isNotEmpty()) { "No operational service at $originStationId" }

        val dist = mutableMapOf<String, State>()
        val prev = mutableMapOf<String, PrevStep>()
        val visited = mutableSetOf<String>()
        val pq = PriorityQueue<State>()

        for (lineId in startLines) {
            val key = "$originStationId::$lineId"
            val init = State(key, originStationId, lineId, 0.0, 0, 0, 0.0, 0, 0)
            dist[key] = init
            prev[key] = PrevStep(null)
            pq.add(init)
        }

        var bestDest: State? = null
        while (pq.isNotEmpty()) {
            val cur = pq.poll() ?: break
            if (!visited.add(cur.key)) continue
            if (cur.stationId == destinationStationId) {
                bestDest = cur
                break
            }

            val edges = adjacency[cur.stationId].orEmpty().filter { it.lineId == cur.lineId }
            for (edge in edges) {
                val nextKey = "${edge.toStationId}::${edge.lineId}"
                if (nextKey in visited) continue
                val edgeWeight = when (preference) {
                    RoutePreference.fewest_stops -> 100.0 + edge.travelTimeMin * 0.01
                    RoutePreference.fewest_interchanges, RoutePreference.fastest -> edge.travelTimeMin.toDouble()
                }
                val newCost = cur.cost + edgeWeight
                if (newCost < (dist[nextKey]?.cost ?: Double.MAX_VALUE)) {
                    val next = State(
                        key = nextKey,
                        stationId = edge.toStationId,
                        lineId = edge.lineId,
                        cost = newCost,
                        stops = cur.stops + 1,
                        interchanges = cur.interchanges,
                        distanceKm = ((cur.distanceKm + edge.distanceKm) * 100.0).roundToInt() / 100.0,
                        inVehicleMin = cur.inVehicleMin + edge.travelTimeMin,
                        walkMin = cur.walkMin,
                    )
                    dist[nextKey] = next
                    prev[nextKey] = PrevStep(cur.key, edge = edge)
                    pq.add(next)
                }
            }

            val ics = interchangeMap[cur.stationId].orEmpty().filter { it.from_line_id == cur.lineId }
            for (ic in ics) {
                val nextKey = "${cur.stationId}::${ic.to_line_id}"
                if (nextKey in visited) continue
                val penaltyMin = ic.penalty_sec / 60.0
                val icWeight = when (preference) {
                    RoutePreference.fewest_interchanges -> 10000.0 + penaltyMin
                    RoutePreference.fewest_stops -> 50.0 + penaltyMin
                    RoutePreference.fastest -> penaltyMin
                }
                val newCost = cur.cost + icWeight
                if (newCost < (dist[nextKey]?.cost ?: Double.MAX_VALUE)) {
                    val next = State(
                        key = nextKey,
                        stationId = cur.stationId,
                        lineId = ic.to_line_id,
                        cost = newCost,
                        stops = cur.stops,
                        interchanges = cur.interchanges + 1,
                        distanceKm = cur.distanceKm,
                        inVehicleMin = cur.inVehicleMin,
                        walkMin = cur.walkMin + (ic.walking_time_sec / 60.0).roundToInt(),
                    )
                    dist[nextKey] = next
                    prev[nextKey] = PrevStep(cur.key, interchange = ic)
                    pq.add(next)
                }
            }
        }

        val destState = bestDest ?: error("No route from $originStationId to $destinationStationId")
        val steps = mutableListOf<PrevStep>()
        var cursor: String? = destState.key
        while (cursor != null) {
            val s = prev[cursor] ?: break
            if (s.edge != null || s.interchange != null) steps.add(s)
            cursor = s.prevKey
        }
        steps.reverse()

        val segments = mutableListOf<RouteSegment>()
        var curSeg: RouteSegment? = null
        var curOrigin = originStationId
        for (step in steps) {
            val edge = step.edge
            if (edge != null) {
                if (curSeg == null || curSeg.lineId != edge.lineId) {
                    val line = lineMap[edge.lineId]
                    val fromStn = stationMap.getValue(curOrigin)
                    val toStn = stationMap.getValue(edge.toStationId)
                    curSeg = RouteSegment(
                        lineId = edge.lineId,
                        lineNameEn = line?.name_en ?: edge.lineId,
                        direction = edge.direction,
                        platform = edge.platform,
                        fromStationId = curOrigin,
                        fromStationName = fromStn.name_en,
                        toStationId = edge.toStationId,
                        toStationName = toStn.name_en,
                        stopsCount = 1,
                        stationIds = listOf(curOrigin, edge.toStationId),
                        distanceKm = edge.distanceKm,
                        travelTimeMin = edge.travelTimeMin,
                    )
                    segments.add(curSeg)
                } else {
                    val toStn = stationMap.getValue(edge.toStationId)
                    curSeg = curSeg.copy(
                        toStationId = edge.toStationId,
                        toStationName = toStn.name_en,
                        stopsCount = curSeg.stopsCount + 1,
                        stationIds = curSeg.stationIds + edge.toStationId,
                        distanceKm = ((curSeg.distanceKm + edge.distanceKm) * 100.0).roundToInt() / 100.0,
                        travelTimeMin = curSeg.travelTimeMin + edge.travelTimeMin,
                    )
                    segments[segments.lastIndex] = curSeg
                }
                curOrigin = edge.toStationId
            } else if (step.interchange != null) {
                curSeg = null
            }
        }

        val destStation = stationMap.getValue(destinationStationId)
        val waitMin = 4
        return RouteResult(
            originStationId = originStationId,
            destinationStationId = destinationStationId,
            totalStops = destState.stops,
            interchangesCount = destState.interchanges,
            totalDistanceKm = destState.distanceKm,
            totalEtaMin = destState.inVehicleMin + destState.walkMin + waitMin,
            segments = segments,
            fare = fareEngine.calculateFare(destState.distanceKm, riderType),
            exitGuidance = destStation.gates,
        )
    }
}
