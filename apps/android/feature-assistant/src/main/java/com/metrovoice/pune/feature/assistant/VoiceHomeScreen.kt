package com.metrovoice.pune.feature.assistant

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.metrovoice.pune.audio.VoiceUiState

@Composable
fun VoiceHomeScreen(
    state: VoiceUiState,
    onTapToTalk: () -> Unit,
    onSubmitText: (String) -> Unit,
    onOpenTripMode: () -> Unit,
    onDialHelpline: () -> Unit,
) {
    var manualInput by remember(state.recognizedText) { mutableStateOf(state.recognizedText) }

    Column(
        modifier = Modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        AssistChip(
            onClick = {},
            label = { Text(if (state.isOnDevice) "On-device recognition" else "Cloud NLU fallback") },
        )

        Button(
            onClick = onTapToTalk,
            modifier = Modifier
                .fillMaxWidth()
                .height(84.dp)
                .semantics { contentDescription = "Tap to talk to MetroVoice" },
        ) {
            Text(if (state.isListening) "Listening..." else "Tap to Talk (or Earbud Button)")
        }

        OutlinedTextField(
            value = manualInput,
            onValueChange = { manualInput = it },
            label = { Text("Recognized / Manual Query") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
        )

        Button(onClick = { onSubmitText(manualInput) }, modifier = Modifier.fillMaxWidth()) {
            Text("Run Query")
        }

        if (state.spokenResponse.isNotEmpty()) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(state.spokenResponse, style = MaterialTheme.typography.titleMedium)
                    state.ttsNotice?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                    state.lastRoute?.let { route ->
                        Text("Stops: ${route.totalStops} | ETA: ${route.totalEtaMin} min | Fare: ₹${route.fare.finalFareInr}")
                        Button(onClick = onOpenTripMode) { Text("Start Trip Mode") }
                    }
                }
            }
        }

        OutlinedButton(onClick = onDialHelpline, modifier = Modifier.fillMaxWidth()) {
            Text("SOS / Maha-Metro Helpline (1800-270-5501)")
        }
    }
}
