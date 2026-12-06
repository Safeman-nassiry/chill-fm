package com.chillfm.radio.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.chillfm.radio.ChillFmApplication
import com.chillfm.radio.model.AmbienceMode
import com.chillfm.radio.model.CountryItem
import com.chillfm.radio.model.DataSaverMode
import com.chillfm.radio.model.NavTab
import com.chillfm.radio.model.RadioStation
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as ChillFmApplication
    val controller = app.playbackController
    private val repo = app.radioRepository

    val settings = controller.settings
    val snapshot = controller.snapshot
    val currentStation = controller.currentStation
    val favorites = controller.favorites
    val recents = controller.recents
    val customStations = controller.customStations
    val sleepTimerRemainingMin = controller.sleepTimerRemainingMin

    private val _activeTab = MutableStateFlow(NavTab.TUNER)
    val activeTab: StateFlow<NavTab> = _activeTab.asStateFlow()

    private val _discoverStations = MutableStateFlow<List<RadioStation>>(emptyList())
    val discoverStations: StateFlow<List<RadioStation>> = _discoverStations.asStateFlow()

    private val _isDiscoverLoading = MutableStateFlow(false)
    val isDiscoverLoading: StateFlow<Boolean> = _isDiscoverLoading.asStateFlow()

    private val _selectedMoodTag = MutableStateFlow<String?>(null)
    val selectedMoodTag: StateFlow<String?> = _selectedMoodTag.asStateFlow()

    private val _countries = MutableStateFlow<List<CountryItem>>(emptyList())
    val countries: StateFlow<List<CountryItem>> = _countries.asStateFlow()

    private val _isCountriesLoading = MutableStateFlow(false)
    val isCountriesLoading: StateFlow<Boolean> = _isCountriesLoading.asStateFlow()

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _lowDataSearchOnly = MutableStateFlow(false)
    val lowDataSearchOnly: StateFlow<Boolean> = _lowDataSearchOnly.asStateFlow()

    private val _searchResults = MutableStateFlow<List<RadioStation>>(emptyList())
    val searchResults: StateFlow<List<RadioStation>> = _searchResults.asStateFlow()

    private val _isSearching = MutableStateFlow(false)
    val isSearching: StateFlow<Boolean> = _isSearching.asStateFlow()

    private val _isCountrySheetOpen = MutableStateFlow(false)
    val isCountrySheetOpen: StateFlow<Boolean> = _isCountrySheetOpen.asStateFlow()

    private val _isSettingsOpen = MutableStateFlow(false)
    val isSettingsOpen: StateFlow<Boolean> = _isSettingsOpen.asStateFlow()

    private var searchJob: Job? = null

    init {
        loadDiscover()
    }

    fun selectTab(tab: NavTab) {
        _activeTab.value = tab
    }

    fun openCountryPicker() {
        _isCountrySheetOpen.value = true
        if (_countries.value.isEmpty()) {
            loadCountries()
        }
    }

    fun closeCountryPicker() {
        _isCountrySheetOpen.value = false
    }

    fun openSettings() {
        _isSettingsOpen.value = true
    }

    fun closeSettings() {
        _isSettingsOpen.value = false
    }

    fun loadCountries() {
        viewModelScope.launch {
            _isCountriesLoading.value = true
            _countries.value = repo.getCountries()
            _isCountriesLoading.value = false
        }
    }

    fun loadDiscover(moodTag: String? = _selectedMoodTag.value) {
        _selectedMoodTag.value = moodTag
        viewModelScope.launch {
            _isDiscoverLoading.value = true
            val s = settings.value
            val list = if (moodTag.isNullOrBlank()) {
                repo.getTopStations(mode = s.dataSaverMode, country = s.selectedCountry, limit = 40)
            } else {
                repo.getStationsByTag(tag = moodTag, mode = s.dataSaverMode, country = s.selectedCountry, limit = 40)
            }
            _discoverStations.value = list
            if (list.isNotEmpty() && controller.queue.value.isEmpty()) {
                controller.setQueue(list)
            }
            _isDiscoverLoading.value = false
        }
    }

    /**
     * Instant Country Tuning: picking any country immediately switches to Tuner,
     * fetches low-data stations for that country, and begins playing live!
     */
    fun selectCountryAndPlay(country: String?) {
        _isCountrySheetOpen.value = false
        _isSettingsOpen.value = false
        controller.updateSettings { it.copy(selectedCountry = country) }
        _activeTab.value = NavTab.TUNER
        viewModelScope.launch {
            _isDiscoverLoading.value = true
            val list = repo.getTopStations(
                mode = settings.value.dataSaverMode,
                country = country,
                limit = 40
            )
            _discoverStations.value = list
            _isDiscoverLoading.value = false
            if (list.isNotEmpty()) {
                controller.playStation(list.first(), list)
            }
        }
    }

    fun updateSearchQuery(query: String) {
        _searchQuery.value = query
        triggerSearch()
    }

    fun toggleLowDataSearch() {
        _lowDataSearchOnly.value = !_lowDataSearchOnly.value
        triggerSearch()
    }

    private fun triggerSearch() {
        searchJob?.cancel()
        val q = _searchQuery.value.trim()
        if (q.length < 2) {
            _searchResults.value = emptyList()
            _isSearching.value = false
            return
        }
        searchJob = viewModelScope.launch {
            _isSearching.value = true
            delay(350L)
            val s = settings.value
            _searchResults.value = repo.searchStations(
                query = q,
                mode = s.dataSaverMode,
                country = s.selectedCountry,
                lowDataOnly = _lowDataSearchOnly.value
            )
            _isSearching.value = false
        }
    }

    fun playStationAndOpenTuner(station: RadioStation, list: List<RadioStation>) {
        controller.playStation(station, list)
        _activeTab.value = NavTab.TUNER
    }

    fun setTheme(themeId: String) {
        controller.updateSettings { it.copy(themeId = themeId) }
    }

    fun toggleQuickLightDark() {
        val current = settings.value.themeId
        val next = if (current == "obsidian") "daylight" else "obsidian"
        setTheme(next)
    }

    fun setWidgetTheme(themeId: String) {
        controller.updateSettings { it.copy(widgetThemeId = themeId) }
    }

    fun setDataSaverMode(mode: DataSaverMode) {
        controller.updateSettings { it.copy(dataSaverModeId = mode.id) }
        loadDiscover(_selectedMoodTag.value)
    }

    fun setAutoCellularSaver(enabled: Boolean) {
        controller.updateSettings { it.copy(autoCellularSaver = enabled) }
    }

    fun setAutoSkip(enabled: Boolean) {
        controller.updateSettings { it.copy(autoSkipBroken = enabled) }
    }

    fun setAmbienceMode(mode: AmbienceMode) {
        controller.updateSettings { it.copy(ambienceModeId = mode.id) }
    }

    fun setAmbienceVolume(vol: Float) {
        controller.updateSettings { it.copy(ambienceVolume = vol.coerceIn(0f, 1f)) }
    }

    fun setVolume(vol: Float) {
        controller.updateSettings { it.copy(volume = vol.coerceIn(0f, 1f)) }
    }

    fun setLanguage(code: String) {
        controller.updateSettings { it.copy(languageCode = code) }
    }

    fun setSleepTimer(minutes: Int?) {
        controller.setSleepTimer(minutes)
    }

    fun resetDataCounter() {
        controller.resetDataUsage()
    }
}
