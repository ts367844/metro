package com.metrovoice.pune

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.room.Room
import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import com.metrovoice.pune.audio.AudioFocusManager
import com.metrovoice.pune.audio.TtsPlayer
import com.metrovoice.pune.audio.VoiceAssistantManager
import com.metrovoice.pune.core.AppPreferencesRepository
import com.metrovoice.pune.core.UserAudioSettings
import com.metrovoice.pune.data.MetroApiService
import com.metrovoice.pune.data.MetroDatabase
import com.metrovoice.pune.data.OfflineBundleRepository
import com.metrovoice.pune.domain.TripTracker
import com.metrovoice.pune.feature.alerts.AlertUiItem
import com.metrovoice.pune.feature.alerts.AlertsScreen
import com.metrovoice.pune.feature.assistant.VoiceHomeScreen
import com.metrovoice.pune.feature.map.MetroMapScreen
import com.metrovoice.pune.feature.route.RouteResultScreen
import com.metrovoice.pune.feature.settings.SettingsScreen
import com.metrovoice.pune.feature.trip.TripModeScreen
import com.metrovoice.pune.speech.SystemSpeechEngine
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import retrofit2.Retrofit

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefsRepo = AppPreferencesRepository(applicationContext)
        val db = Room.databaseBuilder(applicationContext, MetroDatabase::class.java, "metrovoice.db").build()
        val json = Json { ignoreUnknownKeys = true }
        val api = Retrofit.Builder()
            .baseUrl("https://api.metrovoice-pune.local/api/v1/")
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(MetroApiService::class.java)
        val bundleRepo = OfflineBundleRepository(db.metroDao(), api, prefsRepo, json)
        val ttsPlayer = TtsPlayer(applicationContext, AudioFocusManager(applicationContext))
        val speechEngine = SystemSpeechEngine(applicationContext)
        val voiceManager = VoiceAssistantManager(speechEngine, ttsPlayer, bundleRepo, api, prefsRepo)
        val tripTracker = TripTracker()

        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                val scope = rememberCoroutineScope()
                val settings by prefsRepo.settingsFlow.collectAsState(initial = UserAudioSettings())
                val voiceState by voiceManager.uiState.collectAsState()
                val tripState by tripTracker.state.collectAsState()
                var currentTab by remember { mutableStateOf("voice") }

                val permissionLauncher = rememberLauncherForActivityResult(
                    ActivityResultContracts.RequestMultiplePermissions()
                ) { scope.launch { prefsRepo.acceptDpdpConsent() } }

                if (!settings.dpdpConsentAccepted) {
                    Column(modifier = Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Text("Welcome to MetroVoice Pune", style = MaterialTheme.typography.headlineMedium)
                        Text("Hands-free voice assistant for Pune Metro. Audio is processed on-device; no raw audio is recorded or uploaded. Location is used only for nearest-station & trip guidance (DPDP Act compliant).")
                        Button(onClick = {
                            val perms = buildList {
                                add(Manifest.permission.RECORD_AUDIO)
                                add(Manifest.permission.ACCESS_COARSE_LOCATION)
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    add(Manifest.permission.POST_NOTIFICATIONS)
                                }
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                                    add(Manifest.permission.BLUETOOTH_CONNECT)
                                }
                            }.toTypedArray()
                            permissionLauncher.launch(perms)
                        }) {
                            Text("Accept & Grant Permissions")
                        }
                    }
                } else {
                    Scaffold(
                        bottomBar = {
                            NavigationBar {
                                listOf("voice" to "Voice", "route" to "Route", "trip" to "Trip", "alerts" to "Alerts", "settings" to "Settings")
                                    .forEach { (id, label) ->
                                        NavigationBarItem(
                                            selected = currentTab == id,
                                            onClick = { currentTab = id },
                                            icon = { Text(label.take(1)) },
                                            label = { Text(label) },
                                        )
                                    }
                            }
                        }
                    ) { padding ->
                        Box(modifier = Modifier.padding(padding)) {
                            when (currentTab) {
                                "voice" -> VoiceHomeScreen(
                                    state = voiceState,
                                    onTapToTalk = { scope.launch { voiceManager.triggerVoiceQuery() } },
                                    onSubmitText = { q -> scope.launch { voiceManager.processTextQuery(q, isOnDevice = false) } },
                                    onOpenTripMode = {
                                        voiceState.lastRoute?.let { r ->
                                            scope.launch {
                                                val stations = bundleRepo.getBundle()?.stations.orEmpty()
                                                tripTracker.startTrip(r, stations)
                                                currentTab = "trip"
                                            }
                                        }
                                    },
                                    onDialHelpline = {
                                        startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:18002705501")))
                                    },
                                )
                                "route" -> RouteResultScreen(
                                    route = voiceState.lastRoute,
                                    onStartTrip = { r ->
                                        scope.launch {
                                            val stations = bundleRepo.getBundle()?.stations.orEmpty()
                                            tripTracker.startTrip(r, stations)
                                            currentTab = "trip"
                                        }
                                    },
                                )
                                "trip" -> TripModeScreen(
                                    state = tripState,
                                    onConfirmBoarded = { tripTracker.confirmBoarded() },
                                    onAdvanceStop = { tripTracker.advanceStop(gpsAvailable = false) },
                                    onStopTrip = { tripTracker.stopTrip() },
                                )
                                "alerts" -> AlertsScreen(
                                    alerts = listOf(
                                        AlertUiItem("1", "Normal Service", "Purple, Aqua & Line 3 running on schedule.", "info")
                                    )
                                )
                                "settings" -> SettingsScreen(
                                    settings = settings,
                                    onLanguageChange = { scope.launch { prefsRepo.updateLanguage(it) } },
                                    onSpeedChange = { scope.launch { prefsRepo.updateVoiceSpeed(it) } },
                                    onWakeWordToggle = { scope.launch { prefsRepo.updateWakeWord(it) } },
                                    onBoneEqToggle = { scope.launch { prefsRepo.updateBoneConductionEq(it) } },
                                    onVibrationOnlyToggle = { scope.launch { prefsRepo.updateVibrationOnly(it) } },
                                    onSyncOfflineNow = { scope.launch { bundleRepo.syncIfNeeded() } },
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
