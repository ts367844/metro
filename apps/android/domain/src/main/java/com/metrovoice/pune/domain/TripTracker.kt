package com.metrovoice.pune.domain

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class TripProgressState(
    val isActive: Boolean = false,
    val destinationName: String = "",
    val currentStationName: String = "",
    val stopsRemaining: Int = 0,
    val etaMinutes: Int = 0,
    val announcementText: String? = null,
    val gpsReliable: Boolean = true,
)

class TripTracker {
    private val _state = MutableStateFlow(TripProgressState())
    val state: StateFlow<TripProgressState> = _state.asStateFlow()

    private var orderedStationIds: List<String> = emptyList()
    private var stationNames: Map<String, String> = emptyMap()
    private var currentIndex: Int = 0

    fun startTrip(route: RouteResult, allStations: List<StationModel>) {
        stationNames = allStations.associate { it.id to it.name_en }
        orderedStationIds = route.segments.flatMapIndexed { idx, seg ->
            if (idx == 0) seg.stationIds else seg.stationIds.drop(1)
        }
        currentIndex = 0
        val destName = stationNames[route.destinationStationId] ?: route.destinationStationId
        val curName = orderedStationIds.firstOrNull()?.let { stationNames[it] } ?: ""
        _state.value = TripProgressState(
            isActive = true,
            destinationName = destName,
            currentStationName = curName,
            stopsRemaining = (orderedStationIds.size - 1).coerceAtLeast(0),
            etaMinutes = route.totalEtaMin,
            announcementText = "Trip started to $destName.",
            gpsReliable = true,
        )
    }

    fun confirmBoarded() {
        val current = _state.value
        if (!current.isActive) return
        _state.value = current.copy(announcementText = "Boarded. Tracking by timetable.")
    }

    fun advanceStop(gpsAvailable: Boolean = false) {
        val current = _state.value
        if (!current.isActive || currentIndex >= orderedStationIds.lastIndex) return
        currentIndex += 1
        val remaining = orderedStationIds.lastIndex - currentIndex
        val stationName = stationNames[orderedStationIds[currentIndex]] ?: ""
        val announcement = when (remaining) {
            2 -> "Approaching ${current.destinationName} in 2 stops."
            1 -> "Next stop is ${current.destinationName}. Prepare to exit."
            0 -> "Arrived at ${current.destinationName}."
            else -> null
        }
        _state.value = current.copy(
            currentStationName = stationName,
            stopsRemaining = remaining,
            etaMinutes = (remaining * 2).coerceAtLeast(0),
            announcementText = announcement,
            gpsReliable = gpsAvailable,
        )
    }

    fun stopTrip() {
        _state.value = TripProgressState(isActive = false)
    }
}
