package com.chillfm.radio.audio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.annotation.OptIn
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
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
import androidx.media3.session.MediaStyleNotificationHelper
import com.chillfm.radio.ChillFmApplication
import com.chillfm.radio.MainActivity
import com.chillfm.radio.R
import com.chillfm.radio.model.PlaybackStatus
import com.chillfm.radio.model.RadioStation

/**
 * Rock-solid foreground radio playback service built on AndroidX Media3.
 * - Promotes to foreground IMMEDIATELY in onCreate/onStartCommand to prevent Android 5s FGS timeout crashes.
 * - Posts a native MediaStyle notification widget in the notification shade & lock screen with Prev / Play-Pause / Next.
 * - Keeps network wake lock active while streaming so radio never stops unexpectedly.
 */
@OptIn(UnstableApi::class)
class RadioPlaybackService : MediaSessionService() {

    private var player: ExoPlayer? = null
    private var mediaSession: MediaSession? = null
    private var isInForeground = false

    private val controller: RadioPlaybackController
        get() = (application as ChillFmApplication).playbackController

    override fun onCreate() {
        super.onCreate()
        ensureNotificationChannel()

        val loadControl = DefaultLoadControl.Builder()
            .setBufferDurationsMs(
                /* minBufferMs = */ 4_000,
                /* maxBufferMs = */ 15_000,
                /* bufferForPlaybackMs = */ 1_500,
                /* bufferForPlaybackAfterRebufferMs = */ 2_500
            )
            .setPrioritizeTimeOverSizeThresholds(true)
            .build()

        val httpFactory = OkHttpDataSource.Factory(controller.repository.httpClient)
            .setUserAgent("ChillFM-Android/1.1.1")

        val audioAttrs = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        val exo = ExoPlayer.Builder(this)
            .setMediaSourceFactory(DefaultMediaSourceFactory(httpFactory))
            .setLoadControl(loadControl)
            .setAudioAttributes(audioAttrs, /* handleAudioFocus = */ true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build()

        exo.volume = controller.settings.value.volume
        exo.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(playbackState: Int) {
                when (playbackState) {
                    Player.STATE_BUFFERING -> {
                        controller.onPlayerStateChanged(PlaybackStatus.LOADING)
                        postMediaNotification(forceForeground = true)
                    }
                    Player.STATE_READY -> {
                        val st = if (exo.isPlaying) PlaybackStatus.PLAYING else PlaybackStatus.PAUSED
                        controller.onPlayerStateChanged(st)
                        postMediaNotification(forceForeground = exo.isPlaying)
                    }
                    Player.STATE_ENDED -> {
                        controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
                        postMediaNotification(forceForeground = false)
                    }
                    Player.STATE_IDLE -> Unit
                }
            }

            override fun onIsPlayingChanged(isPlaying: Boolean) {
                if (isPlaying) {
                    controller.onPlayerStateChanged(PlaybackStatus.PLAYING)
                    postMediaNotification(forceForeground = true)
                } else if (exo.playbackState == Player.STATE_READY) {
                    controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
                    postMediaNotification(forceForeground = false)
                }
            }

            override fun onPlayerError(error: PlaybackException) {
                controller.onPlayerStateChanged(
                    PlaybackStatus.ERROR,
                    error.localizedMessage ?: "Stream unavailable"
                )
                postMediaNotification(forceForeground = false)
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
            .setId("chillfm_media_session")
            .setSessionActivity(openAppIntent)
            .build()

        // Immediately enter foreground on creation to guarantee zero ForegroundServiceDidNotStartInTimeException
        postMediaNotification(forceForeground = true)

        controller.onServicePlayUrl = { station, vol -> startStream(station, vol) }
        controller.onServicePause = {
            player?.pause()
            controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
            postMediaNotification(forceForeground = false)
        }
        controller.onServiceResume = {
            val p = player
            if (p != null && p.mediaItemCount > 0) {
                p.play()
                postMediaNotification(forceForeground = true)
            } else {
                controller.currentStation.value?.let { startStream(it, controller.settings.value.volume) }
            }
        }
        controller.onServiceVolume = { vol ->
            player?.volume = vol.coerceIn(0f, 1f)
        }
        controller.onServiceRefreshNotification = {
            postMediaNotification(forceForeground = player?.isPlaying == true)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        super.onStartCommand(intent, flags, startId)
        // Always satisfy startForegroundService contract within < 1ms
        if (!isInForeground) {
            postMediaNotification(forceForeground = true)
        }

        when (intent?.action) {
            ACTION_PLAY_CURRENT -> {
                controller.currentStation.value?.let {
                    startStream(it, controller.settings.value.volume)
                }
            }
            ACTION_PAUSE -> {
                player?.pause()
                controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
                postMediaNotification(forceForeground = false)
            }
            ACTION_TOGGLE_PLAY -> controller.togglePlayPause()
            ACTION_NEXT -> controller.nextStation()
            ACTION_PREV -> controller.previousStation()
            ACTION_SHUFFLE -> controller.shuffleStation()
            ACTION_STOP -> {
                player?.stop()
                controller.onPlayerStateChanged(PlaybackStatus.PAUSED)
                ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
                isInForeground = false
                stopSelf()
            }
        }
        return START_STICKY
    }

    override fun onUpdateNotification(session: MediaSession, startInForegroundRequired: Boolean) {
        // Override Media3 default notification manager so our rich MediaStyle notification
        // is the single consistent notification in the shade & lock screen.
        postMediaNotification(forceForeground = startInForegroundRequired || (player?.isPlaying == true))
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        val isPlayingNow = player?.isPlaying == true
        if (!isPlayingNow) {
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
            isInForeground = false
            stopSelf()
        }
        // If playing, stay alive in foreground so user keeps listening!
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
        postMediaNotification(forceForeground = true)
    }

    private fun ensureNotificationChannel() {
        val manager = getSystemService(NotificationManager::class.java) ?: return
        val existing = manager.getNotificationChannel(CHANNEL_ID)
        if (existing != null) return
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Chill FM Radio Player",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Live radio playback controls"
            setShowBadge(false)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
        manager.createNotificationChannel(channel)
    }

    private fun postMediaNotification(forceForeground: Boolean) {
        val session = mediaSession ?: return
        val snap = controller.snapshot.value
        val status = snap.playbackStatus
        val isPlaying = status == PlaybackStatus.PLAYING || (player?.isPlaying == true)
        val isLoading = status == PlaybackStatus.LOADING

        val openAppIntent = PendingIntent.getActivity(
            this,
            10,
            Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        fun serviceActionIntent(action: String, reqCode: Int): PendingIntent =
            PendingIntent.getService(
                this,
                reqCode,
                Intent(this, RadioPlaybackService::class.java).apply { this.action = action },
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            )

        val subtitle = buildList {
            add("${snap.frequency.ifBlank { "98.4" }} FM")
            add(snap.country.ifBlank { "Global" })
            if (isLoading) add("Connecting…")
            else if (snap.bitrateLabel.isNotBlank()) add(snap.bitrateLabel)
        }.joinToString(" · ")

        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_chillfm)
            .setContentTitle(snap.stationName.ifBlank { "Chill FM" })
            .setContentText(subtitle)
            .setContentIntent(openAppIntent)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setOngoing(isPlaying || isLoading)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .addAction(
                R.drawable.ic_widget_prev,
                "Previous",
                serviceActionIntent(ACTION_PREV, 11)
            )
            .addAction(
                if (isPlaying) R.drawable.ic_widget_pause else R.drawable.ic_widget_play,
                if (isPlaying) "Pause" else "Play",
                serviceActionIntent(ACTION_TOGGLE_PLAY, 12)
            )
            .addAction(
                R.drawable.ic_widget_next,
                "Next",
                serviceActionIntent(ACTION_NEXT, 13)
            )
            .setStyle(
                MediaStyleNotificationHelper.MediaStyle(session)
                    .setShowActionsInCompactView(0, 1, 2)
            )
            .build()

        runCatching {
            if (forceForeground || !isInForeground) {
                val fgsType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                } else {
                    0
                }
                ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, fgsType)
                isInForeground = true
            } else {
                NotificationManagerCompat.from(this).notify(NOTIFICATION_ID, notification)
            }
        }
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? =
        mediaSession

    override fun onDestroy() {
        controller.onServicePlayUrl = null
        controller.onServicePause = null
        controller.onServiceResume = null
        controller.onServiceVolume = null
        controller.onServiceRefreshNotification = null
        isInForeground = false
        mediaSession?.run {
            player.release()
            release()
        }
        mediaSession = null
        player = null
        super.onDestroy()
    }

    companion object {
        const val CHANNEL_ID = "chillfm_playback_channel"
        const val NOTIFICATION_ID = 10984
        const val ACTION_PLAY_CURRENT = "com.chillfm.radio.ACTION_PLAY_CURRENT"
        const val ACTION_PAUSE = "com.chillfm.radio.ACTION_PAUSE"
        const val ACTION_TOGGLE_PLAY = "com.chillfm.radio.ACTION_TOGGLE_PLAY"
        const val ACTION_NEXT = "com.chillfm.radio.ACTION_NEXT"
        const val ACTION_PREV = "com.chillfm.radio.ACTION_PREV"
        const val ACTION_SHUFFLE = "com.chillfm.radio.ACTION_SHUFFLE"
        const val ACTION_STOP = "com.chillfm.radio.ACTION_STOP"
    }
}
