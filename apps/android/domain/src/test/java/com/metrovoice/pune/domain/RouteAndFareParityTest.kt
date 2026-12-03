package com.metrovoice.pune.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class RouteAndFareParityTest {
    private val sampleBundle = OfflineBundleModel(
        version = "1.0.0",
        checksum = "test",
        lines = listOf(
            MetroLineModel("line-1", "PURPLE", "Purple Line (Line 1)", "", "", "#7B2CBF", "operational"),
            MetroLineModel("line-2", "AQUA", "Aqua Line (Line 2)", "", "", "#0096C7", "operational"),
        ),
        stations = listOf(
            StationModel("stn-vanaz", "VNZ", "Vanaz", "वनाज", "वनाज", 18.5105, 73.8065, "elevated", "operational"),
            StationModel("stn-district-court", "DCT", "District Court (Civil Court)", "जिल्हा न्यायालय", "जिला न्यायालय", 18.5284, 73.8548, "underground", "operational", true),
            StationModel("stn-swargate", "SWG", "Swargate", "स्वारगेट", "स्वारगेट", 18.5018, 73.8636, "underground", "operational"),
        ),
        aliases = emptyList(),
        line_stations = listOf(
            LineStationModel("line-2", "stn-vanaz", 1, "Towards Ramwadi", "Towards Vanaz", 0.0, 0, "Platform 1", "Platform 2"),
            LineStationModel("line-2", "stn-district-court", 9, "Towards Ramwadi", "Towards Vanaz", 6.7, 12, "Platform 3", "Platform 4"),
            LineStationModel("line-1", "stn-district-court", 11, "Towards Swargate", "Towards PCMC", 13.1, 0, "Platform 1", "Platform 2"),
            LineStationModel("line-1", "stn-swargate", 14, "Towards Swargate", "Towards PCMC", 16.59, 6, "Platform 1", "Platform 2"),
        ),
        interchanges = listOf(
            InterchangeModel("stn-district-court", "line-2", "line-1", 180, 240, true),
        ),
        fare_slabs = listOf(
            FareSlabModel(0.0, 2.0, 10),
            FareSlabModel(2.01, 4.0, 20),
            FareSlabModel(4.01, 12.0, 30),
            FareSlabModel(12.01, 18.0, 40),
            FareSlabModel(18.01, 100.0, 50),
        ),
        fare_rules = listOf(
            FareRuleModel(RiderType.regular, 0.0, 1.0, 10, "Regular"),
            FareRuleModel(RiderType.smart_card, 10.0, 0.9, 9, "Smart Card"),
        ),
    )

    @Test
    fun `parity test - Vanaz to Swargate via District Court matches TS engine`() {
        val engine = RouteEngine(sampleBundle)
        val result = engine.findRoute("stn-vanaz", "stn-swargate", RoutePreference.fastest, RiderType.smart_card)
        assertEquals(1, result.interchangesCount)
        assertEquals(27, result.fare.finalFareInr)
        assertEquals(2, result.segments.size)
    }

    @Test
    fun `trip tracker announces 2 stops remaining`() {
        val engine = RouteEngine(sampleBundle)
        val route = engine.findRoute("stn-vanaz", "stn-swargate")
        val tracker = TripTracker()
        tracker.startTrip(route, sampleBundle.stations)
        assertEquals(2, tracker.state.value.stopsRemaining)
    }
}
