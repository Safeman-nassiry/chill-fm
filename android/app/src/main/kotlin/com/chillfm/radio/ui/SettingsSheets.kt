package com.chillfm.radio.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chillfm.radio.i18n.AppStrings
import com.chillfm.radio.i18n.Localization
import com.chillfm.radio.model.AmbienceMode
import com.chillfm.radio.model.AppSettings
import com.chillfm.radio.model.CountryItem
import com.chillfm.radio.model.DataSaverMode
import com.chillfm.radio.model.PlaybackSnapshot
import com.chillfm.radio.model.SLEEP_TIMER_MINUTES
import com.chillfm.radio.ui.theme.StudioThemeSpec
import com.chillfm.radio.ui.theme.StudioThemes
import java.util.Locale

private enum class SettingsRoute {
    HUB,
    DATA_SAVER,
    APPEARANCE,
    AUDIO,
    WIDGETS,
    LANGUAGE,
    ABOUT
}

@Composable
fun CountryPickerOverlay(
    theme: StudioThemeSpec,
    strings: AppStrings,
    countries: List<CountryItem>,
    isLoading: Boolean,
    selectedCountry: String?,
    onSelect: (String?) -> Unit,
    onClose: () -> Unit
) {
    BackHandler(onBack = onClose)
    var query by remember { mutableStateOf("") }
    val filtered = remember(countries, query) {
        if (query.isBlank()) countries
        else countries.filter { it.name.contains(query.trim(), ignoreCase = true) }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(theme.bg)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = strings.selectCountry,
                color = theme.text,
                fontSize = 18.sp,
                fontWeight = FontWeight.SemiBold
            )
            IconButton(onClick = onClose) {
                Icon(Icons.Rounded.Close, contentDescription = "Close", tint = theme.textMuted)
            }
        }

        // Minimal underline search input
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 12.dp)
        ) {
            BasicTextField(
                value = query,
                onValueChange = { query = it },
                singleLine = true,
                textStyle = TextStyle(color = theme.text, fontSize = 15.sp),
                cursorBrush = SolidColor(theme.accent),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 10.dp),
                decorationBox = { inner ->
                    if (query.isEmpty()) {
                        Text(strings.searchCountries, color = theme.textSubtle, fontSize = 15.sp)
                    }
                    inner()
                }
            )
            HorizontalDivider(
                modifier = Modifier.align(Alignment.BottomCenter),
                color = theme.hairline
            )
        }

        if (isLoading && countries.isEmpty()) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = theme.accent, strokeWidth = 2.dp)
            }
        } else {
            LazyColumn(modifier = Modifier.fillMaxSize()) {
                item {
                    CountryRow(
                        name = strings.worldwide,
                        count = null,
                        selected = selectedCountry == null,
                        theme = theme,
                        onClick = { onSelect(null) }
                    )
                }
                items(filtered, key = { it.name }) { item ->
                    CountryRow(
                        name = item.name,
                        count = item.stationCount,
                        selected = selectedCountry.equals(item.name, ignoreCase = true),
                        theme = theme,
                        onClick = { onSelect(item.name) }
                    )
                }
            }
        }
    }
}

@Composable
private fun CountryRow(
    name: String,
    count: Int?,
    selected: Boolean,
    theme: StudioThemeSpec,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 20.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 15.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = name,
                color = theme.text,
                fontSize = 15.sp,
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f)
            )
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                if (count != null) {
                    Text(
                        text = String.format(Locale.US, "%,d", count),
                        color = theme.textSubtle,
                        fontSize = 12.sp
                    )
                }
                if (selected) {
                    Icon(
                        Icons.Rounded.Check,
                        contentDescription = null,
                        tint = theme.accent,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
        }
        HorizontalDivider(color = theme.hairline)
    }
}

@Composable
fun SettingsOverlay(
    theme: StudioThemeSpec,
    strings: AppStrings,
    settings: AppSettings,
    snapshot: PlaybackSnapshot,
    sleepRemainingMin: Int?,
    viewModel: MainViewModel,
    onClose: () -> Unit
) {
    var route by remember { mutableStateOf(SettingsRoute.HUB) }

    BackHandler {
        if (route != SettingsRoute.HUB) {
            route = SettingsRoute.HUB
        } else {
            onClose()
        }
    }

    val title = when (route) {
        SettingsRoute.HUB -> strings.settings
        SettingsRoute.DATA_SAVER -> strings.dataAndQuality
        SettingsRoute.APPEARANCE -> strings.appearance
        SettingsRoute.AUDIO -> strings.audioAndAmbience
        SettingsRoute.WIDGETS -> strings.homeWidgets
        SettingsRoute.LANGUAGE -> strings.language
        SettingsRoute.ABOUT -> strings.about
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(theme.bg)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (route != SettingsRoute.HUB) {
                    IconButton(onClick = { route = SettingsRoute.HUB }) {
                        Icon(
                            Icons.AutoMirrored.Rounded.ArrowBack,
                            contentDescription = "Back",
                            tint = theme.text
                        )
                    }
                } else {
                    Spacer(Modifier.width(10.dp))
                }
                Text(
                    text = title,
                    color = theme.text,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
            IconButton(onClick = onClose) {
                Icon(Icons.Rounded.Close, contentDescription = "Close", tint = theme.textMuted)
            }
        }

        HorizontalDivider(color = theme.hairline)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 8.dp)
        ) {
            when (route) {
                SettingsRoute.HUB -> {
                    SettingsNavRow(
                        label = strings.dataAndQuality,
                        value = "${settings.dataSaverMode.approxMbPerHour} MB/h",
                        theme = theme,
                        onClick = { route = SettingsRoute.DATA_SAVER }
                    )
                    SettingsNavRow(
                        label = strings.appearance,
                        value = theme.name,
                        theme = theme,
                        onClick = { route = SettingsRoute.APPEARANCE }
                    )
                    SettingsNavRow(
                        label = strings.homeWidgets,
                        value = StudioThemes.byId(settings.widgetThemeId).name,
                        theme = theme,
                        onClick = { route = SettingsRoute.WIDGETS }
                    )
                    SettingsNavRow(
                        label = strings.audioAndAmbience,
                        value = settings.ambienceMode.name.lowercase().replaceFirstChar { it.uppercase() },
                        theme = theme,
                        onClick = { route = SettingsRoute.AUDIO }
                    )
                    SettingsNavRow(
                        label = strings.language,
                        value = Localization.supportedLanguages.firstOrNull { it.first == settings.languageCode }?.second ?: "English",
                        theme = theme,
                        onClick = { route = SettingsRoute.LANGUAGE }
                    )
                    SettingsNavRow(
                        label = strings.about,
                        value = "v1.1.1",
                        theme = theme,
                        onClick = { route = SettingsRoute.ABOUT }
                    )
                }

                SettingsRoute.DATA_SAVER -> {
                    DataSaverSubPage(
                        theme = theme,
                        strings = strings,
                        settings = settings,
                        snapshot = snapshot,
                        onModeSelect = { viewModel.setDataSaverMode(it) },
                        onAutoCellularToggle = { viewModel.setAutoCellularSaver(it) },
                        onResetData = { viewModel.resetDataCounter() }
                    )
                }

                SettingsRoute.APPEARANCE -> {
                    SectionLabel(strings.livingMotion, theme)
                    StudioThemes.living.forEach { t ->
                        ThemeSwatchRow(
                            item = t,
                            selected = settings.themeId == t.id,
                            theme = theme,
                            onClick = { viewModel.setTheme(t.id) }
                        )
                    }
                    Spacer(Modifier.height(16.dp))
                    SectionLabel(strings.minimalSolid, theme)
                    StudioThemes.minimal.forEach { t ->
                        ThemeSwatchRow(
                            item = t,
                            selected = settings.themeId == t.id,
                            theme = theme,
                            onClick = { viewModel.setTheme(t.id) }
                        )
                    }
                }

                SettingsRoute.WIDGETS -> {
                    HomeWidgetsSubPage(
                        theme = theme,
                        strings = strings,
                        snapshot = snapshot,
                        selectedWidgetThemeId = settings.widgetThemeId,
                        onSelectWidgetTheme = { viewModel.setWidgetTheme(it) }
                    )
                }

                SettingsRoute.AUDIO -> {
                    AudioSubPage(
                        theme = theme,
                        strings = strings,
                        settings = settings,
                        sleepRemainingMin = sleepRemainingMin,
                        onAmbienceMode = { viewModel.setAmbienceMode(it) },
                        onAmbienceVolume = { viewModel.setAmbienceVolume(it) },
                        onSleepMinutes = { viewModel.setSleepTimer(it) },
                        onAutoSkipToggle = { viewModel.setAutoSkip(it) }
                    )
                }

                SettingsRoute.LANGUAGE -> {
                    Localization.supportedLanguages.forEach { (code, label) ->
                        SimpleCheckRow(
                            label = label,
                            selected = settings.languageCode == code,
                            theme = theme,
                            onClick = { viewModel.setLanguage(code) }
                        )
                    }
                }

                SettingsRoute.ABOUT -> {
                    Spacer(Modifier.height(12.dp))
                    Text("Chill FM", color = theme.text, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text("v1.1.1 · Android Native (Kotlin + Media3)", color = theme.textMuted, fontSize = 13.sp)
                    Spacer(Modifier.height(18.dp))
                    Text(strings.privacyNote, color = theme.textMuted, fontSize = 14.sp, lineHeight = 22.sp)
                    Spacer(Modifier.height(18.dp))
                    Text("MIT License · Powered by Radio Browser", color = theme.textSubtle, fontSize = 12.sp)
                }
            }
            Spacer(Modifier.height(28.dp))
        }
    }
}

@Composable
private fun DataSaverSubPage(
    theme: StudioThemeSpec,
    strings: AppStrings,
    settings: AppSettings,
    snapshot: PlaybackSnapshot,
    onModeSelect: (DataSaverMode) -> Unit,
    onAutoCellularToggle: (Boolean) -> Unit,
    onResetData: () -> Unit
) {
    val mbUsed = snapshot.sessionKbUsed / 1024.0
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Column {
            Text(strings.sessionData, color = theme.textMuted, fontSize = 12.sp)
            Text(
                text = String.format(Locale.US, "%.2f MB", mbUsed),
                color = theme.text,
                fontSize = 26.sp,
                fontWeight = FontWeight.Bold
            )
        }
        Text(
            text = strings.reset,
            color = theme.textMuted,
            fontSize = 13.sp,
            fontWeight = FontWeight.Medium,
            modifier = Modifier
                .clickable(onClick = onResetData)
                .padding(8.dp)
        )
    }
    HorizontalDivider(color = theme.hairline)

    val modes = listOf(
        Triple(DataSaverMode.ULTRA_SAVER, strings.ultraSaver, "≤ 48 kbps AAC+ · ~18 MB/h"),
        Triple(DataSaverMode.DATA_SAVER, strings.dataSaver, "≤ 64 kbps AAC · ~28 MB/h"),
        Triple(DataSaverMode.BALANCED, strings.balanced, "≤ 128 kbps · ~56 MB/h"),
        Triple(DataSaverMode.HIGH, strings.highQuality, "Best available · ~115 MB/h")
    )
    modes.forEach { (mode, label, desc) ->
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clickable { onModeSelect(mode) }
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 15.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        label,
                        color = theme.text,
                        fontSize = 15.sp,
                        fontWeight = if (settings.dataSaverMode == mode) FontWeight.SemiBold else FontWeight.Normal
                    )
                    Text(desc, color = theme.textMuted, fontSize = 12.sp)
                }
                if (settings.dataSaverMode == mode) {
                    Icon(Icons.Rounded.Check, contentDescription = null, tint = theme.accent, modifier = Modifier.size(18.dp))
                }
            }
            HorizontalDivider(color = theme.hairline)
        }
    }

    ToggleRow(
        label = strings.autoCellular,
        checked = settings.autoCellularSaver,
        theme = theme,
        onCheckedChange = onAutoCellularToggle
    )
}

@Composable
private fun HomeWidgetsSubPage(
    theme: StudioThemeSpec,
    strings: AppStrings,
    snapshot: PlaybackSnapshot,
    selectedWidgetThemeId: String,
    onSelectWidgetTheme: (String) -> Unit
) {
    val previewTheme = StudioThemes.byId(selectedWidgetThemeId)
    Spacer(Modifier.height(12.dp))

    // Live Preview of the 4x1 Floating Capsule Widget
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(74.dp)
            .clip(RoundedCornerShape(22.dp))
            .background(Brush.linearGradient(previewTheme.swatchColors))
            .border(1.dp, previewTheme.hairline, RoundedCornerShape(22.dp))
            .padding(horizontal = 18.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier
                        .size(7.dp)
                        .clip(CircleShape)
                        .background(previewTheme.live)
                )
                Spacer(Modifier.width(6.dp))
                Text(
                    snapshot.frequency,
                    color = previewTheme.text,
                    fontSize = 22.sp,
                    fontWeight = FontWeight.Black
                )
                Spacer(Modifier.width(4.dp))
                Text("FM", color = previewTheme.textMuted, fontSize = 10.sp, fontWeight = FontWeight.SemiBold)
            }
            Text(
                snapshot.stationName,
                color = previewTheme.textMuted,
                fontSize = 12.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Icon(Icons.Rounded.SkipPrevious, null, tint = previewTheme.text, modifier = Modifier.size(20.dp))
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .background(previewTheme.accent),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Rounded.PlayArrow, null, tint = previewTheme.accentFg, modifier = Modifier.size(20.dp))
            }
            Icon(Icons.Rounded.SkipNext, null, tint = previewTheme.text, modifier = Modifier.size(20.dp))
        }
    }

    Spacer(Modifier.height(12.dp))
    Text(strings.widgetTip, color = theme.textMuted, fontSize = 12.sp, lineHeight = 18.sp)
    Spacer(Modifier.height(16.dp))
    SectionLabel(strings.widgetTheme, theme)

    StudioThemes.widgetThemes.forEach { wTheme ->
        ThemeSwatchRow(
            item = wTheme,
            selected = selectedWidgetThemeId == wTheme.id,
            theme = theme,
            onClick = { onSelectWidgetTheme(wTheme.id) }
        )
    }
}

@Composable
private fun AudioSubPage(
    theme: StudioThemeSpec,
    strings: AppStrings,
    settings: AppSettings,
    sleepRemainingMin: Int?,
    onAmbienceMode: (AmbienceMode) -> Unit,
    onAmbienceVolume: (Float) -> Unit,
    onSleepMinutes: (Int?) -> Unit,
    onAutoSkipToggle: (Boolean) -> Unit
) {
    Spacer(Modifier.height(10.dp))
    SectionLabel(strings.ambience, theme)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        val opts = listOf(
            AmbienceMode.OFF to strings.ambienceOff,
            AmbienceMode.BROWN to strings.ambienceBrown,
            AmbienceMode.RAIN to strings.ambienceRain,
            AmbienceMode.VINYL to strings.ambienceVinyl
        )
        opts.forEach { (mode, label) ->
            val selected = settings.ambienceMode == mode
            Text(
                text = label,
                color = if (selected) theme.text else theme.textMuted,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
                fontSize = 14.sp,
                modifier = Modifier
                    .clickable { onAmbienceMode(mode) }
                    .padding(vertical = 8.dp, horizontal = 6.dp)
            )
        }
    }
    if (settings.ambienceMode != AmbienceMode.OFF) {
        Slider(
            value = settings.ambienceVolume,
            onValueChange = onAmbienceVolume,
            colors = SliderDefaults.colors(
                thumbColor = theme.accent,
                activeTrackColor = theme.accent,
                inactiveTrackColor = theme.hairline
            )
        )
    }
    HorizontalDivider(color = theme.hairline)

    Spacer(Modifier.height(14.dp))
    SectionLabel(
        if (sleepRemainingMin != null) "${strings.sleepTimer} · ${sleepRemainingMin}m" else strings.sleepTimer,
        theme
    )
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        SLEEP_TIMER_MINUTES.forEach { mins ->
            val active = (mins == null && sleepRemainingMin == null) || (mins != null && sleepRemainingMin == mins)
            Text(
                text = if (mins == null) strings.off else "${mins}m",
                color = if (active) theme.text else theme.textMuted,
                fontWeight = if (active) FontWeight.Bold else FontWeight.Normal,
                fontSize = 14.sp,
                modifier = Modifier
                    .clickable { onSleepMinutes(mins) }
                    .padding(vertical = 8.dp, horizontal = 4.dp)
            )
        }
    }
    HorizontalDivider(color = theme.hairline)

    ToggleRow(
        label = strings.autoSkip,
        checked = settings.autoSkipBroken,
        theme = theme,
        onCheckedChange = onAutoSkipToggle
    )
}

@Composable
private fun SettingsNavRow(
    label: String,
    value: String,
    theme: StudioThemeSpec,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 17.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, color = theme.text, fontSize = 15.sp, fontWeight = FontWeight.Medium)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(value, color = theme.textMuted, fontSize = 13.sp)
                Spacer(Modifier.width(6.dp))
                Icon(
                    Icons.AutoMirrored.Rounded.KeyboardArrowRight,
                    contentDescription = null,
                    tint = theme.textSubtle,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
        HorizontalDivider(color = theme.hairline)
    }
}

@Composable
private fun ThemeSwatchRow(
    item: StudioThemeSpec,
    selected: Boolean,
    theme: StudioThemeSpec,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 13.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(26.dp)
                        .clip(CircleShape)
                        .background(Brush.linearGradient(item.swatchColors))
                        .border(1.dp, theme.hairline, CircleShape)
                )
                Spacer(Modifier.width(14.dp))
                Text(
                    item.name,
                    color = theme.text,
                    fontSize = 15.sp,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal
                )
            }
            if (selected) {
                Icon(Icons.Rounded.Check, contentDescription = null, tint = theme.accent, modifier = Modifier.size(18.dp))
            }
        }
        HorizontalDivider(color = theme.hairline)
    }
}

@Composable
private fun SimpleCheckRow(
    label: String,
    selected: Boolean,
    theme: StudioThemeSpec,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                label,
                color = theme.text,
                fontSize = 15.sp,
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal
            )
            if (selected) {
                Icon(Icons.Rounded.Check, contentDescription = null, tint = theme.accent, modifier = Modifier.size(18.dp))
            }
        }
        HorizontalDivider(color = theme.hairline)
    }
}

@Composable
private fun ToggleRow(
    label: String,
    checked: Boolean,
    theme: StudioThemeSpec,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, color = theme.text, fontSize = 15.sp, modifier = Modifier.weight(1f))
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = theme.accentFg,
                checkedTrackColor = theme.accent
            )
        )
    }
    HorizontalDivider(color = theme.hairline)
}

@Composable
private fun SectionLabel(text: String, theme: StudioThemeSpec) {
    Text(
        text = text.uppercase(),
        color = theme.textSubtle,
        fontSize = 11.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = 1.4.sp,
        modifier = Modifier.padding(vertical = 8.dp)
    )
}
