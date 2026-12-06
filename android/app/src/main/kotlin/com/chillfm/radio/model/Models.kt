package com.chillfm.radio.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class RadioStation(
    @SerialName("stationuuid") val uuid: String = "",
    val name: String = "",
    val url: String = "",
    @SerialName("url_resolved") val urlResolved: String = "",
    val country: String = "",
    @SerialName("countrycode") val countryCode: String = "",
    val language: String = "",
    val tags: String = "",
    val codec: String = "",
    val bitrate: Int = 0,
    val votes: Int = 0,
    @SerialName("clickcount") val clickCount: Int = 0,
    val hls: Int = 0,
    val isCustom: Boolean = false
) {
    val streamUrl: String
        get() = urlResolved.ifBlank { url }.trim()

    val cleanName: String
        get() = name.trim().replace(Regex("\\s+"), " ").ifBlank { "Live Radio" }

    val cleanCountry: String
        get() = country.trim().ifBlank { "Global" }

    val bitrateLabel: String
        get() {
            val parts = buildList {
                if (bitrate > 0) add("${bitrate}k")
                if (codec.isNotBlank()) add(codec.uppercase().take(6))
            }
            return parts.joinToString(" ")
        }
}

@Serializable
data class CountryItem(
    val name: String = "",
    @SerialName("iso_3166_1") val isoCode: String = "",
    @SerialName("stationcount") val stationCount: Int = 0
)

enum class DataSaverMode(val id: String, val maxBitrateKbps: Int, val approxMbPerHour: Int) {
    ULTRA_SAVER("ultra", 48, 18),
    DATA_SAVER("saver", 64, 28),
    BALANCED("balanced", 128, 56),
    HIGH("high", 999, 115);

    companion object {
        fun fromId(id: String?): DataSaverMode =
            entries.firstOrNull { it.id == id } ?: DATA_SAVER
    }
}

enum class AmbienceMode(val id: String) {
    OFF("off"),
    BROWN("brown"),
    RAIN("rain"),
    VINYL("vinyl");

    companion object {
        fun fromId(id: String?): AmbienceMode =
            entries.firstOrNull { it.id == id } ?: OFF
    }
}

enum class PlaybackStatus {
    IDLE,
    LOADING,
    PLAYING,
    PAUSED,
    ERROR
}

@Serializable
data class PlaybackSnapshot(
    val status: String = "IDLE",
    val stationUuid: String? = null,
    val stationName: String = "Chill FM",
    val country: String = "Global",
    val frequency: String = "98.4",
    val bitrateLabel: String = "",
    val isDataSaverActive: Boolean = true,
    val sessionKbUsed: Long = 0L,
    val errorMessage: String? = null
) {
    val playbackStatus: PlaybackStatus
        get() = runCatching { PlaybackStatus.valueOf(status) }.getOrDefault(PlaybackStatus.IDLE)
}

@Serializable
data class AppSettings(
    val themeId: String = "daylight",
    val widgetThemeId: String = "electric-blue",
    val dataSaverModeId: String = DataSaverMode.DATA_SAVER.id,
    val autoCellularSaver: Boolean = true,
    val selectedCountry: String? = null,
    val ambienceModeId: String = AmbienceMode.OFF.id,
    val ambienceVolume: Float = 0.30f,
    val volume: Float = 0.85f,
    val autoSkipBroken: Boolean = true,
    val languageCode: String = "en"
) {
    val dataSaverMode: DataSaverMode
        get() = DataSaverMode.fromId(dataSaverModeId)

    val ambienceMode: AmbienceMode
        get() = AmbienceMode.fromId(ambienceModeId)
}

enum class NavTab {
    TUNER,
    DISCOVER,
    SEARCH,
    LIBRARY
}

data class MoodGenre(
    val id: String,
    val label: String,
    val tag: String
)

val MOOD_GENRES = listOf(
    MoodGenre("lofi", "Lo-Fi", "lofi"),
    MoodGenre("chill", "Chillout", "chillout"),
    MoodGenre("jazz", "Jazz", "jazz"),
    MoodGenre("ambient", "Ambient", "ambient"),
    MoodGenre("classical", "Classical", "classical"),
    MoodGenre("electronic", "Electronic", "electronic"),
    MoodGenre("indie", "Indie", "indie"),
    MoodGenre("soul", "Soul", "soul"),
    MoodGenre("house", "Deep House", "house"),
    MoodGenre("news", "News & Talk", "news")
)

val SLEEP_TIMER_MINUTES = listOf<Int?>(null, 15, 30, 45, 60, 90)
