package com.chillfm.radio.data

import android.content.Context
import android.content.SharedPreferences
import com.chillfm.radio.model.AppSettings
import com.chillfm.radio.model.CountryItem
import com.chillfm.radio.model.PlaybackSnapshot
import com.chillfm.radio.model.RadioStation
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class LocalStore(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        isLenient = true
    }

    fun getSettings(): AppSettings {
        val raw = prefs.getString(KEY_SETTINGS, null) ?: return AppSettings()
        return runCatching { json.decodeFromString<AppSettings>(raw) }.getOrDefault(AppSettings())
    }

    fun saveSettings(settings: AppSettings) {
        prefs.edit().putString(KEY_SETTINGS, json.encodeToString(settings)).apply()
    }

    fun getFavorites(): List<RadioStation> = readStationList(KEY_FAVORITES)

    fun saveFavorites(list: List<RadioStation>) {
        prefs.edit().putString(KEY_FAVORITES, json.encodeToString(list.take(200))).apply()
    }

    fun getRecents(): List<RadioStation> = readStationList(KEY_RECENTS)

    fun saveRecents(list: List<RadioStation>) {
        prefs.edit().putString(KEY_RECENTS, json.encodeToString(list.take(25))).apply()
    }

    fun getCustomStations(): List<RadioStation> = readStationList(KEY_CUSTOM)

    fun saveCustomStations(list: List<RadioStation>) {
        prefs.edit().putString(KEY_CUSTOM, json.encodeToString(list.take(50))).apply()
    }

    fun getLastStation(): RadioStation? {
        val raw = prefs.getString(KEY_LAST_STATION, null) ?: return null
        return runCatching { json.decodeFromString<RadioStation>(raw) }.getOrNull()
    }

    fun saveLastStation(station: RadioStation) {
        prefs.edit().putString(KEY_LAST_STATION, json.encodeToString(station)).apply()
    }

    fun getPlaybackSnapshot(): PlaybackSnapshot {
        val raw = prefs.getString(KEY_SNAPSHOT, null) ?: return PlaybackSnapshot()
        return runCatching { json.decodeFromString<PlaybackSnapshot>(raw) }.getOrDefault(PlaybackSnapshot())
    }

    fun savePlaybackSnapshot(snapshot: PlaybackSnapshot) {
        prefs.edit().putString(KEY_SNAPSHOT, json.encodeToString(snapshot)).apply()
    }

    // Disk cache for Countries (24h TTL) -> minimizes cellular API calls
    fun getCachedCountries(): List<CountryItem>? {
        val ts = prefs.getLong(KEY_COUNTRIES_TS, 0L)
        if (System.currentTimeMillis() - ts > COUNTRIES_TTL_MS) return null
        val raw = prefs.getString(KEY_COUNTRIES, null) ?: return null
        return runCatching { json.decodeFromString<List<CountryItem>>(raw) }.getOrNull()
    }

    fun saveCachedCountries(list: List<CountryItem>) {
        prefs.edit()
            .putString(KEY_COUNTRIES, json.encodeToString(list))
            .putLong(KEY_COUNTRIES_TS, System.currentTimeMillis())
            .apply()
    }

    // Disk cache for station queries (15m TTL)
    fun getCachedQuery(cacheKey: String): List<RadioStation>? {
        val ts = prefs.getLong("${KEY_QUERY_TS_PREFIX}$cacheKey", 0L)
        if (System.currentTimeMillis() - ts > QUERY_TTL_MS) return null
        val raw = prefs.getString("${KEY_QUERY_PREFIX}$cacheKey", null) ?: return null
        return runCatching { json.decodeFromString<List<RadioStation>>(raw) }.getOrNull()
    }

    fun saveCachedQuery(cacheKey: String, stations: List<RadioStation>) {
        prefs.edit()
            .putString("${KEY_QUERY_PREFIX}$cacheKey", json.encodeToString(stations))
            .putLong("${KEY_QUERY_TS_PREFIX}$cacheKey", System.currentTimeMillis())
            .apply()
    }

    fun getTotalSavedKb(): Long = prefs.getLong(KEY_TOTAL_KB, 0L)

    fun addSessionKb(deltaKb: Long) {
        if (deltaKb <= 0L) return
        val next = getTotalSavedKb() + deltaKb
        prefs.edit().putLong(KEY_TOTAL_KB, next).apply()
    }

    fun resetDataCounter() {
        prefs.edit().putLong(KEY_TOTAL_KB, 0L).apply()
    }

    private fun readStationList(key: String): List<RadioStation> {
        val raw = prefs.getString(key, null) ?: return emptyList()
        return runCatching { json.decodeFromString<List<RadioStation>>(raw) }.getOrDefault(emptyList())
    }

    companion object {
        private const val PREFS_NAME = "chill_fm_android_store_v1"
        private const val KEY_SETTINGS = "settings_v1"
        private const val KEY_FAVORITES = "favorites_v1"
        private const val KEY_RECENTS = "recents_v1"
        private const val KEY_CUSTOM = "custom_v1"
        private const val KEY_LAST_STATION = "last_station_v1"
        private const val KEY_SNAPSHOT = "playback_snapshot_v1"
        private const val KEY_COUNTRIES = "countries_cache_v1"
        private const val KEY_COUNTRIES_TS = "countries_cache_ts_v1"
        private const val KEY_QUERY_PREFIX = "q_cache_"
        private const val KEY_QUERY_TS_PREFIX = "q_ts_"
        private const val KEY_TOTAL_KB = "data_kb_used_v1"

        private const val COUNTRIES_TTL_MS = 24L * 60 * 60 * 1000
        private const val QUERY_TTL_MS = 15L * 60 * 1000
    }
}
