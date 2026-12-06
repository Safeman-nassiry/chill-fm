package com.chillfm.radio.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews
import androidx.core.content.ContextCompat
import com.chillfm.radio.ChillFmApplication
import com.chillfm.radio.MainActivity
import com.chillfm.radio.R
import com.chillfm.radio.audio.RadioPlaybackService
import com.chillfm.radio.data.LocalStore
import com.chillfm.radio.model.PlaybackSnapshot
import com.chillfm.radio.model.PlaybackStatus

private const val ACTION_WIDGET_TOGGLE_PLAY = "com.chillfm.radio.WIDGET_TOGGLE_PLAY"
private const val ACTION_WIDGET_NEXT = "com.chillfm.radio.WIDGET_NEXT"
private const val ACTION_WIDGET_PREV = "com.chillfm.radio.WIDGET_PREV"
private const val ACTION_WIDGET_SHUFFLE = "com.chillfm.radio.WIDGET_SHUFFLE"

abstract class BaseChillFmWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val store = LocalStore(context)
        val snapshot = (context.applicationContext as? ChillFmApplication)
            ?.playbackController?.snapshot?.value ?: store.getPlaybackSnapshot()
        val widgetThemeId = store.getSettings().widgetThemeId
        WidgetUpdater.updateAll(context, snapshot, widgetThemeId)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val serviceAction = when (intent.action) {
            ACTION_WIDGET_TOGGLE_PLAY -> RadioPlaybackService.ACTION_TOGGLE_PLAY
            ACTION_WIDGET_NEXT -> RadioPlaybackService.ACTION_NEXT
            ACTION_WIDGET_PREV -> RadioPlaybackService.ACTION_PREV
            ACTION_WIDGET_SHUFFLE -> RadioPlaybackService.ACTION_SHUFFLE
            else -> null
        } ?: return

        val app = context.applicationContext as? ChillFmApplication
        val controller = app?.playbackController
        if (controller != null && controller.onServicePlayUrl != null) {
            when (serviceAction) {
                RadioPlaybackService.ACTION_TOGGLE_PLAY -> controller.togglePlayPause()
                RadioPlaybackService.ACTION_NEXT -> controller.nextStation()
                RadioPlaybackService.ACTION_PREV -> controller.previousStation()
                RadioPlaybackService.ACTION_SHUFFLE -> controller.shuffleStation()
            }
        } else {
            val svcIntent = Intent(context, RadioPlaybackService::class.java).apply {
                action = serviceAction
            }
            runCatching {
                ContextCompat.startForegroundService(context, svcIntent)
            }
        }
    }
}

class ChillFmCapsuleWidgetProvider : BaseChillFmWidgetProvider()
class ChillFmCardWidgetProvider : BaseChillFmWidgetProvider()

object WidgetUpdater {

    private data class WidgetStyle(
        val bgRes: Int,
        val isLight: Boolean
    )

    private fun resolveStyle(themeId: String): WidgetStyle = when (themeId) {
        "daylight" -> WidgetStyle(R.drawable.widget_bg_daylight, isLight = true)
        "swiss", "concrete" -> WidgetStyle(R.drawable.widget_bg_pure_white, isLight = true)
        "crimson", "amber", "rose" -> WidgetStyle(R.drawable.widget_bg_crimson, isLight = false)
        "ultraviolet" -> WidgetStyle(R.drawable.widget_bg_ultraviolet, isLight = false)
        "emerald" -> WidgetStyle(R.drawable.widget_bg_emerald, isLight = false)
        "obsidian" -> WidgetStyle(R.drawable.widget_bg_pure_black, isLight = false)
        else -> WidgetStyle(R.drawable.widget_bg_electric_blue, isLight = false)
    }

    fun updateAll(context: Context, snapshot: PlaybackSnapshot, widgetThemeId: String) {
        val manager = AppWidgetManager.getInstance(context)
        val style = resolveStyle(widgetThemeId)

        val capsuleIds = manager.getAppWidgetIds(
            ComponentName(context, ChillFmCapsuleWidgetProvider::class.java)
        )
        if (capsuleIds.isNotEmpty()) {
            val views = buildViews(context, R.layout.widget_chillfm_capsule, snapshot, style, isCard = false)
            capsuleIds.forEach { manager.updateAppWidget(it, views) }
        }

        val cardIds = manager.getAppWidgetIds(
            ComponentName(context, ChillFmCardWidgetProvider::class.java)
        )
        if (cardIds.isNotEmpty()) {
            val views = buildViews(context, R.layout.widget_chillfm_card, snapshot, style, isCard = true)
            cardIds.forEach { manager.updateAppWidget(it, views) }
        }
    }

    private fun buildViews(
        context: Context,
        layoutId: Int,
        snapshot: PlaybackSnapshot,
        style: WidgetStyle,
        isCard: Boolean
    ): RemoteViews {
        val views = RemoteViews(context.packageName, layoutId)
        val primaryColor = if (style.isLight) Color.parseColor("#0F0F10") else Color.WHITE
        val secondaryColor = if (style.isLight) Color.parseColor("#64646C") else Color.parseColor("#CCFFFFFF")
        val subtleColor = if (style.isLight) Color.parseColor("#8C8C96") else Color.parseColor("#99FFFFFF")
        val playBgRes = if (style.isLight) R.drawable.widget_play_circle_dark else R.drawable.widget_play_circle_white
        val playIconTint = if (style.isLight) Color.WHITE else Color.parseColor("#0A1020")

        views.setInt(R.id.widget_root, "setBackgroundResource", style.bgRes)
        views.setTextViewText(R.id.widget_freq, snapshot.frequency.ifBlank { "98.4" })
        views.setTextColor(R.id.widget_freq, primaryColor)
        views.setTextColor(R.id.widget_fm_label, secondaryColor)

        val isPlaying = snapshot.playbackStatus == PlaybackStatus.PLAYING
        views.setViewVisibility(R.id.widget_live_dot, if (isPlaying) View.VISIBLE else View.GONE)

        val stationText = if (isCard) {
            snapshot.stationName.ifBlank { "Chill FM" }
        } else {
            val name = snapshot.stationName.ifBlank { "Chill FM" }
            val country = snapshot.country.ifBlank { "Global" }
            "$name · $country"
        }
        views.setTextViewText(R.id.widget_station, stationText)
        views.setTextColor(R.id.widget_station, secondaryColor)

        if (isCard) {
            views.setTextViewText(R.id.widget_country, snapshot.country.ifBlank { "Global" })
            views.setTextColor(R.id.widget_country, secondaryColor)
            val badge = snapshot.bitrateLabel.ifBlank {
                if (snapshot.isDataSaverActive) "DATA SAVER" else "LIVE FM"
            }
            views.setTextViewText(R.id.widget_bitrate, badge)
            views.setTextColor(R.id.widget_bitrate, subtleColor)
        }

        // Transport buttons
        views.setInt(R.id.widget_btn_play, "setBackgroundResource", playBgRes)
        views.setImageViewResource(
            R.id.widget_btn_play,
            if (isPlaying) R.drawable.ic_widget_pause else R.drawable.ic_widget_play
        )
        views.setInt(R.id.widget_btn_play, "setColorFilter", playIconTint)
        views.setInt(R.id.widget_btn_prev, "setColorFilter", primaryColor)
        views.setInt(R.id.widget_btn_next, "setColorFilter", primaryColor)
        if (isCard) {
            views.setInt(R.id.widget_btn_shuffle, "setColorFilter", secondaryColor)
        }

        // Click intents
        val openPending = PendingIntent.getActivity(
            context,
            100,
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        views.setOnClickPendingIntent(R.id.widget_info_area, openPending)
        if (isCard) {
            views.setOnClickPendingIntent(R.id.widget_center_area, openPending)
        }

        val receiverClass = if (isCard) {
            ChillFmCardWidgetProvider::class.java
        } else {
            ChillFmCapsuleWidgetProvider::class.java
        }

        fun broadcastIntent(action: String, code: Int): PendingIntent =
            PendingIntent.getBroadcast(
                context,
                code,
                Intent(context, receiverClass).apply { this.action = action },
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            )

        views.setOnClickPendingIntent(R.id.widget_btn_play, broadcastIntent(ACTION_WIDGET_TOGGLE_PLAY, if (isCard) 201 else 101))
        views.setOnClickPendingIntent(R.id.widget_btn_prev, broadcastIntent(ACTION_WIDGET_PREV, if (isCard) 202 else 102))
        views.setOnClickPendingIntent(R.id.widget_btn_next, broadcastIntent(ACTION_WIDGET_NEXT, if (isCard) 203 else 103))
        if (isCard) {
            views.setOnClickPendingIntent(R.id.widget_btn_shuffle, broadcastIntent(ACTION_WIDGET_SHUFFLE, 204))
        }

        return views
    }
}
