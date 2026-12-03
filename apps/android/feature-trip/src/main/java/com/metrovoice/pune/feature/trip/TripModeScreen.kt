package com.metrovoice.pune.feature.trip

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.metrovoice.pune.domain.TripProgressState

@Composable
fun TripModeScreen(
    state: TripProgressState,
    onConfirmBoarded: () -> Unit,
    onAdvanceStop: () -> Unit,
    onStopTrip: () -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp, Alignment.CenterVertically),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("DESTINATION", style = MaterialTheme.typography.labelLarge)
        Text(
            text = state.destinationName.ifEmpty { "No Active Trip" },
            fontSize = 32.sp,
            fontWeight = FontWeight.Bold,
        )
        Text(
            text = "${state.stopsRemaining} stops left • ${state.etaMinutes} min",
            fontSize = 24.sp,
            fontWeight = FontWeight.SemiBold,
        )
        Text(
            text = if (state.gpsReliable) "GPS + Timetable" else "Underground: Timetable Mode",
            style = MaterialTheme.typography.bodyMedium,
        )
        state.announcementText?.let {
            Card(modifier = Modifier.fillMaxWidth()) {
                Text(it, modifier = Modifier.padding(16.dp), style = MaterialTheme.typography.titleMedium)
            }
        }
        Button(onClick = onConfirmBoarded, modifier = Modifier.fillMaxWidth().height(60.dp)) {
            Text("I Boarded")
        }
        OutlinedButton(onClick = onAdvanceStop, modifier = Modifier.fillMaxWidth().height(56.dp)) {
            Text("Next Stop")
        }
        TextButton(onClick = onStopTrip) { Text("End Trip") }
    }
}
