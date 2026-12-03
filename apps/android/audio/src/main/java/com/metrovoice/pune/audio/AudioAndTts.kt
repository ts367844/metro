package com.metrovoice.pune.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.audiofx.Equalizer
import android.speech.tts.TextToSpeech
import java.util.Locale

class AudioFocusManager(context: Context) {
    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var focusRequest: AudioFocusRequest? = null

    fun requestDuckingFocus(): Boolean {
        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()
        val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(attrs)
            .setOnAudioFocusChangeListener { }
            .build()
        focusRequest = req
        return audioManager.requestAudioFocus(req) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
    }

    fun abandonFocus() {
        focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
        focusRequest = null
    }
}

class TtsPlayer(
    context: Context,
    private val focusManager: AudioFocusManager,
) : TextToSpeech.OnInitListener {
    private var tts: TextToSpeech? = TextToSpeech(context, this)
    private var ready = false
    private var lastSpoken: String = ""
    private var lastLocale: String = "en"
    private var speechRate: Float = 1.0f

    override fun onInit(status: Int) {
        ready = (status == TextToSpeech.SUCCESS)
    }

    fun setSpeed(rate: Float) {
        speechRate = rate.coerceIn(0.5f, 2.0f)
        tts?.setSpeechRate(speechRate)
    }

    /**
     * Speaks text in EN/MR/HI. If Marathi voice is missing on device, falls back to Hindi or English
     * and returns a notice string for UI/voice feedback.
     */
    fun speak(text: String, languageCode: String, boneConductionEq: Boolean = false): String? {
        if (!ready) return null
        lastSpoken = text
        lastLocale = languageCode
        val targetLocale = when (languageCode) {
            "mr" -> Locale("mr", "IN")
            "hi" -> Locale("hi", "IN")
            else -> Locale("en", "IN")
        }
        var fallbackNotice: String? = null
        val availability = tts?.isLanguageAvailable(targetLocale) ?: TextToSpeech.LANG_NOT_SUPPORTED
        if (availability < TextToSpeech.LANG_AVAILABLE && languageCode == "mr") {
            val hiAvail = tts?.isLanguageAvailable(Locale("hi", "IN")) ?: TextToSpeech.LANG_NOT_SUPPORTED
            val fallback = if (hiAvail >= TextToSpeech.LANG_AVAILABLE) Locale("hi", "IN") else Locale("en", "IN")
            tts?.language = fallback
            fallbackNotice = "Marathi TTS voice unavailable; using ${fallback.displayLanguage}."
        } else {
            tts?.language = targetLocale
        }

        if (boneConductionEq) {
            runCatching {
                val eq = Equalizer(0, 0)
                eq.enabled = true
                // Boost mid-frequencies (~1-3 kHz) for bone-conduction clarity
                val bands = eq.numberOfBands
                if (bands >= 3) eq.setBandLevel((bands / 2).toShort(), 300)
            }
        }

        focusManager.requestDuckingFocus()
        tts?.setSpeechRate(speechRate)
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "metrovoice_utterance")
        return fallbackNotice
    }

    fun repeatLast() {
        if (lastSpoken.isNotEmpty()) speak(lastSpoken, lastLocale)
    }

    fun shutdown() {
        focusManager.abandonFocus()
        tts?.shutdown()
    }
}
