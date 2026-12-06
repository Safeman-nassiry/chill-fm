package com.chillfm.radio.data

import android.content.Context
import android.net.ConnectivityManager
import com.chillfm.radio.model.CountryItem
import com.chillfm.radio.model.DataSaverMode
import com.chillfm.radio.model.RadioStation
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import okhttp3.Cache
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/**
 * Ultra-low-data Radio Browser API client:
 * - Multi-mirror HTTPS failover (de1, fi1, at1, nl1)
 * - Transparent OkHttp GZIP + 12 MB HTTP disk cache
 * - Local 24h Countries cache + 15m Station query cache
 * - Zero image/favicon downloads
 * - Compact result limits (40) sorted by DataSaverEngine
 */
class RadioRepository(
    private val context: Context,
    private val store: LocalStore
) {
    private val mirrors = listOf(
        "https://de1.api.radio-browser.info/json",
        "https://fi1.api.radio-browser.info/json",
        "https://at1.api.radio-browser.info/json",
        "https://nl1.api.radio-browser.info/json"
    )

    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        coerceInputValues = true
    }

    val httpClient: OkHttpClient = OkHttpClient.Builder()
        .cache(Cache(File(context.cacheDir, "chillfm_http_cache"), 12L * 1024 * 1024))
        .connectTimeout(8, TimeUnit.SECONDS)
        .readTimeout(10, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    fun isMeteredNetwork(): Boolean {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        return cm?.isActiveNetworkMetered == true
    }

    suspend fun getCountries(): List<CountryItem> = withContext(Dispatchers.IO) {
        store.getCachedCountries()?.let { if (it.isNotEmpty()) return@withContext it }

        val raw = fetchJson("/countries?order=stationcount&reverse=true&hidebroken=true")
            ?: return@withContext emptyList()
        val parsed = runCatching { json.decodeFromString<List<CountryItem>>(raw) }
            .getOrDefault(emptyList())
            .filter { it.name.isNotBlank() && it.stationCount >= 5 }
            .take(150)

        if (parsed.isNotEmpty()) {
            store.saveCachedCountries(parsed)
        }
        parsed
    }

    suspend fun getTopStations(
        mode: DataSaverMode,
        country: String? = null,
        limit: Int = 40
    ): List<RadioStation> = withContext(Dispatchers.IO) {
        val cacheKey = "top_${country.orEmpty().lowercase()}_${mode.id}"
        store.getCachedQuery(cacheKey)?.let { if (it.isNotEmpty()) return@withContext it }

        val path = if (country.isNullOrBlank()) {
            "/stations/topclick/$limit?hidebroken=true"
        } else {
            val enc = URLEncoder.encode(country, "UTF-8").replace("+", "%20")
            "/stations/bycountryexact/$enc?order=clickcount&reverse=true&hidebroken=true&limit=$limit"
        }

        val raw = fetchJson(path) ?: return@withContext emptyList()
        val stations = parseAndOptimize(raw, mode)
        if (stations.isNotEmpty()) store.saveCachedQuery(cacheKey, stations)
        stations
    }

    suspend fun getStationsByTag(
        tag: String,
        mode: DataSaverMode,
        country: String? = null,
        limit: Int = 40
    ): List<RadioStation> = withContext(Dispatchers.IO) {
        val cacheKey = "tag_${tag.lowercase()}_${country.orEmpty().lowercase()}_${mode.id}"
        store.getCachedQuery(cacheKey)?.let { if (it.isNotEmpty()) return@withContext it }

        val encTag = URLEncoder.encode(tag, "UTF-8").replace("+", "%20")
        val countryParam = if (!country.isNullOrBlank()) {
            "&countryExact=true&country=" + URLEncoder.encode(country, "UTF-8")
        } else ""

        val path = "/stations/search?tag=$encTag$countryParam&order=clickcount&reverse=true&hidebroken=true&limit=$limit"
        val raw = fetchJson(path) ?: return@withContext emptyList()
        val stations = parseAndOptimize(raw, mode)
        if (stations.isNotEmpty()) store.saveCachedQuery(cacheKey, stations)
        stations
    }

    suspend fun searchStations(
        query: String,
        mode: DataSaverMode,
        country: String? = null,
        lowDataOnly: Boolean = false,
        limit: Int = 40
    ): List<RadioStation> = withContext(Dispatchers.IO) {
        val clean = query.trim()
        if (clean.isEmpty()) return@withContext emptyList()

        val enc = URLEncoder.encode(clean, "UTF-8")
        val countryParam = if (!country.isNullOrBlank()) {
            "&countryExact=true&country=" + URLEncoder.encode(country, "UTF-8")
        } else ""
        val bitrateParam = if (lowDataOnly) "&bitrateMax=64" else ""

        val path = "/stations/search?name=$enc$countryParam$bitrateParam&order=clickcount&reverse=true&hidebroken=true&limit=$limit"
        val raw = fetchJson(path) ?: return@withContext emptyList()
        val optimized = parseAndOptimize(raw, mode)
        if (lowDataOnly) {
            optimized.filter { DataSaverEngine.isLowDataStream(it) }.ifEmpty { optimized }
        } else {
            optimized
        }
    }

    private fun parseAndOptimize(raw: String, mode: DataSaverMode): List<RadioStation> {
        val decoded = runCatching { json.decodeFromString<List<RadioStation>>(raw) }
            .getOrDefault(emptyList())
            .filter { station ->
                station.streamUrl.isNotBlank() &&
                    StreamSecurity.validateStreamUrl(station.streamUrl).isSuccess
            }
            .distinctBy { it.uuid.ifBlank { it.streamUrl } }

        val autoCellular = store.getSettings().autoCellularSaver
        return DataSaverEngine.optimizeStationList(
            stations = decoded,
            mode = mode,
            isMeteredNetwork = autoCellular && isMeteredNetwork()
        )
    }

    private fun fetchJson(path: String): String? {
        for (mirror in mirrors) {
            val request = Request.Builder()
                .url("$mirror$path")
                .header("User-Agent", "ChillFM-Android/1.1.0")
                .header("Accept", "application/json")
                .build()
            try {
                httpClient.newCall(request).execute().use { response ->
                    if (response.isSuccessful) {
                        val body = response.body?.string()
                        if (!body.isNullOrBlank()) return body
                    }
                }
            } catch (_: Exception) {
                // Fail over silently to next mirror
            }
        }
        return null
    }
}
