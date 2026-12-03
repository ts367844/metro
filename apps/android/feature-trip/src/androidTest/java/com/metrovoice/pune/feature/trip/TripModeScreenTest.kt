package com.metrovoice.pune.feature.trip

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import com.metrovoice.pune.domain.TripProgressState
import org.junit.Rule
import org.junit.Test

class TripModeScreenTest {
    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun tripModeDisplaysGlanceableStopsAndDestination() {
        composeRule.setContent {
            TripModeScreen(
                state = TripProgressState(
                    isActive = true,
                    destinationName = "Swargate",
                    currentStationName = "District Court",
                    stopsRemaining = 2,
                    etaMinutes = 5,
                    gpsReliable = false,
                ),
                onConfirmBoarded = {},
                onAdvanceStop = {},
                onStopTrip = {},
            )
        }
        composeRule.onNodeWithText("Swargate").assertIsDisplayed()
        composeRule.onNodeWithText("2 stops left • 5 min").assertIsDisplayed()
        composeRule.onNodeWithText("Underground: Timetable Mode").assertIsDisplayed()
    }
}
