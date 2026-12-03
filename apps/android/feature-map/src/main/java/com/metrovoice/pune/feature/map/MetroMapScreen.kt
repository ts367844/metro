package com.metrovoice.pune.feature.map

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.metrovoice.pune.domain.MetroLineModel
import com.metrovoice.pune.domain.StationModel

@Composable
fun MetroMapScreen(
    lines: List<MetroLineModel>,
    stations: List<StationModel>,
    onSelectStation: (StationModel) -> Unit,
) {
    var showSchematic by remember { mutableStateOf(true) }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = showSchematic, onClick = { showSchematic = true }, label = { Text("Schematic") })
            FilterChip(selected = !showSchematic, onClick = { showSchematic = false }, label = { Text("MapLibre PMTiles") })
        }

        if (!showSchematic) {
            Card(modifier = Modifier.fillMaxWidth().height(200.dp)) {
                Box(modifier = Modifier.fillMaxSize().padding(16.dp)) {
                    Text("MapLibre Offline Vector Tile View (PMTiles) — Pune Metro Corridors")
                }
            }
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(lines) { line ->
                AssistChip(onClick = {}, label = { Text("${line.name_en} (${line.status})") })
            }
            items(stations) { stn ->
                Card(onClick = { onSelectStation(stn) }, modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(stn.name_en, style = MaterialTheme.typography.titleMedium)
                        Text("${stn.level.uppercase()} • ${stn.status}${if (stn.is_interchange) " • INTERCHANGE" else ""}")
                    }
                }
            }
        }
    }
}
