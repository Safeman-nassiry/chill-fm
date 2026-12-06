import { useState, useMemo } from 'react';
import { Radio } from 'lucide-react';
import { StationRow } from '@/components/radio/StationRow';
import { EmptyBlock, ErrorBlock, StationSkeletonList } from '@/components/shared/StateBlocks';
import { useStations, useTagStations, useTrendingStations } from '@/hooks/useStations';
import { usePlayer } from '@/hooks/usePlayer';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/i18n/I18nProvider';
import { MOOD_GENRES } from '@/constants';

type DiscoverFilter = 'top' | 'trending' | string;

interface DiscoverViewProps {
  selectedCountry: string | null;
}

export function DiscoverView({ selectedCountry }: DiscoverViewProps) {
  const { t } = useI18n();
  const [activeFilter, setActiveFilter] = useState<DiscoverFilter>('top');
  const { currentStation, isPlaying, isBuffering, togglePlay } = usePlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  const isTagFilter = activeFilter !== 'top' && activeFilter !== 'trending';
  const topQuery = useStations(selectedCountry);
  const trendingQuery = useTrendingStations();
  const tagQuery = useTagStations(isTagFilter ? activeFilter : null);

  const activeData = useMemo(() => {
    if (activeFilter === 'trending') return trendingQuery;
    if (isTagFilter) return tagQuery;
    return topQuery;
  }, [activeFilter, isTagFilter, topQuery, trendingQuery, tagQuery]);

  const stations = activeData.stations;

  const tabs: { id: DiscoverFilter; label: string }[] = [
    { id: 'top', label: t('topGlobal') },
    { id: 'trending', label: t('trending') },
    ...MOOD_GENRES.map((g) => ({ id: g.tag, label: g.label })),
  ];

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Clean Underline Category Tabs (NO pill boxes!) */}
      <div
        className="flex items-center gap-5 overflow-x-auto border-b px-6 no-scrollbar shrink-0"
        style={{ borderColor: 'var(--chill-hairline)' }}
      >
        {tabs.map((tab) => {
          const active = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className="relative shrink-0 py-2.5 text-[13px] transition-colors"
              style={{
                color: active ? 'var(--chill-text)' : 'var(--chill-text-muted)',
                fontWeight: active ? 600 : 400,
              }}
            >
              {tab.label}
              {active && (
                <span
                  className="absolute inset-x-0 bottom-0 h-[1.5px]"
                  style={{ backgroundColor: 'var(--chill-text)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Pure Typographic Station List (ZERO images, ZERO boxes) */}
      <div className="flex-1 overflow-y-auto px-6">
        {activeData.isLoading ? (
          <StationSkeletonList count={7} />
        ) : activeData.isError ? (
          <ErrorBlock onRetry={() => activeData.refetch()} />
        ) : stations.length === 0 ? (
          <EmptyBlock
            icon={<Radio className="h-5 w-5" strokeWidth={1.6} />}
            title={t('noStationsFound')}
            description={t('tryDifferentSearch')}
            actionLabel={t('topGlobal')}
            onAction={() => setActiveFilter('top')}
          />
        ) : (
          <div>
            {stations.slice(0, 60).map((station) => (
              <StationRow
                key={station.stationuuid}
                station={station}
                isCurrent={currentStation?.stationuuid === station.stationuuid}
                isPlaying={isPlaying}
                isBuffering={isBuffering}
                isFavorite={isFavorite(station.stationuuid)}
                onPlay={() => togglePlay(station, stations)}
                onToggleFavorite={() => toggleFavorite(station)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
