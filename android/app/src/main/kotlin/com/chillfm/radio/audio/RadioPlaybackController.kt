package com.chillfm.radio.audio

import android.content.Context
import android.content.Intent
import android.net.TrafficStats
import android.os.Process
import androidx.core.content.ContextCompat
import com.chillfm.radio.data.DataSaverEngine
import com.chillfm.radio.data.LocalStore
import com.chillfm.radio.data.RadioRepository
import com.chillfm.radio.data.StreamSecurity
import com.chillfm.radio.model.AmbienceMode
import com.chillfm.radio.model.AppSettings
import com.chillfm.radio.model.PlaybackSnapshot
import com.chillfm.radio.model.PlaybackStatus
import com.chillfm.radio.model.RadioStation
import com.chillfm.radio.widget.WidgetUpdater
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/**
 * Unified playback state coordinator shared by the Compose UI, Media3 foreground service,
 * and Android Home Screen Widgets.
 */
class RadioPlaybackController(
    private val appContext: Context,
    val store: LocalStore,
    val repository: RadioRepository,
    val ambience: AmbienceEngine
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

    private val _settings = MutableStateFlow(store.getSettings())
    val settings: StateFlow<AppSettings> = _settings.asStateFlow()

    private val _favorites = MutableStateFlow(store.getFavorites())
    val favorites: StateFlow<List<RadioStation>> = _favorites.asStateFlow()

    private val _recents = MutableStateFlow(store.getRecents())
    val recents: StateFlow<List<RadioStation>> = _recents.asStateFlow()

    private val _customStations = MutableStateFlow(store.getCustomStations())
    val customStations: StateFlow<List<RadioStation>> = _customStations.asStateFlow()

    private val _queue = MutableStateFlow<List<RadioStation>>(emptyList())
    val queue: StateFlow<List<RadioStation>> = _queue.asStateFlow()

    private val _currentStation = MutableStateFlow<RadioStation?>(store.getLastStation())
    val currentStation: StateFlow<RadioStation?> = _currentStation.asStateFlow()

    private val _snapshot = MutableStateFlow(
        store.getLastStation()?.let { last ->
            PlaybackSnapshot(
                status = PlaybackStatus.IDLE.name,
                stationUuid = last.uuid,
                stationName = last.cleanName,
                country = last.cleanCountry,
                frequency = DataSaverEngine.stationFrequency(last.uuid.ifBlank { last.cleanName }),
                bitrateLabel = last.bitrateLabel,
                isDataSaverActive = _settings.value.dataSaverMode.maxBitrateKbps <= 64,
                sessionKbUsed = store.getTotalSavedKb()
            )
        } ?: PlaybackSnapshot(
            isDataSaverActive = _settings.value.dataSaverMode.maxBitrateKbps <= 64,
            sessionKbUsed = store.getTotalSavedKb()
        )
    )
    val snapshot: StateFlow<PlaybackSnapshot> = _snapshot.asStateFlow()

    private val _sleepTimerRemainingMin = MutableStateFlow<Int?>(null)
    val sleepTimerRemainingMin: StateFlow<Int?> = _sleepTimerRemainingMin.asStateFlow()

    private var sleepJob: Job? = null
    private var dataMeterJob: Job? = null
    private var lastRxBytes: Long = TrafficStats.getUidRxBytes(Process.myUid())
    private var consecutiveErrors = 0

    // Bound service callbacks
    var onServicePlayUrl: ((RadioStation, Float) -> Unit)? = null
    var onServicePause: (() -> Unit)? = null
    var onServiceResume: (() -> Unit)? = null
    var onServiceVolume: ((Float) -> Unit)? = null
    var onServiceRefreshNotification: (() -> Unit)? = null

    init {
        ambience.setVolume(_settings.value.ambienceVolume)
        startDataMeterLoop()
    }

    fun updateSettings(transform: (AppSettings) -> AppSettings) {
        val next = transform(_settings.value)
        _settings.value = next
        store.saveSettings(next)

        ambience.setVolume(next.ambienceVolume)
        ambience.setMode(next.ambienceMode)
        onServiceVolume?.invoke(next.volume)

        updateSnapshot {
            it.copy(isDataSaverActive = next.dataSaverMode.maxBitrateKbps <= 64)
        }
        WidgetUpdater.updateAll(appContext, _snapshot.value, next.widgetThemeId)
    }

    fun setQueue(stations: List<RadioStation>) {
        if (stations.isNotEmpty()) {
            _queue.value = stations
        }
    }

    fun playStation(station: RadioStation, newQueue: List<RadioStation>? = null) {
        if (StreamSecurity.validateStreamUrl(station.streamUrl).isFailure) {
            updateSnapshot {
                it.copy(
                    status = PlaybackStatus.ERROR.name,
                    errorMessage = "Blocked unsafe stream URL"
                )
            }
            return
        }

        if (!newQueue.isNullOrEmpty()) {
            _queue.value = newQueue
        }
        consecutiveErrors = 0
        _currentStation.value = station
        store.saveLastStation(station)
        recordRecent(station)

        val freq = DataSaverEngine.stationFrequency(station.uuid.ifBlank { station.cleanName })
        updateSnapshot {
            it.copy(
                status = PlaybackStatus.LOADING.name,
                stationUuid = station.uuid,
                stationName = station.cleanName,
                country = station.cleanCountry,
                frequency = freq,
                bitrateLabel = station.bitrateLabel,
                isDataSaverActive = _settings.value.dataSaverMode.maxBitrateKbps <= 64,
                errorMessage = null
            )
        }

        val callback = onServicePlayUrl
        if (callback != null) {
            callback.invoke(station, _settings.value.volume)
        } else {
            startForegroundAction(RadioPlaybackService.ACTION_PLAY_CURRENT)
        }
    }

    fun togglePlayPause() {
        val currentStatus = _snapshot.value.playbackStatus
        val station = _currentStation.value
        when {
            currentStatus == PlaybackStatus.PLAYING || currentStatus == PlaybackStatus.LOADING -> {
                onServicePause?.invoke() ?: startForegroundAction(RadioPlaybackService.ACTION_PAUSE)
                updateSnapshot { it.copy(status = PlaybackStatus.PAUSED.name) }
            }
            station != null -> {
                if (onServiceResume != null && currentStatus == PlaybackStatus.PAUSED) {
                    onServiceResume?.invoke()
                } else {
                    playStation(station)
                }
            }
            _queue.value.isNotEmpty() -> {
                playStation(_queue.value.first())
            }
            else -> {
                // Fetch a quick low-data station when user taps Play on the Home Widget cold
                scope.launch {
                    val list = repository.getTopStations(
                        mode = _settings.value.dataSaverMode,
                        country = _settings.value.selectedCountry,
                        limit = 25
                    )
                    if (list.isNotEmpty()) {
                        playStation(list.first(), list)
                    }
                }
            }
        }
    }

    fun nextStation() {
        val list = activeNavigationQueue()
        if (list.isEmpty()) {
            shuffleStation()
            return
        }
        val currentId = _currentStation.value?.uuid
        val idx = list.indexOfFirst { it.uuid == currentId }
        val next = list[(idx + 1).mod(list.size)]
        playStation(next, list)
    }

    fun previousStation() {
        val list = activeNavigationQueue()
        if (list.isEmpty()) return
        val currentId = _currentStation.value?.uuid
        val idx = list.indexOfFirst { it.uuid == currentId }
        val prev = list[(if (idx <= 0) list.size - 1 else idx - 1)]
        playStation(prev, list)
    }

    fun shuffleStation() {
        val list = activeNavigationQueue()
        if (list.isNotEmpty()) {
            val candidates = list.filter { it.uuid != _currentStation.value?.uuid }.ifEmpty { list }
            playStation(candidates.random(), list)
        } else {
            scope.launch {
                val fetched = repository.getTopStations(
                    mode = _settings.value.dataSaverMode,
                    country = _settings.value.selectedCountry,
                    limit = 35
                )
                if (fetched.isNotEmpty()) {
                    playStation(fetched.random(), fetched)
                }
            }
        }
    }

    fun toggleFavorite(station: RadioStation) {
        val current = _favorites.value.toMutableList()
        val existingIndex = current.indexOfFirst { it.uuid == station.uuid }
        if (existingIndex >= 0) {
            current.removeAt(existingIndex)
        } else {
            current.add(0, station)
        }
        _favorites.value = current
        store.saveFavorites(current)
    }

    fun isFavorite(stationUuid: String?): Boolean {
        if (stationUuid.isNullOrBlank()) return false
        return _favorites.value.any { it.uuid == stationUuid }
    }

    fun addCustomStation(name: String, rawUrl: String): Result<RadioStation> {
        val validated = StreamSecurity.validateStreamUrl(rawUrl).getOrElse {
            return Result.failure(it)
        }
        val station = RadioStation(
            uuid = "custom_${System.currentTimeMillis()}",
            name = name.trim().ifBlank { "Custom Radio" },
            url = validated,
            urlResolved = validated,
            country = "Custom",
            codec = "STREAM",
            isCustom = true
        )
        val updated = listOf(station) + _customStations.value
        _customStations.value = updated
        store.saveCustomStations(updated)
        return Result.success(station)
    }

    fun removeCustomStation(uuid: String) {
        val updated = _customStations.value.filterNot { it.uuid == uuid }
        _customStations.value = updated
        store.saveCustomStations(updated)
    }

    fun setSleepTimer(minutes: Int?) {
        sleepJob?.cancel()
        sleepJob = null
        if (minutes == null || minutes <= 0) {
            _sleepTimerRemainingMin.value = null
            return
        }
        _sleepTimerRemainingMin.value = minutes
        sleepJob = scope.launch {
            var remainingSec = minutes * 60
            val initialVol = _settings.value.volume
            while (remainingSec > 0) {
                delay(1000L)
                remainingSec--
                _sleepTimerRemainingMin.value = ((remainingSec + 59) / 60).coerceAtLeast(1)
                if (remainingSec in 1..10) {
                    onServiceVolume?.invoke(initialVol * (remainingSec / 10f))
                }
            }
            _sleepTimerRemainingMin.value = null
            onServicePause?.invoke()
            ambience.setMode(AmbienceMode.OFF)
            updateSettings { it.copy(ambienceModeId = AmbienceMode.OFF.id) }
            onServiceVolume?.invoke(initialVol)
            updateSnapshot { it.copy(status = PlaybackStatus.PAUSED.name) }
        }
    }

    fun resetDataUsage() {
        store.resetDataCounter()
        lastRxBytes = TrafficStats.getUidRxBytes(Process.myUid())
        updateSnapshot { it.copy(sessionKbUsed = 0L) }
    }

    // Called by RadioPlaybackService when ExoPlayer transitions state
    fun onPlayerStateChanged(status: PlaybackStatus, errorMessage: String? = null) {
        if (status == PlaybackStatus.PLAYING) {
            consecutiveErrors = 0
        }
        updateSnapshot {
            it.copy(
                status = status.name,
                errorMessage = errorMessage
            )
        }
        if (status == PlaybackStatus.ERROR && _settings.value.autoSkipBroken && consecutiveErrors < 3) {
            consecutiveErrors++
            scope.launch {
                delay(900L)
                nextStation()
            }
        }
    }

    private fun recordRecent(station: RadioStation) {
        val next = listOf(station) + _recents.value.filterNot { it.uuid == station.uuid }
        val trimmed = next.take(25)
        _recents.value = trimmed
        store.saveRecents(trimmed)
    }

    private fun activeNavigationQueue(): List<RadioStation> =
        _queue.value.ifEmpty { _favorites.value }.ifEmpty { _recents.value }

    private fun updateSnapshot(transform: (PlaybackSnapshot) -> PlaybackSnapshot) {
        val next = transform(_snapshot.value)
        _snapshot.value = next
        store.savePlaybackSnapshot(next)
        WidgetUpdater.updateAll(appContext, next, _settings.value.widgetThemeId)
        onServiceRefreshNotification?.invoke()
    }

    private fun startForegroundAction(action: String) {
        val intent = Intent(appContext, RadioPlaybackService::class.java).apply {
            this.action = action
        }
        runCatching {
            ContextCompat.startForegroundService(appContext, intent)
        }
    }

    private fun startDataMeterLoop() {
        dataMeterJob?.cancel()
        dataMeterJob = scope.launch {
            while (true) {
                delay(5_000L)
                if (_snapshot.value.playbackStatus == PlaybackStatus.PLAYING) {
                    val nowBytes = TrafficStats.getUidRxBytes(Process.myUid())
                    val deltaKb = if (nowBytes > 0 && lastRxBytes > 0 && nowBytes >= lastRxBytes) {
                        (nowBytes - lastRxBytes) / 1024L
                    } else {
                        val kbps = (_currentStation.value?.bitrate ?: 48).coerceAtLeast(32)
                        (kbps * 5L) / 8L
                    }
                    lastRxBytes = nowBytes
                    if (deltaKb > 0) {
                        store.addSessionKb(deltaKb)
                        _snapshot.value = _snapshot.value.copy(sessionKbUsed = store.getTotalSavedKb())
                    }
                } else {
                    lastRxBytes = TrafficStats.getUidRxBytes(Process.myUid())
                }
            }
        }
    }
}
