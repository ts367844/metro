package com.metrovoice.pune.feature.settings

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.metrovoice.pune.core.UserAudioSettings

@Composable
fun SettingsScreen(
    settings: UserAudioSettings,
    onLanguageChange: (String) -> Unit,
    onSpeedChange: (Float) -> Unit,
    onWakeWordToggle: (Boolean) -> Unit,
    onBoneEqToggle: (Boolean) -> Unit,
    onVibrationOnlyToggle: (Boolean) -> Unit,
    onSyncOfflineNow: () -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text("Language", style = MaterialTheme.typography.titleMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("en" to "English", "mr" to "मराठी", "hi" to "हिन्दी").forEach { (code, label) ->
                FilterChip(
                    selected = settings.language == code,
                    onClick = { onLanguageChange(code) },
                    label = { Text(label) },
                )
            }
        }

        Text("Voice Speed (${String.format("%.1fx", settings.voiceSpeed)})")
        Slider(value = settings.voiceSpeed, onValueChange = onSpeedChange, valueRange = 0.6f..1.8f)

        SettingSwitchRow(
            title = "Wake word 'Hey Metro' (Off by default)",
            subtitle = "Runs on-device only. Uses extra battery while enabled; no raw audio is recorded or uploaded.",
            checked = settings.wakeWordEnabled,
            onCheckedChange = onWakeWordToggle,
        )
        SettingSwitchRow(
            title = "Bone-conduction Mono & Mid-EQ",
            subtitle = "Boosts mid-frequencies for noisy coaches.",
            checked = settings.boneConductionEq,
            onCheckedChange = onBoneEqToggle,
        )
        SettingSwitchRow(
            title = "Vibration-only Mode",
            subtitle = "Mutes spoken TTS responses.",
            checked = settings.vibrationOnly,
            onCheckedChange = onVibrationOnlyToggle,
        )

        Button(onClick = onSyncOfflineNow, modifier = Modifier.fillMaxWidth()) {
            Text("Sync Offline Bundle (v${settings.offlineBundleVersion})")
        }
    }
}

@Composable
private fun SettingSwitchRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
) {
    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            Text(subtitle, style = MaterialTheme.typography.bodySmall)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
