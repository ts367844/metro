package com.metrovoice.pune.core

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "metrovoice_prefs")

data class UserAudioSettings(
    val language: String = "en",
    val voiceSpeed: Float = 1.0f,
    val micSensitivity: Float = 0.6f,
    val wakeWordEnabled: Boolean = false,
    val boneConductionEq: Boolean = false,
    val vibrationOnly: Boolean = false,
    val dpdpConsentAccepted: Boolean = false,
    val offlineBundleVersion: String = "0.0.0",
)

class AppPreferencesRepository(private val context: Context) {
    private object Keys {
        val LANG = stringPreferencesKey("language")
        val VOICE_SPEED = floatPreferencesKey("voice_speed")
        val MIC_SENSITIVITY = floatPreferencesKey("mic_sensitivity")
        val WAKE_WORD = booleanPreferencesKey("wake_word_enabled")
        val BONE_EQ = booleanPreferencesKey("bone_conduction_eq")
        val VIBRATION_ONLY = booleanPreferencesKey("vibration_only")
        val DPDP_CONSENT = booleanPreferencesKey("dpdp_consent_accepted")
        val BUNDLE_VERSION = stringPreferencesKey("offline_bundle_version")
    }

    val settingsFlow: Flow<UserAudioSettings> = context.dataStore.data.map { prefs ->
        UserAudioSettings(
            language = prefs[Keys.LANG] ?: "en",
            voiceSpeed = prefs[Keys.VOICE_SPEED] ?: 1.0f,
            micSensitivity = prefs[Keys.MIC_SENSITIVITY] ?: 0.6f,
            wakeWordEnabled = prefs[Keys.WAKE_WORD] ?: false,
            boneConductionEq = prefs[Keys.BONE_EQ] ?: false,
            vibrationOnly = prefs[Keys.VIBRATION_ONLY] ?: false,
            dpdpConsentAccepted = prefs[Keys.DPDP_CONSENT] ?: false,
            offlineBundleVersion = prefs[Keys.BUNDLE_VERSION] ?: "0.0.0",
        )
    }

    suspend fun updateLanguage(lang: String) {
        context.dataStore.edit { it[Keys.LANG] = lang }
    }

    suspend fun updateVoiceSpeed(speed: Float) {
        context.dataStore.edit { it[Keys.VOICE_SPEED] = speed.coerceIn(0.5f, 2.0f) }
    }

    suspend fun updateWakeWord(enabled: Boolean) {
        context.dataStore.edit { it[Keys.WAKE_WORD] = enabled }
    }

    suspend fun updateBoneConductionEq(enabled: Boolean) {
        context.dataStore.edit { it[Keys.BONE_EQ] = enabled }
    }

    suspend fun updateVibrationOnly(enabled: Boolean) {
        context.dataStore.edit { it[Keys.VIBRATION_ONLY] = enabled }
    }

    suspend fun acceptDpdpConsent() {
        context.dataStore.edit { it[Keys.DPDP_CONSENT] = true }
    }

    suspend fun setBundleVersion(version: String) {
        context.dataStore.edit { it[Keys.BUNDLE_VERSION] = version }
    }
}
