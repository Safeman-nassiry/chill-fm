package com.chillfm.radio.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Bedtime
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chillfm.radio.i18n.AppStrings
import com.chillfm.radio.i18n.Localization
import com.chillfm.radio.model.AmbienceMode
import com.chillfm.radio.model.MOOD_GENRES
import com.chillfm.radio.model.NavTab
import com.chillfm.radio.model.PlaybackSnapshot
import com.chillfm.radio.model.PlaybackStatus
import com.chillfm.radio.model.RadioStation
import com.chillfm.radio.ui.components.LivingBackdrop
import com.chillfm.radio.ui.theme.StudioThemeSpec
import com.chillfm.radio.ui.theme.StudioThemes

@Composable
fun ChillFmApp(
    viewModel: MainViewModel,
    onThemeModeChanged: (isDark: Boolean) -> Unit,
    onMoveToBackground: () -> Unit
) {
    val settings by viewModel.settings.collectAsState()
    val snapshot by viewModel.snapshot.collectAsState()
    val currentStation by viewModel.currentStation.collectAsState()
    val activeTab by viewModel.activeTab.collectAsState()
    val favorites by viewModel.favorites.collectAsState()
    val recents by viewModel.recents.collectAsState()
    val customStations by viewModel.customStations.collectAsState()
    val discoverStations by viewModel.discoverStations.collectAsState()
    val isDiscoverLoading by viewModel.isDiscoverLoading.collectAsState()
    val selectedMoodTag by viewModel.selectedMoodTag.collectAsState()
    val searchQuery by viewModel.searchQuery.collectAsState()
    val lowDataSearchOnly by viewModel.lowDataSearchOnly.collectAsState()
    val searchResults by viewModel.searchResults.collectAsState()
    val isSearching by viewModel.isSearching.collectAsState()
    val countries by viewModel.countries.collectAsState()
    val isCountriesLoading by viewModel.isCountriesLoading.collectAsState()
    val isCountryOpen by viewModel.isCountrySheetOpen.collectAsState()
    val isSettingsOpen by viewModel.isSettingsOpen.collectAsState()
    val sleepRemaining by viewModel.sleepTimerRemainingMin.collectAsState()

    val theme = StudioThemes.byId(settings.themeId)
    val strings = remember(settings.languageCode) { Localization.forCode(settings.languageCode) }

    LaunchedEffect(theme.isDark) {
        onThemeModeChanged(theme.isDark)
    }

    // System Back behavior: secondary tabs -> Tuner; Tuner while playing -> minimize to background
    BackHandler(enabled = !isSettingsOpen && !isCountryOpen && activeTab != NavTab.TUNER) {
        viewModel.selectTab(NavTab.TUNER)
    }
    BackHandler(
        enabled = !isSettingsOpen && !isCountryOpen && activeTab == NavTab.TUNER &&
            (snapshot.playbackStatus == PlaybackStatus.PLAYING || snapshot.playbackStatus == PlaybackStatus.LOADING)
    ) {
        onMoveToBackground()
    }

    val layoutDir = if (strings.isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr

    CompositionLocalProvider(LocalLayoutDirection provides layoutDir) {
        Box(modifier = Modifier.fillMaxSize()) {
            // 30 FPS Living Ambient Canvas (Daylight Mist by default)
            LivingBackdrop(theme = theme)

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .statusBarsPadding()
                    .navigationBarsPadding()
            ) {
                // Minimal Top Header
                TopHeaderBar(
                    theme = theme,
                    countryLabel = settings.selectedCountry ?: strings.global,
                    dataSaverBadge = if (settings.dataSaverMode.maxBitrateKbps <= 64) {
                        "${settings.dataSaverMode.maxBitrateKbps}k"
                    } else null,
                    onCountryClick = { viewModel.openCountryPicker() },
                    onQuickThemeClick = { viewModel.toggleQuickLightDark() },
                    onSettingsClick = { viewModel.openSettings() }
                )

                // Active Content Area
                Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                    when (activeTab) {
                        NavTab.TUNER -> TunerScreen(
                            theme = theme,
                            strings = strings,
                            snapshot = snapshot,
                            isFavorite = favorites.any { it.uuid == currentStation?.uuid },
                            volume = settings.volume,
                            ambienceActive = settings.ambienceMode != AmbienceMode.OFF,
                            sleepRemaining = sleepRemaining,
                            onTogglePlay = { viewModel.controller.togglePlayPause() },
                            onNext = { viewModel.controller.nextStation() },
                            onPrev = { viewModel.controller.previousStation() },
                            onShuffle = { viewModel.controller.shuffleStation() },
                            onToggleFavorite = { currentStation?.let { viewModel.controller.toggleFavorite(it) } },
                            onVolumeChange = { viewModel.setVolume(it) },
                            onCycleAmbience = {
                                val next = when (settings.ambienceMode) {
                                    AmbienceMode.OFF -> AmbienceMode.RAIN
                                    AmbienceMode.RAIN -> AmbienceMode.BROWN
                                    AmbienceMode.BROWN -> AmbienceMode.VINYL
                                    AmbienceMode.VINYL -> AmbienceMode.OFF
                                }
                                viewModel.setAmbienceMode(next)
                            },
                            onOpenSettings = { viewModel.openSettings() }
                        )

                        NavTab.DISCOVER -> DiscoverScreen(
                            theme = theme,
                            strings = strings,
                            stations = discoverStations,
                            isLoading = isDiscoverLoading,
                            selectedMood = selectedMoodTag,
                            currentUuid = currentStation?.uuid,
                            onSelectMood = { viewModel.loadDiscover(it) },
                            onStationClick = { viewModel.playStationAndOpenTuner(it, discoverStations) }
                        )

                        NavTab.SEARCH -> SearchScreen(
                            theme = theme,
                            strings = strings,
                            query = searchQuery,
                            lowDataOnly = lowDataSearchOnly,
                            results = searchResults,
                            isSearching = isSearching,
                            currentUuid = currentStation?.uuid,
                            onQueryChange = { viewModel.updateSearchQuery(it) },
                            onToggleLowData = { viewModel.toggleLowDataSearch() },
                            onStationClick = { viewModel.playStationAndOpenTuner(it, searchResults) }
                        )

                        NavTab.LIBRARY -> LibraryScreen(
                            theme = theme,
                            strings = strings,
                            favorites = favorites,
                            recents = recents,
                            custom = customStations,
                            currentUuid = currentStation?.uuid,
                            onStationClick = { station, list -> viewModel.playStationAndOpenTuner(station, list) },
                            onAddCustom = { name, url -> viewModel.controller.addCustomStation(name, url) },
                            onRemoveCustom = { viewModel.controller.removeCustomStation(it) }
                        )
                    }
                }

                // Minimal MiniPlayer on non-Tuner tabs
                if (activeTab != NavTab.TUNER && currentStation != null) {
                    MiniPlayerStrip(
                        theme = theme,
                        snapshot = snapshot,
                        onExpand = { viewModel.selectTab(NavTab.TUNER) },
                        onTogglePlay = { viewModel.controller.togglePlayPause() }
                    )
                }

                // Instagram-style Icon-Only Bottom Navigation
                BottomIconNav(
                    theme = theme,
                    activeTab = activeTab,
                    onSelect = { viewModel.selectTab(it) }
                )
            }

            if (isCountryOpen) {
                CountryPickerOverlay(
                    theme = theme,
                    strings = strings,
                    countries = countries,
                    isLoading = isCountriesLoading,
                    selectedCountry = settings.selectedCountry,
                    onSelect = { viewModel.selectCountryAndPlay(it) },
                    onClose = { viewModel.closeCountryPicker() }
                )
            }

            if (isSettingsOpen) {
                SettingsOverlay(
                    theme = theme,
                    strings = strings,
                    settings = settings,
                    snapshot = snapshot,
                    sleepRemainingMin = sleepRemaining,
                    viewModel = viewModel,
                    onClose = { viewModel.closeSettings() }
                )
            }
        }
    }
}

@Composable
private fun TopHeaderBar(
    theme: StudioThemeSpec,
    countryLabel: String,
    dataSaverBadge: String?,
    onCountryClick: () -> Unit,
    onQuickThemeClick: () -> Unit,
    onSettingsClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Row(
            modifier = Modifier
                .clickable(onClick = onCountryClick)
                .padding(vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                Icons.Rounded.Public,
                contentDescription = "Country",
                tint = theme.textMuted,
                modifier = Modifier.size(18.dp)
            )
            Spacer(Modifier.width(8.dp))
            Text(
                text = countryLabel,
                color = theme.text,
                fontSize = 15.sp,
                fontWeight = FontWeight.Medium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (dataSaverBadge != null) {
                Spacer(Modifier.width(8.dp))
                Text(
                    text = "· $dataSaverBadge",
                    color = theme.textSubtle,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium
                )
            }
        }

        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onQuickThemeClick) {
                Icon(
                    imageVector = if (theme.isDark) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                    contentDescription = "Toggle Theme",
                    tint = theme.textMuted,
                    modifier = Modifier.size(20.dp)
                )
            }
            IconButton(onClick = onSettingsClick) {
                Icon(
                    imageVector = Icons.Outlined.Tune,
                    contentDescription = "Settings",
                    tint = theme.text,
                    modifier = Modifier.size(21.dp)
                )
            }
        }
    }
}

@Composable
private fun TunerScreen(
    theme: StudioThemeSpec,
    strings: AppStrings,
    snapshot: PlaybackSnapshot,
    isFavorite: Boolean,
    volume: Float,
    ambienceActive: Boolean,
    sleepRemaining: Int?,
    onTogglePlay: () -> Unit,
    onNext: () -> Unit,
    onPrev: () -> Unit,
    onShuffle: () -> Unit,
    onToggleFavorite: () -> Unit,
    onVolumeChange: (Float) -> Unit,
    onCycleAmbience: () -> Unit,
    onOpenSettings: () -> Unit
) {
    val status = snapshot.playbackStatus
    val isPlaying = status == PlaybackStatus.PLAYING
    val isLoading = status == PlaybackStatus.LOADING

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Spacer(Modifier.weight(1.1f))

        // Giant Clean FM Frequency (Zero ruler, zero cards)
        Row(
            verticalAlignment = Alignment.Bottom,
            horizontalArrangement = Arrangement.Center
        ) {
            Text(
                text = snapshot.frequency.ifBlank { "98.4" },
                color = theme.text,
                fontSize = 80.sp,
                fontWeight = FontWeight.Black,
                letterSpacing = (-3.2).sp,
                lineHeight = 82.sp
            )
            Spacer(Modifier.width(6.dp))
            Text(
                text = "FM",
                color = theme.textSubtle,
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = 2.4.sp,
                modifier = Modifier.padding(bottom = 14.dp)
            )
        }

        Spacer(Modifier.height(22.dp))

        // Dedicated Spacious Station Name Stage
        Text(
            text = snapshot.stationName.ifBlank { "Chill FM" },
            color = theme.text,
            fontSize = 20.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(Modifier.height(8.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            if (isPlaying) {
                Box(
                    modifier = Modifier
                        .size(7.dp)
                        .clip(CircleShape)
                        .background(theme.live)
                )
                Spacer(Modifier.width(7.dp))
            }
            val metaParts = buildList {
                if (isLoading) add(strings.connecting)
                add(snapshot.country.ifBlank { strings.global })
                if (snapshot.bitrateLabel.isNotBlank()) add(snapshot.bitrateLabel)
            }
            Text(
                text = metaParts.joinToString(" · "),
                color = theme.textMuted,
                fontSize = 13.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }

        Spacer(Modifier.weight(1.2f))

        // Clean Transport Controls
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            IconButton(onClick = onShuffle) {
                Icon(Icons.Rounded.Shuffle, contentDescription = "Shuffle", tint = theme.textMuted, modifier = Modifier.size(22.dp))
            }
            IconButton(onClick = onPrev) {
                Icon(Icons.Rounded.SkipPrevious, contentDescription = "Previous", tint = theme.text, modifier = Modifier.size(28.dp))
            }
            Box(
                modifier = Modifier
                    .size(72.dp)
                    .clip(CircleShape)
                    .background(theme.accent)
                    .clickable(onClick = onTogglePlay),
                contentAlignment = Alignment.Center
            ) {
                if (isLoading) {
                    CircularProgressIndicator(
                        color = theme.accentFg,
                        strokeWidth = 2.5.dp,
                        modifier = Modifier.size(26.dp)
                    )
                } else {
                    Icon(
                        imageVector = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                        contentDescription = if (isPlaying) "Pause" else "Play",
                        tint = theme.accentFg,
                        modifier = Modifier.size(34.dp)
                    )
                }
            }
            IconButton(onClick = onNext) {
                Icon(Icons.Rounded.SkipNext, contentDescription = "Next", tint = theme.text, modifier = Modifier.size(28.dp))
            }
            IconButton(onClick = onToggleFavorite) {
                Icon(
                    imageVector = if (isFavorite) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,
                    contentDescription = "Favorite",
                    tint = if (isFavorite) theme.heart else theme.textMuted,
                    modifier = Modifier.size(22.dp)
                )
            }
        }

        Spacer(Modifier.height(26.dp))

        // Slim Volume + Zero-Data Ambience & Sleep Timer row
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                Icons.AutoMirrored.Rounded.VolumeUp,
                contentDescription = null,
                tint = theme.textMuted,
                modifier = Modifier.size(18.dp)
            )
            Slider(
                value = volume,
                onValueChange = onVolumeChange,
                modifier = Modifier
                    .weight(1f)
                    .padding(horizontal = 8.dp),
                colors = SliderDefaults.colors(
                    thumbColor = theme.accent,
                    activeTrackColor = theme.accent,
                    inactiveTrackColor = theme.hairline
                )
            )
            IconButton(onClick = onCycleAmbience) {
                Icon(
                    Icons.Rounded.GraphicEq,
                    contentDescription = "Ambience",
                    tint = if (ambienceActive) theme.text else theme.textSubtle,
                    modifier = Modifier.size(20.dp)
                )
            }
            IconButton(onClick = onOpenSettings) {
                Icon(
                    Icons.Rounded.Bedtime,
                    contentDescription = "Sleep Timer",
                    tint = if (sleepRemaining != null) theme.text else theme.textSubtle,
                    modifier = Modifier.size(19.dp)
                )
            }
        }

        Spacer(Modifier.height(14.dp))
    }
}

@Composable
private fun DiscoverScreen(
    theme: StudioThemeSpec,
    strings: AppStrings,
    stations: List<RadioStation>,
    isLoading: Boolean,
    selectedMood: String?,
    currentUuid: String?,
    onSelectMood: (String?) -> Unit,
    onStationClick: (RadioStation) -> Unit
) {
    Column(modifier = Modifier.fillMaxSize()) {
        // Horizontal minimalist mood strip (no bulky pills)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            MoodTabText(
                label = strings.topStations,
                selected = selectedMood == null,
                theme = theme,
                onClick = { onSelectMood(null) }
            )
            MOOD_GENRES.forEach { mood ->
                MoodTabText(
                    label = mood.label,
                    selected = selectedMood == mood.tag,
                    theme = theme,
                    onClick = { onSelectMood(mood.tag) }
                )
            }
        }
        HorizontalDivider(color = theme.hairline)

        if (isLoading && stations.isEmpty()) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = theme.accent, strokeWidth = 2.dp)
            }
        } else {
            LazyColumn(modifier = Modifier.fillMaxSize()) {
                items(stations, key = { it.uuid.ifBlank { it.streamUrl } }) { st ->
                    CleanStationRow(
                        station = st,
                        isActive = st.uuid == currentUuid,
                        theme = theme,
                        onClick = { onStationClick(st) }
                    )
                }
            }
        }
    }
}

@Composable
private fun SearchScreen(
    theme: StudioThemeSpec,
    strings: AppStrings,
    query: String,
    lowDataOnly: Boolean,
    results: List<RadioStation>,
    isSearching: Boolean,
    currentUuid: String?,
    onQueryChange: (String) -> Unit,
    onToggleLowData: () -> Unit,
    onStationClick: (RadioStation) -> Unit
) {
    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            BasicTextField(
                value = query,
                onValueChange = onQueryChange,
                singleLine = true,
                textStyle = TextStyle(color = theme.text, fontSize = 16.sp),
                cursorBrush = SolidColor(theme.accent),
                modifier = Modifier.weight(1f),
                decorationBox = { inner ->
                    if (query.isEmpty()) {
                        Text(strings.searchStations, color = theme.textSubtle, fontSize = 16.sp)
                    }
                    inner()
                }
            )
            Spacer(Modifier.width(10.dp))
            Text(
                text = strings.lowDataOnly,
                color = if (lowDataOnly) theme.text else theme.textSubtle,
                fontWeight = if (lowDataOnly) FontWeight.Bold else FontWeight.Normal,
                fontSize = 12.sp,
                modifier = Modifier
                    .clickable(onClick = onToggleLowData)
                    .padding(vertical = 6.dp, horizontal = 4.dp)
            )
        }
        HorizontalDivider(color = theme.hairline)

        when {
            isSearching -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = theme.accent, strokeWidth = 2.dp)
            }
            query.trim().length < 2 -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(strings.emptySearch, color = theme.textSubtle, fontSize = 14.sp)
            }
            results.isEmpty() -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(strings.noResults, color = theme.textSubtle, fontSize = 14.sp)
            }
            else -> LazyColumn(modifier = Modifier.fillMaxSize()) {
                items(results, key = { it.uuid.ifBlank { it.streamUrl } }) { st ->
                    CleanStationRow(
                        station = st,
                        isActive = st.uuid == currentUuid,
                        theme = theme,
                        onClick = { onStationClick(st) }
                    )
                }
            }
        }
    }
}

@Composable
private fun LibraryScreen(
    theme: StudioThemeSpec,
    strings: AppStrings,
    favorites: List<RadioStation>,
    recents: List<RadioStation>,
    custom: List<RadioStation>,
    currentUuid: String?,
    onStationClick: (RadioStation, List<RadioStation>) -> Unit,
    onAddCustom: (String, String) -> Result<RadioStation>,
    onRemoveCustom: (String) -> Unit
) {
    var segment by remember { mutableIntStateOf(0) }
    var customName by remember { mutableStateOf("") }
    var customUrl by remember { mutableStateOf("") }
    var customError by remember { mutableStateOf<String?>(null) }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(22.dp)
        ) {
            MoodTabText(strings.favorites, segment == 0, theme) { segment = 0 }
            MoodTabText(strings.recents, segment == 1, theme) { segment = 1 }
            MoodTabText(strings.customStreams, segment == 2, theme) { segment = 2 }
        }
        HorizontalDivider(color = theme.hairline)

        if (segment == 2) {
            Column(modifier = Modifier.padding(horizontal = 20.dp, vertical = 12.dp)) {
                BasicTextField(
                    value = customName,
                    onValueChange = { customName = it; customError = null },
                    singleLine = true,
                    textStyle = TextStyle(color = theme.text, fontSize = 14.sp),
                    cursorBrush = SolidColor(theme.accent),
                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                    decorationBox = { inner ->
                        if (customName.isEmpty()) Text(strings.stationNameHint, color = theme.textSubtle, fontSize = 14.sp)
                        inner()
                    }
                )
                HorizontalDivider(color = theme.hairline)
                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    BasicTextField(
                        value = customUrl,
                        onValueChange = { customUrl = it; customError = null },
                        singleLine = true,
                        textStyle = TextStyle(color = theme.text, fontSize = 14.sp),
                        cursorBrush = SolidColor(theme.accent),
                        modifier = Modifier.weight(1f).padding(vertical = 8.dp),
                        decorationBox = { inner ->
                            if (customUrl.isEmpty()) Text(strings.streamUrlHint, color = theme.textSubtle, fontSize = 14.sp)
                            inner()
                        }
                    )
                    IconButton(onClick = {
                        val res = onAddCustom(customName, customUrl)
                        if (res.isSuccess) {
                            customName = ""
                            customUrl = ""
                            customError = null
                        } else {
                            customError = res.exceptionOrNull()?.message
                        }
                    }) {
                        Icon(Icons.Rounded.Add, contentDescription = strings.add, tint = theme.accent)
                    }
                }
                HorizontalDivider(color = theme.hairline)
                if (customError != null) {
                    Text(customError!!, color = theme.heart, fontSize = 12.sp, modifier = Modifier.padding(top = 6.dp))
                }
            }
        }

        val activeList = when (segment) {
            0 -> favorites
            1 -> recents
            else -> custom
        }

        if (activeList.isEmpty()) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(
                    text = if (segment == 0) strings.emptyFavorites else if (segment == 1) strings.emptyRecents else strings.addCustomStream,
                    color = theme.textSubtle,
                    fontSize = 14.sp
                )
            }
        } else {
            LazyColumn(modifier = Modifier.fillMaxSize()) {
                items(activeList, key = { it.uuid.ifBlank { it.streamUrl } }) { st ->
                    CleanStationRow(
                        station = st,
                        isActive = st.uuid == currentUuid,
                        theme = theme,
                        trailingDelete = if (segment == 2) { { onRemoveCustom(st.uuid) } } else null,
                        onClick = { onStationClick(st, activeList) }
                    )
                }
            }
        }
    }
}

@Composable
private fun CleanStationRow(
    station: RadioStation,
    isActive: Boolean,
    theme: StudioThemeSpec,
    trailingDelete: (() -> Unit)? = null,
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
                .padding(vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                if (isActive) {
                    Box(
                        Modifier
                            .size(7.dp)
                            .clip(CircleShape)
                            .background(theme.live)
                    )
                    Spacer(Modifier.width(10.dp))
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = station.cleanName,
                        color = theme.text,
                        fontSize = 15.sp,
                        fontWeight = if (isActive) FontWeight.SemiBold else FontWeight.Normal,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(Modifier.height(2.dp))
                    val sub = buildList {
                        add(station.cleanCountry)
                        if (station.bitrateLabel.isNotBlank()) add(station.bitrateLabel)
                    }.joinToString(" · ")
                    Text(
                        text = sub,
                        color = theme.textMuted,
                        fontSize = 12.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            if (trailingDelete != null) {
                IconButton(onClick = trailingDelete) {
                    Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete", tint = theme.textSubtle, modifier = Modifier.size(18.dp))
                }
            }
        }
        HorizontalDivider(color = theme.hairline)
    }
}

@Composable
private fun MoodTabText(
    label: String,
    selected: Boolean,
    theme: StudioThemeSpec,
    onClick: () -> Unit
) {
    Text(
        text = label,
        color = if (selected) theme.text else theme.textMuted,
        fontSize = 14.sp,
        fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
        modifier = Modifier
            .clickable(onClick = onClick)
            .padding(vertical = 4.dp)
    )
}

@Composable
private fun MiniPlayerStrip(
    theme: StudioThemeSpec,
    snapshot: PlaybackSnapshot,
    onExpand: () -> Unit,
    onTogglePlay: () -> Unit
) {
    val isPlaying = snapshot.playbackStatus == PlaybackStatus.PLAYING
    Column(modifier = Modifier.fillMaxWidth()) {
        HorizontalDivider(color = theme.hairline)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onExpand)
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                if (isPlaying) {
                    Box(Modifier.size(7.dp).clip(CircleShape).background(theme.live))
                    Spacer(Modifier.width(8.dp))
                }
                Text(
                    text = "${snapshot.frequency} · ${snapshot.stationName}",
                    color = theme.text,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Medium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            IconButton(onClick = onTogglePlay) {
                Icon(
                    imageVector = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                    contentDescription = "Play or Pause",
                    tint = theme.text,
                    modifier = Modifier.size(24.dp)
                )
            }
        }
    }
}

@Composable
private fun BottomIconNav(
    theme: StudioThemeSpec,
    activeTab: NavTab,
    onSelect: (NavTab) -> Unit
) {
    Column(modifier = Modifier.fillMaxWidth()) {
        HorizontalDivider(color = theme.hairline)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            val items = listOf(
                Triple(NavTab.TUNER, Icons.Rounded.Radio, Icons.Rounded.Radio),
                Triple(NavTab.DISCOVER, Icons.Rounded.Explore, Icons.Outlined.Explore),
                Triple(NavTab.SEARCH, Icons.Rounded.Search, Icons.Outlined.Search),
                Triple(NavTab.LIBRARY, Icons.Rounded.Favorite, Icons.Outlined.FavoriteBorder)
            )
            items.forEach { (tab, activeIcon, inactiveIcon) ->
                val selected = activeTab == tab
                IconButton(onClick = { onSelect(tab) }) {
                    Icon(
                        imageVector = if (selected) activeIcon else inactiveIcon,
                        contentDescription = tab.name,
                        tint = if (selected) theme.text else theme.textSubtle,
                        modifier = Modifier.size(25.dp)
                    )
                }
            }
        }
    }
}
