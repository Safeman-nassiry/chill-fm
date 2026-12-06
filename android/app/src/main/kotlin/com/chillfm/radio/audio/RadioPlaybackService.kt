package com.chillfm.radio.audio

import android.app.PendingIntent
import android.content.Intent
import androidx.annotation.OptIn
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.okhttp.OkHttpDataSource
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import com.chillfm.radio.ChillFmApplication
import com.chillfm.radio.MainActivity
import com.chillfm.radio.model.PlaybackStatus
import com.chillfm.radio.model.RadioStation

/**
 * Persistent background radio playback service built on AndroidX Media3.
 * Uses tight low-data streaming buffers (4s min / 12s max) to avoid wasting cellular bytes.
 */
@OptIn(UnstableApi::class)
class RadioPlaybackService : MediaSessionService() {

    private var player: ExoPlayer? = null
    private var mediaSession: MediaSession? = null

    private val controller: RadioPlaybackController
        get() = (application as ChillFmApplication).playbackController

    override fun onCreate() {
        super.onCreate()

        // Tight low-data buffer configuration (saves significant mobile data when switching stations)
        val lowDataLoadControl = DefaultLoadControl.Builder()
            .setBufferDurationsMs(
                /* minBufferMs = */ 4_000,
                /* maxBufferMs = */ 12_000,
                /* bufferForPlaybackMs = */ 1_500,
                /* bufferForPlaybackAfterRebufferMs = */ 2_500
            )
            .setPrioritizeTimeOverSizeThresholds(true)
            .build()

        val httpFactory = OkHttpDataSource.Factory(controller.repository.httpClient)
            .setUserAgent("ChillFM-Android/1.1.0")

        val audioAttrs = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        val exo = ExoPlayer.Builder(this)
            .setMediaSourceFactory(DefaultMediaSourceFactory(httpFactory))
            .setLoadControl(lowDataLoadControl)
            .setAudioAttributes(audioAttrs, /* handleAudioFocus = */ true)
            .setHandleAudioBecomingNoisy(true)
            .build()

        exo.volume = controller.settings.value.volume
        exo.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(playbackState: Int) {
                when (playbackState) {
                    Player.STATE_BUFFERING -> controller.onPlayerStateChanged(PlaybackStatus.LOADING)
                    Player.STATE_READY -> {
                        val st = if (exo.isPlaying) PlaybackStatus.PLAYING else PlaybackStatus.PAUSED
                        controller.onPlayerStateChanged(st)
                    }
                    Player.STATE_ENDED -> controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
                    Player.STATE_IDLE -> Unit
                }
            }

            override fun onIsPlayingChanged(isPlaying: Boolean) {
                if (isPlaying) {
                    controller.onPlayerStateChanged(PlaybackStatus.PLAYING)
                } else if (exo.playbackState == Player.STATE_READY) {
                    controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
                }
            }

            override fun onPlayerError(error: PlaybackException) {
                controller.onPlayerStateChanged(
                    PlaybackStatus.ERROR,
                    error.localizedMessage ?: "Stream unavailable"
                )
            }
        })

        player = exo

        val openAppIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        mediaSession = MediaSession.Builder(this, exo)
            .setSessionActivity(openAppIntent)
            .build()

        controller.onServicePlayUrl = { station, vol -> startStream(station, vol) }
        controller.onServicePause = {
            player?.pause()
            controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
        }
        controller.onServiceResume = {
            val p = player
            if (p != null && p.mediaItemCount > 0) {
                p.play()
            } else {
                controller.currentStation.value?.let { startStream(it, controller.settings.value.volume) }
            }
        }
        controller.onServiceVolume = { vol ->
            player?.volume = vol.coerceIn(0f, 1f)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        super.onStartCommand(intent, flags, startId)
        when (intent?.action) {
            ACTION_PLAY_CURRENT -> {
                controller.currentStation.value?.let {
                    startStream(it, controller.settings.value.volume)
                }
            }
            ACTION_PAUSE -> {
                player?.pause()
                controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
            }
            ACTION_TOGGLE_PLAY -> controller.togglePlayPause()
            ACTION_NEXT -> controller.nextStation()
            ACTION_PREV -> controller.previousStation()
            ACTION_SHUFFLE -> controller.shuffleStation()
        }
        return START_STICKY
    }

    private fun startStream(station: RadioStation, volume: Float) {
        val exo = player ?: return
        val metadata = MediaMetadata.Builder()
            .setTitle(station.cleanName)
            .setArtist(station.cleanCountry)
            .setSubtitle(station.bitrateLabel.ifBlank { "Live FM" })
            .build()
        val item = MediaItem.Builder()
            .setMediaId(station.uuid.ifBlank { station.streamUrl })
            .setUri(station.streamUrl)
            .setMediaMetadata(metadata)
            .build()

        exo.stop()
        exo.clearMediaItems()
        exo.volume = volume.coerceIn(0f, 1f)
        exo.setMediaItem(item)
        exo.prepare()
        exo.playWhenReady = true
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? =
        mediaSession

    override fun onDestroy() {
        controller.onServicePlayUrl = null
        controller.onServicePause = null
        controller.onServiceResume = null
        controller.onServiceVolume = null
        mediaSession?.run {
            player.release()
            release()
        }
        mediaSession = null
        player = null
        super.onDestroy()
    }

    companion object {
        const val ACTION_PLAY_CURRENT = "com.chillfm.radio.ACTION_PLAY_CURRENT"
        const val ACTION_PAUSE = "com.chillfm.radio.ACTION_PAUSE"
        const val ACTION_TOGGLE_PLAY = "com.chillfm.radio.ACTION_TOGGLE_PLAY"
        const val ACTION_NEXT = "com.chillfm.radio.ACTION_NEXT"
        const val ACTION_PREV = "com.chillfm.radio.ACTION_PREV"
        const val ACTION_SHUFFLE = "com.chillfm.radio.ACTION_SHUFFLE"
    }
}
