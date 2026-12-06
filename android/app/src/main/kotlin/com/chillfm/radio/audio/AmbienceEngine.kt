package com.chillfm.radio.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import com.chillfm.radio.model.AmbienceMode
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference
import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random

/**
 * Procedural zero-data ambience synthesizer (Brown Noise, Soft Rain, Warm Vinyl).
 * Uses 0 bytes of internet bandwidth and minimal CPU at 22.05 kHz mono PCM.
 */
class AmbienceEngine {
    private val running = AtomicBoolean(false)
    private val modeRef = AtomicReference(AmbienceMode.OFF)
    @Volatile
    private var volume: Float = 0.30f
    private var workerThread: Thread? = null

    fun setMode(mode: AmbienceMode) {
        modeRef.set(mode)
        if (mode == AmbienceMode.OFF) {
            stop()
        } else {
            startIfNeeded()
        }
    }

    fun setVolume(vol: Float) {
        volume = vol.coerceIn(0f, 1f)
    }

    fun stop() {
        running.set(false)
        workerThread?.interrupt()
        workerThread = null
    }

    private fun startIfNeeded() {
        if (running.getAndSet(true)) return
        workerThread = Thread(::renderLoop, "chillfm-ambience").apply {
            isDaemon = true
            start()
        }
    }

    private fun renderLoop() {
        val sampleRate = 22050
        val minBuf = AudioTrack.getMinBufferSize(
            sampleRate,
            AudioFormat.CHANNEL_OUT_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        ).coerceAtLeast(2048)

        val track = runCatching {
            AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setBufferSizeInBytes(minBuf * 2)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .build()
        }.getOrNull()

        if (track == null) {
            running.set(false)
            return
        }

        val buffer = ShortArray(1024)
        val rng = Random(System.nanoTime())
        var brown = 0.0
        var rainLp = 0.0
        var rainHp = 0.0
        var prevSample = 0.0
        var phase = 0.0

        try {
            track.play()
            while (running.get()) {
                val activeMode = modeRef.get()
                if (activeMode == AmbienceMode.OFF) break
                val gain = (volume * 0.45f).coerceIn(0f, 0.55f)

                for (i in buffer.indices) {
                    val white = rng.nextDouble(-1.0, 1.0)
                    val out = when (activeMode) {
                        AmbienceMode.BROWN -> {
                            brown = (brown + 0.025 * white) / 1.025
                            (brown * 3.4).coerceIn(-1.0, 1.0)
                        }
                        AmbienceMode.RAIN -> {
                            rainLp = rainLp + 0.16 * (white - rainLp)
                            rainHp = 0.92 * (rainHp + rainLp - prevSample)
                            prevSample = rainLp
                            val drop = if (rng.nextInt(1400) == 0) rng.nextDouble(0.25, 0.55) else 0.0
                            ((rainHp * 1.45) + drop).coerceIn(-1.0, 1.0)
                        }
                        AmbienceMode.VINYL -> {
                            brown = (brown + 0.015 * white) / 1.015
                            phase += (2.0 * PI * 55.0) / sampleRate
                            if (phase > 2.0 * PI) phase -= 2.0 * PI
                            val hum = sin(phase) * 0.035
                            val crackle = if (rng.nextInt(900) == 0) rng.nextDouble(-0.65, 0.65) else 0.0
                            (brown * 1.15 + hum + crackle).coerceIn(-1.0, 1.0)
                        }
                        AmbienceMode.OFF -> 0.0
                    }
                    buffer[i] = (out * gain * Short.MAX_VALUE).toInt()
                        .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                        .toShort()
                }
                track.write(buffer, 0, buffer.size)
            }
        } catch (_: Throwable) {
            // Clean exit on interrupt or audio focus change
        } finally {
            runCatching {
                track.pause()
                track.flush()
                track.release()
            }
            running.set(false)
        }
    }
}
