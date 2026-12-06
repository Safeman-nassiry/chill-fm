package com.chillfm.radio

import com.chillfm.radio.data.DataSaverEngine
import com.chillfm.radio.data.StreamSecurity
import com.chillfm.radio.model.DataSaverMode
import com.chillfm.radio.model.RadioStation
import com.chillfm.radio.ui.theme.StudioThemes
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CoreLogicTest {

    @Test
    fun streamSecurityAllowsPublicRadioUrls() {
        val valid = listOf(
            "https://stream.zeno.fm/0r0xa792kwzuv",
            "http://ice1.somafm.com/groovesalad-64-aac",
            "https://radio.example.org:8443/live.aac?key=123"
        )
        valid.forEach { url ->
            assertTrue("Expected valid: $url", StreamSecurity.validateStreamUrl(url).isSuccess)
        }
    }

    @Test
    fun streamSecurityBlocksSsrfAndUnsafeSchemes() {
        val blocked = listOf(
            "",
            "file:///etc/passwd",
            "javascript:alert(1)",
            "https://user:pass@radio.example.com/live",
            "http://localhost:8000/stream",
            "http://127.0.0.1/stream",
            "http://10.0.0.5/stream",
            "http://192.168.1.1/stream",
            "http://169.254.169.254/latest/meta-data",
            "http://[::1]/stream",
            "https://example.com/live\r\nHeader: bad"
        )
        blocked.forEach { url ->
            assertTrue("Expected blocked: $url", StreamSecurity.validateStreamUrl(url).isFailure)
        }
    }

    @Test
    fun dataSaverRanksLowBitrateAacAboveHeavyMp3() {
        val heavy = RadioStation(
            uuid = "heavy",
            name = "Heavy 320k",
            url = "https://stream.example.com/heavy.mp3",
            codec = "MP3",
            bitrate = 320,
            clickCount = 1000
        )
        val efficient = RadioStation(
            uuid = "aac48",
            name = "Saver AAC+",
            url = "https://stream.example.com/saver.aac",
            codec = "AAC+",
            bitrate = 48,
            clickCount = 200
        )
        val ranked = DataSaverEngine.optimizeStationList(
            stations = listOf(heavy, efficient),
            mode = DataSaverMode.DATA_SAVER,
            isMeteredNetwork = true
        )
        assertEquals("aac48", ranked.first().uuid)
        assertTrue(DataSaverEngine.isLowDataStream(efficient))
        assertFalse(DataSaverEngine.isLowDataStream(heavy))
        assertTrue(DataSaverEngine.estimateMbPerHour(48) <= 22)
    }

    @Test
    fun stationFrequencyIsDeterministicAndInFmBand() {
        val f1 = DataSaverEngine.stationFrequency("station-uuid-123")
        val f2 = DataSaverEngine.stationFrequency("station-uuid-123")
        assertEquals(f1, f2)
        val numeric = f1.toDouble()
        assertTrue(numeric in 87.5..107.9)
    }

    @Test
    fun defaultThemesAndHighQualityDefaultMatchSpec() {
        assertEquals("daylight", StudioThemes.byId(null).id)
        assertEquals("electric-blue", StudioThemes.widgetThemes.first().id)
        val defaults = com.chillfm.radio.model.AppSettings()
        assertEquals(DataSaverMode.HIGH, defaults.dataSaverMode)
        assertFalse(defaults.autoCellularSaver)
    }
}
