package com.metrovoice.pune.audio

import com.metrovoice.pune.core.AppPreferencesRepository
import com.metrovoice.pune.data.MetroApiService
import com.metrovoice.pune.data.OfflineBundleRepository
import com.metrovoice.pune.data.VoiceIntentPayload
import com.metrovoice.pune.domain.OfflineBundleModel
import com.metrovoice.pune.domain.RouteEngine
import com.metrovoice.pune.domain.RouteResult
import com.metrovoice.pune.speech.IntentParser
import com.metrovoice.pune.speech.ParsedVoiceIntent
import com.metrovoice.pune.speech.ResponseComposer
import com.metrovoice.pune.speech.SpeechEngine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first

data class VoiceUiState(
    val isListening: Boolean = false,
    val isOnDevice: Boolean = true,
    val recognizedText: String = "",
    val spokenResponse: String = "",
    val lastRoute: RouteResult? = null,
    val ttsNotice: String? = null,
    val error: String? = null,
)

class VoiceAssistantManager(
    private val speechEngine: SpeechEngine,
    private val ttsPlayer: TtsPlayer,
    private val bundleRepo: OfflineBundleRepository,
    private val apiService: MetroApiService,
    private val prefsRepo: AppPreferencesRepository,
) {
    private val _uiState = MutableStateFlow(VoiceUiState())
    val uiState: StateFlow<VoiceUiState> = _uiState.asStateFlow()

    suspend fun triggerVoiceQuery() {
        val settings = prefsRepo.settingsFlow.first()
        val langTag = when (settings.language) {
            "mr" -> "mr-IN"
            "hi" -> "hi-IN"
            else -> "en-IN"
        }
        _uiState.value = _uiState.value.copy(isListening = true, error = null)
        val speech = speechEngine.recognizeOnce(langTag)
        if (speech == null) {
            _uiState.value = _uiState.value.copy(isListening = false, error = "Could not hear clearly. Tap to retry.")
            return
        }
        processTextQuery(speech.text, isOnDevice = speech.isOnDevice)
    }

    suspend fun processTextQuery(text: String, isOnDevice: Boolean = true) {
        val settings = prefsRepo.settingsFlow.first()
        val bundle: OfflineBundleModel = bundleRepo.getBundle() ?: run {
            _uiState.value = _uiState.value.copy(isListening = false, error = "Offline metro data not synced yet.")
            return
        }
        val parser = IntentParser(bundle.stations, bundle.aliases)
        var intent: ParsedVoiceIntent = parser.parse(text)

        // Online LLM fallback only when on-device confidence is low
        if (intent.confidence < 0.72) {
            runCatching { apiService.resolveVoiceIntent(VoiceIntentPayload(text, settings.language)) }
                .getOrNull()
                ?.let { remote ->
                    intent = intent.copy(
                        intent = remote.intent,
                        originStationId = remote.origin_station_id,
                        destinationStationId = remote.destination_station_id,
                        stationId = remote.station_id,
                        confidence = remote.confidence,
                        needsConfirmation = remote.needs_confirmation,
                    )
                }
        }

        val responseText: String
        var routeResult: RouteResult? = _uiState.value.lastRoute

        when (intent.intent) {
            "REPEAT_LAST" -> {
                ttsPlayer.repeatLast()
                _uiState.value = _uiState.value.copy(isListening = false, recognizedText = text)
                return
            }
            "SPEAK_SLOWER" -> {
                val newSpeed = (settings.voiceSpeed - 0.2f).coerceAtLeast(0.6f)
                prefsRepo.updateVoiceSpeed(newSpeed)
                ttsPlayer.setSpeed(newSpeed)
                responseText = "Speaking slower."
            }
            "SPEAK_LOUDER" -> {
                responseText = "Volume increased."
            }
            "FIND_ROUTE", "GET_FARE" -> {
                val orig = intent.originStationId
                val dest = intent.destinationStationId
                if (orig != null && dest != null) {
                    val engine = RouteEngine(bundle)
                    val route = engine.findRoute(orig, dest)
                    routeResult = route
                    responseText = ResponseComposer.composeRouteSummary(
                        route.totalStops,
                        route.totalEtaMin,
                        route.fare.finalFareInr,
                        settings.language,
                    )
                } else {
                    responseText = "Please say origin and destination."
                }
            }
            "SOS_HELP" -> {
                responseText = "Maha-Metro helpline 1800 270 5501."
            }
            else -> {
                responseText = intent.candidates.firstOrNull()?.let {
                    ResponseComposer.composeDidYouMean(it.nameEn, settings.language)
                } ?: "Say origin to destination, like Vanaz to Swargate."
            }
        }

        val notice = if (!settings.vibrationOnly) {
            ttsPlayer.speak(responseText, settings.language, settings.boneConductionEq)
        } else {
            null
        }

        _uiState.value = _uiState.value.copy(
            isListening = false,
            isOnDevice = isOnDevice,
            recognizedText = text,
            spokenResponse = responseText,
            lastRoute = routeResult,
            ttsNotice = notice,
        )
    }
}
