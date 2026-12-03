package com.metrovoice.pune.data

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.metrovoice.pune.core.AppPreferencesRepository
import com.metrovoice.pune.domain.OfflineBundleModel
import kotlinx.coroutines.flow.first
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class OfflineBundleRepository(
    private val dao: MetroDao,
    private val api: MetroApiService,
    private val prefs: AppPreferencesRepository,
    private val json: Json = Json { ignoreUnknownKeys = true },
) {
    suspend fun getBundle(): OfflineBundleModel? {
        val cached = dao.getActiveBundle()
        if (cached != null) {
            return runCatching { json.decodeFromString<OfflineBundleModel>(cached.payloadJson) }.getOrNull()
        }
        return syncIfNeeded()
    }

    suspend fun syncIfNeeded(): OfflineBundleModel? {
        return runCatching {
            val remoteVersion = api.getStaticVersion()
            val localVersion = prefs.settingsFlow.first().offlineBundleVersion
            if (remoteVersion.version == localVersion) {
                val existing = dao.getActiveBundle()
                if (existing != null) {
                    return@runCatching json.decodeFromString<OfflineBundleModel>(existing.payloadJson)
                }
            }
            val bundle = api.getStaticBundle()
            dao.saveBundle(
                OfflineBundleEntity(
                    id = "active",
                    version = bundle.version,
                    checksum = bundle.checksum,
                    payloadJson = json.encodeToString(bundle),
                    updatedAtMs = System.currentTimeMillis(),
                )
            )
            prefs.setBundleVersion(bundle.version)
            bundle
        }.getOrNull()
    }
}

class SyncWorker(
    appContext: Context,
    params: WorkerParameters,
    private val repo: OfflineBundleRepository,
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        return if (repo.syncIfNeeded() != null) Result.success() else Result.retry()
    }
}
