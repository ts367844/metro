package com.metrovoice.pune.data

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase

@Entity(tableName = "offline_bundles")
data class OfflineBundleEntity(
    @PrimaryKey val id: String = "active",
    val version: String,
    val checksum: String,
    val payloadJson: String,
    val updatedAtMs: Long,
)

@Entity(tableName = "saved_places")
data class SavedPlaceEntity(
    @PrimaryKey val id: String,
    val label: String,
    val stationId: String,
    val stationName: String,
)

@Dao
interface MetroDao {
    @Query("SELECT * FROM offline_bundles WHERE id = 'active' LIMIT 1")
    suspend fun getActiveBundle(): OfflineBundleEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveBundle(entity: OfflineBundleEntity)

    @Query("SELECT * FROM saved_places")
    suspend fun getSavedPlaces(): List<SavedPlaceEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSavedPlace(place: SavedPlaceEntity)
}

@Database(entities = [OfflineBundleEntity::class, SavedPlaceEntity::class], version = 1, exportSchema = false)
abstract class MetroDatabase : RoomDatabase() {
    abstract fun metroDao(): MetroDao
}
