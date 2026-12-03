package com.metrovoice.pune.speech

interface WakeWordDetector {
    fun start(onWakeWordDetected: () -> Unit)
    fun stop()
}

/**
 * Optional on-device "Hey Metro" wake-word detector (Porcupine / openWakeWord hook).
 * Off by default to preserve battery and avoid continuous microphone activation.
 */
class OnDeviceWakeWordDetector : WakeWordDetector {
    private var running = false

    override fun start(onWakeWordDetected: () -> Unit) {
        running = true
    }

    override fun stop() {
        running = false
    }
}
