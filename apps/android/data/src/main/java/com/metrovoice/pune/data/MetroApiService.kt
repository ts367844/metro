package com.metrovoice.pune.data

import com.metrovoice.pune.domain.OfflineBundleModel
import kotlinx.serialization.Serializable
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

@Serializable
data class StaticVersionResponse(val version: String, val checksum: String, val generated_at: String)

@Serializable
data class VoiceIntentPayload(val text: String, val locale: String)

@Serializable
data class VoiceIntentResponse(
    val intent: String,
    val origin_station_id: String? = null,
    val destination_station_id: String? = null,
    val station_id: String? = null,
    val confidence: Double = 0.0,
    val needs_confirmation: Boolean = false,
)

interface MetroApiService {
    @GET("static/version")
    suspend fun getStaticVersion(): StaticVersionResponse

    @GET("static/bundle")
    suspend fun getStaticBundle(): OfflineBundleModel

    @POST("voice/intent")
    suspend fun resolveVoiceIntent(@Body payload: VoiceIntentPayload): VoiceIntentResponse
}
