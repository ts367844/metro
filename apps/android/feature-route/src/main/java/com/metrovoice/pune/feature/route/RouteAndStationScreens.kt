package com.metrovoice.pune.feature.route

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.metrovoice.pune.domain.RouteResult
import com.metrovoice.pune.domain.StationModel

@Composable
fun RouteResultScreen(route: RouteResult?, onStartTrip: (RouteResult) -> Unit) {
    if (route == null) {
        Box(modifier = Modifier.fillMaxSize().padding(20.dp)) {
            Text("Search or speak a route to view segments, interchanges, and fare.")
        }
        return
    }
    LazyColumn(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Total ETA: ${route.totalEtaMin} min • ${route.totalStops} stops", style = MaterialTheme.typography.titleLarge)
                    Text("Fare: ₹${route.fare.finalFareInr} (${route.fare.riderType}) • ${route.totalDistanceKm} km")
                    Text("Source: ${route.fare.sourceUrl}", style = MaterialTheme.typography.bodySmall)
                    Spacer(Modifier.height(8.dp))
                    Button(onClick = { onStartTrip(route) }) { Text("Start Trip Mode") }
                }
            }
        }
        items(route.segments) { seg ->
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text("${seg.lineNameEn} (${seg.direction})", style = MaterialTheme.typography.titleMedium)
                    Text("${seg.fromStationName} → ${seg.toStationName} (${seg.stopsCount} stops, ${seg.travelTimeMin} min)")
                    seg.platform?.let { Text("Platform: $it") }
                }
            }
        }
    }
}

@Composable
fun StationDetailScreen(station: StationModel) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(station.name_en, style = MaterialTheme.typography.headlineSmall)
        Text("${station.name_mr} • ${station.name_hi}")
        Text("Level: ${station.level} • Status: ${station.status}")
        Text("Gates & Exits:", style = MaterialTheme.typography.titleMedium)
        station.gates.forEach { g -> Text("• ${g.id}: ${g.direction}") }
    }
}
