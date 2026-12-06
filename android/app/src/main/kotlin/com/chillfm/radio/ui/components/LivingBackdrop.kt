package com.chillfm.radio.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import com.chillfm.radio.ui.theme.StudioThemeSpec
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin

/**
 * 30 FPS calm animated ambient backdrop matching Chill FM Extension & Desktop.
 * Throttled strictly to 30 FPS (33.3ms) to preserve mobile battery while staying silky smooth.
 */
@Composable
fun LivingBackdrop(
    theme: StudioThemeSpec,
    modifier: Modifier = Modifier
) {
    var timeSec by remember(theme.id) { mutableFloatStateOf(0f) }

    LaunchedEffect(theme.id, theme.isLiving) {
        if (!theme.isLiving || theme.orbs.isEmpty()) return@LaunchedEffect
        var startNanos = 0L
        var lastDrawNanos = 0L
        val frameIntervalNanos = 33_333_333L // 30 FPS
        while (true) {
            withFrameNanos { now ->
                if (startNanos == 0L) startNanos = now
                if (now - lastDrawNanos >= frameIntervalNanos) {
                    lastDrawNanos = now
                    timeSec = (now - startNanos) / 1_000_000_000f
                }
            }
        }
    }

    Canvas(modifier = modifier.fillMaxSize()) {
        drawRect(color = theme.bg)
        if (!theme.isLiving || theme.orbs.isEmpty()) return@Canvas

        val maxDim = max(size.width, size.height)
        for (orb in theme.orbs) {
            val ox = (orb.x + sin(timeSec * orb.speedX + orb.phase) * orb.ampX) * size.width
            val oy = (orb.y + cos(timeSec * orb.speedY + orb.phase * 1.3f) * orb.ampY) * size.height
            val breathe = 1f + 0.12f * sin(timeSec * 0.7f + orb.phase)
            val rad = (orb.radius * maxDim * breathe).coerceAtLeast(1f)
            val pulse = 0.88f + 0.12f * cos(timeSec * 0.6f + orb.phase)
            val peakAlpha = (orb.alpha * pulse).coerceIn(0f, 1f)

            drawCircle(
                brush = Brush.radialGradient(
                    colorStops = arrayOf(
                        0.0f to orb.color.copy(alpha = peakAlpha),
                        0.45f to orb.color.copy(alpha = peakAlpha * 0.45f),
                        1.0f to Color.Transparent
                    ),
                    center = Offset(ox, oy),
                    radius = rad
                ),
                radius = rad,
                center = Offset(ox, oy)
            )
        }
    }
}
