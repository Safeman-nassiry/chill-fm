import { useState, useCallback, useEffect } from 'react';
import { TopHeader } from '@/components/layout/TopHeader';
import { BottomNav } from '@/components/layout/BottomNav';
import { MiniPlayer } from '@/components/player/MiniPlayer';
import { TunerView } from '@/components/views/TunerView';
import { DiscoverView } from '@/components/views/DiscoverView';
import { SearchView } from '@/components/views/SearchView';
import { LibraryView } from '@/components/views/LibraryView';
import { CountryModal } from '@/components/modals/CountryModal';
import { SettingsDrawer, type SettingsRoute } from '@/components/settings/SettingsDrawer';
import { OfflineStrip } from '@/components/shared/StateBlocks';
import { usePlayer } from '@/hooks/usePlayer';
import { useStations } from '@/hooks/useStations';
import { useFavorites } from '@/hooks/useFavorites';
import { useCountry } from '@/hooks/useCountry';
import { useConnectivity } from '@/hooks/useConnectivity';
import { useKeyboard } from '@/hooks/useKeyboard';
import { getRandomStations, getStationsByCountry, getTopStations } from '@/services/radioApi';
import { HealthStorage } from '@/storage/desktopStorage';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { LivingBackdrop } from '@/components/theme/LivingBackdrop';
import type { NavTab } from '@/types';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('tuner');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialRoute, setSettingsInitialRoute] = useState<SettingsRoute>('hub');
  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);
  const [searchFocusCount, setSearchFocusCount] = useState(0);
  const [isSurpriseLoading, setIsSurpriseLoading] = useState(false);

  const { prefs } = useThemeContext();
  const { isOnline } = useConnectivity();
  const { selectedCountry, selectCountry, countries, isLoading: countriesLoading } = useCountry();
  const { stations } = useStations(selectedCountry);
  const { favorites } = useFavorites();
  const {
    isPlaying,
    isBuffering,
    volume,
    currentStation,
    queue,
    setQueue,
    playStation,
    togglePlay,
    nextStation,
    previousStation,
    setVolume,
    toggleMute,
  } = usePlayer();

  useEffect(() => {
    if (stations.length > 0 && queue.length === 0) {
      setQueue(stations);
    }
  }, [stations, queue.length, setQueue]);

  useEffect(() => {
    HealthStorage.unblockExpired().catch(() => {});
  }, [selectedCountry]);

  const openSettingsAt = useCallback((route: SettingsRoute) => {
    setSettingsInitialRoute(route);
    setIsSettingsOpen(true);
  }, []);

  const handleSurpriseMe = useCallback(async () => {
    setIsSurpriseLoading(true);
    try {
      const pool = stations.length >= 10 ? stations : await getRandomStations(25);
      const candidates = pool.filter((s) => s.stationuuid !== currentStation?.stationuuid);
      const source = candidates.length > 0 ? candidates : pool;
      if (source.length > 0) {
        const pick = source[Math.floor(Math.random() * Math.min(source.length, 30))];
        await playStation(pick, pool);
        setActiveTab('tuner');
      }
    } finally {
      setIsSurpriseLoading(false);
    }
  }, [stations, currentStation?.stationuuid, playStation]);

  const handleSelectCountry = useCallback(
    async (country: string | null) => {
      await selectCountry(country);
      setIsSettingsOpen(false);
      setActiveTab('tuner');
      try {
        const raw = country ? await getStationsByCountry(country, 80) : await getTopStations(80);
        const healthMap = await HealthStorage.getHealthMap(raw);
        const playable = raw.filter((s) => {
          const h = healthMap.get(s.stationuuid);
          return !(h?.blockedUntil && Date.now() < h.blockedUntil);
        });
        const list = playable.length > 0 ? playable : raw;
        if (list.length > 0) {
          await playStation(list[0], list);
        }
      } catch {
        // Fallback: useStations query will still refresh list
      }
    },
    [selectCountry, playStation]
  );

  useKeyboard({
    onPlayPause: () => {
      if (currentStation) {
        togglePlay();
      } else if (stations.length > 0) {
        playStation(stations[0], stations);
      }
    },
    onNext: nextStation,
    onPrevious: previousStation,
    onVolumeUp: () => setVolume(Math.min(1, volume + 0.08)),
    onVolumeDown: () => setVolume(Math.max(0, volume - 0.08)),
    onMute: toggleMute,
    onSearch: () => {
      setIsSettingsOpen(false);
      setActiveTab('search');
      setSearchFocusCount((c) => c + 1);
    },
    onEscape: () => {
      setIsSettingsOpen(false);
      setIsCountryModalOpen(false);
    },
  });

  const showMiniPlayer = activeTab !== 'tuner' && Boolean(currentStation);

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--chill-bg)', color: 'var(--chill-text)' }}
    >
      <LivingBackdrop themeId={prefs.themeId} variant="window" />

      <div className="relative z-10 flex h-full w-full flex-col overflow-hidden">
        <TopHeader
          selectedCountry={selectedCountry}
          onCountryOpen={() => setIsCountryModalOpen(true)}
          onSettingsOpen={() => openSettingsAt('hub')}
        />

        <OfflineStrip isOffline={!isOnline} />

        <main className="flex flex-1 flex-col overflow-hidden">
          {activeTab === 'tuner' && (
            <TunerView onSurpriseMe={handleSurpriseMe} isSurpriseLoading={isSurpriseLoading} />
          )}

          {activeTab === 'discover' && <DiscoverView selectedCountry={selectedCountry} />}

          {activeTab === 'search' && (
            <SearchView selectedCountry={selectedCountry} autoFocusTrigger={searchFocusCount} />
          )}

          {activeTab === 'library' && (
            <LibraryView
              onExploreClick={() => setActiveTab('discover')}
              onAddCustomClick={() => openSettingsAt('discovery')}
            />
          )}
        </main>

        {showMiniPlayer && currentStation && (
          <MiniPlayer
            station={currentStation}
            isPlaying={isPlaying}
            isBuffering={isBuffering}
            onExpand={() => setActiveTab('tuner')}
            onTogglePlay={() => togglePlay()}
          />
        )}

        <BottomNav
          activeTab={activeTab}
          favoritesCount={favorites.length}
          onTabChange={(tab) => {
            setActiveTab(tab);
            if (tab === 'search') setSearchFocusCount((c) => c + 1);
          }}
        />
      </div>

      <CountryModal
        isOpen={isCountryModalOpen}
        onClose={() => setIsCountryModalOpen(false)}
        countries={countries}
        isLoading={countriesLoading}
        selectedCountry={selectedCountry}
        onSelect={handleSelectCountry}
      />

      <SettingsDrawer
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        selectedCountry={selectedCountry}
        onOpenCountryModal={() => setIsCountryModalOpen(true)}
        initialRoute={settingsInitialRoute}
      />
    </div>
  );
}
