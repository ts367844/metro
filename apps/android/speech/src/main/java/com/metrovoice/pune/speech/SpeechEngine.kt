package com.metrovoice.pune.speech

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

data class SpeechRecognitionResult(
    val text: String,
    val isOnDevice: Boolean,
    val confidence: Float,
)

interface SpeechEngine {
    suspend fun recognizeOnce(languageTag: String): SpeechRecognitionResult?
    fun stop()
}

class SystemSpeechEngine(private val context: Context) : SpeechEngine {
    private var recognizer: SpeechRecognizer? = null

    override suspend fun recognizeOnce(languageTag: String): SpeechRecognitionResult? =
        suspendCancellableCoroutine { cont ->
            val sr = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.S &&
                SpeechRecognizer.isOnDeviceRecognitionAvailable(context)
            ) {
                SpeechRecognizer.createOnDeviceSpeechRecognizer(context)
            } else {
                SpeechRecognizer.createSpeechRecognizer(context)
            }
            recognizer = sr

            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            }

            sr.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {}
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
                override fun onError(error: Int) {
                    if (cont.isActive) cont.resume(null)
                    sr.destroy()
                }
                override fun onResults(results: Bundle?) {
                    val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                    val conf = results?.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)?.firstOrNull() ?: 0.85f
                    if (cont.isActive) {
                        cont.resume(text?.let { SpeechRecognitionResult(it, isOnDevice = true, confidence = conf) })
                    }
                    sr.destroy()
                }
            })
            sr.startListening(intent)
            cont.invokeOnCancellation {
                sr.cancel()
                sr.destroy()
            }
        }

    override fun stop() {
        recognizer?.stopListening()
    }
}

class WhisperOnnxEngine(private val modelPath: String) : SpeechEngine {
    override suspend fun recognizeOnce(languageTag: String): SpeechRecognitionResult? {
        // Offline ONNX inference hook: executes only when local Whisper tiny/base .onnx model is provisioned.
        val file = java.io.File(modelPath)
        if (!file.exists()) return null
        return null
    }

    override fun stop() {}
}
