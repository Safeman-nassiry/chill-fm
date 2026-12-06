package com.chillfm.radio.data

import com.chillfm.radio.model.DataSaverMode
import com.chillfm.radio.model.RadioStation
import java.util.Locale
import kotlin.math.abs

/**
 * Low-data intelligence engine:
 * - Prioritizes efficient AAC / HE-AAC / Opus streams at low bitrates to save up to 75% mobile data.
 * - Computes stable deterministic FM frequencies matching Chill FM Extension & Desktop.
 * - Calculates exact hourly MB estimates.
 */
object DataSaverEngine {

    fun stationFrequency(seed: String): String {
        if (seed.isBlank()) return "98.4"
        var hash = 0
        for (ch in seed) {
            hash = (hash shl 5) - hash + ch.code
        }
        val steps = abs(hash) % 205 // 87.5 .. 107.9 in 0.1 steps
        val freq = 87.5 + steps * 0.1
        return String.format(Locale.US, "%.1f", freq)
    }

    /**
     * Approximate megabytes consumed per hour for a given stream bitrate in kbps.
     */
    fun estimateMbPerHour(bitrateKbps: Int): Int {
        val effective = if (bitrateKbps > 0) bitrateKbps else 64
        return ((effective * 3600.0) / 8.0 / 1024.0).toInt().coerceAtLeast(8)
    }

    /**
     * Ranks stations so the most bandwidth-efficient, reliable streams appear first
     * when Data Saver is active, without hiding all stations if a country has few low-bitrate feeds.
     */
    fun optimizeStationList(
        stations: List<RadioStation>,
        mode: DataSaverMode,
        isMeteredNetwork: Boolean = false
    ): List<RadioStation> {
        val valid = stations.filter { it.streamUrl.isNotBlank() }
        if (valid.isEmpty()) return emptyList()

        val effectiveMode = if (isMeteredNetwork && mode == DataSaverMode.HIGH) {
            DataSaverMode.BALANCED
        } else {
            mode
        }

        if (effectiveMode == DataSaverMode.HIGH) {
            return valid.sortedByDescending { it.clickCount + it.votes * 2 }
        }

        val maxBitrate = effectiveMode.maxBitrateKbps

        return valid.sortedByDescending { station ->
            scoreStation(station, maxBitrate)
        }
    }

    internal fun scoreStation(station: RadioStation, maxBitrateKbps: Int): Int {
        var score = 0
        val codec = station.codec.uppercase()
        val bitrate = station.bitrate

        // Codec efficiency: AAC+ / Opus delivers clear audio at 32-64 kbps
        score += when {
            codec.contains("AAC+") || codec.contains("HE-AAC") -> 500
            codec.contains("OPUS") -> 480
            codec.contains("AAC") -> 400
            codec.contains("MP3") -> 200
            codec.contains("OGG") -> 180
            else -> 120
        }

        // Bitrate budget adherence
        score += when {
            bitrate in 24..maxBitrateKbps -> 650 - abs(bitrate - maxBitrateKbps).coerceAtMost(200)
            bitrate in (maxBitrateKbps + 1)..128 -> 250 - (bitrate - maxBitrateKbps)
            bitrate == 0 -> 180 // unknown bitrate — neutral
            bitrate < 24 -> 50 // overly degraded
            else -> -300 - (bitrate - 128) // heavy stream penalty (192k/320k)
        }

        // Mild popularity tiebreaker (capped so data efficiency still leads)
        score += (station.clickCount.coerceAtMost(5000) / 40)
        return score
    }

    fun isLowDataStream(station: RadioStation): Boolean {
        val codec = station.codec.uppercase()
        return (station.bitrate in 24..64) ||
            (station.bitrate in 24..96 && (codec.contains("AAC") || codec.contains("OPUS")))
    }
}
