import { useState, useMemo } from 'react';
import { Shuffle, Flame, Sparkles, Globe, Loader2, Radio } from 'lucide-react';
import { StationRow } from '@/components/radio/StationRow';
import { EmptyBlock, ErrorBlock, StationSkeletonList } from '@/components/shared/StateBlocks';
import { useStations, useTagStations, useTrendingStations } from '@/hooks/useStations';
import { usePlayer } from '@/hooks/usePlayer';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/i18n/I18nProvider';
import { MOOD_GENRES } from '@/constants';
import { countryCodeToFlag } from '@/utils';

type DiscoverFilter = 'top' | 'trending' | string;

interface DiscoverViewProps {
  selectedCountry: string | null;
  selectedCountryCode?: string | null;
  onCountryOpen: () => void;
  onSurpriseMe: () => void;
  isSurpriseLoading?: boolean;
}

export function DiscoverView({
  selectedCountry,
  selectedCountryCode,
  onCountryOpen,
  onSurpriseMe,
  isSurpriseLoading = false,
}: DiscoverViewProps) {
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

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Bento Discovery Cards */}
      <div className="grid grid-cols-2 gap-2 px-4 pt-1.5 pb-2 shrink-0">
        <button
          type="button"
          onClick={onSurpriseMe}
          disabled={isSurpriseLoading}
          className="glass-panel flex items-center gap-2.5 rounded-2xl p-2.5 text-left transition-transform active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, var(--chill-accent-soft), var(--chill-surface))',
          }}
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
          >
            {isSurpriseLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Shuffle className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold truncate" style={{ color: 'var(--chill-text)' }}>
              {t('surpriseMe')}
            </div>
            <div className="text-[10px] truncate" style={{ color: 'var(--chill-text-muted)' }}>
              Random live FM
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCountryOpen}
          className="glass-panel flex items-center gap-2.5 rounded-2xl p-2.5 text-left transition-colors hover:bg-[var(--chill-surface-hover)]"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm"
            style={{ backgroundColor: 'var(--chill-surface-soft)', color: 'var(--chill-live)' }}
          >
            {selectedCountryCode ? countryCodeToFlag(selectedCountryCode) : <Globe className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold truncate" style={{ color: 'var(--chill-text)' }}>
              {selectedCountry || t('allCountries')}
            </div>
            <div className="text-[10px] truncate" style={{ color: 'var(--chill-text-muted)' }}>
              {t('selectCountry')}
            </div>
          </div>
        </button>
      </div>

      {/* Mood & Genre Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto px-4 pb-2 no-scrollbar shrink-0">
        <button
          type="button"
          onClick={() => setActiveFilter('top')}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all border"
          style={
            activeFilter === 'top'
              ? {
                  backgroundColor: 'var(--chill-accent)',
                  borderColor: 'var(--chill-accent)',
                  color: 'var(--chill-accent-fg)',
                }
              : {
                  backgroundColor: 'var(--chill-surface)',
                  borderColor: 'var(--chill-border)',
                  color: 'var(--chill-text-muted)',
                }
          }
        >
          <Sparkles className="h-3 w-3" />
          {t('topGlobal')}
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('trending')}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all border"
          style={
            activeFilter === 'trending'
              ? {
                  backgroundColor: 'var(--chill-accent)',
                  borderColor: 'var(--chill-accent)',
                  color: 'var(--chill-accent-fg)',
                }
              : {
                  backgroundColor: 'var(--chill-surface)',
                  borderColor: 'var(--chill-border)',
                  color: 'var(--chill-text-muted)',
                }
          }
        >
          <Flame className="h-3 w-3" />
          {t('trending')}
        </button>

        {MOOD_GENRES.map((genre) => {
          const isSelected = activeFilter === genre.tag;
          return (
            <button
              key={genre.id}
              type="button"
              onClick={() => setActiveFilter(genre.tag)}
              className="shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all border"
              style={
                isSelected
                  ? {
                      backgroundColor: 'var(--chill-accent)',
                      borderColor: 'var(--chill-accent)',
                      color: 'var(--chill-accent-fg)',
                    }
                  : {
                      backgroundColor: 'var(--chill-surface)',
                      borderColor: 'var(--chill-border)',
                      color: 'var(--chill-text-muted)',
                    }
              }
            >
              {genre.label}
            </button>
          );
        })}
      </div>

      {/* Curated Station Feed */}
      <div className="flex-1 overflow-y-auto px-4 pb-2">
        {activeData.isLoading ? (
          <StationSkeletonList count={6} />
        ) : activeData.isError ? (
          <ErrorBlock onRetry={() => activeData.refetch()} />
        ) : stations.length === 0 ? (
          <EmptyBlock
            icon={<Radio className="h-5 w-5" />}
            title={t('noStationsFound')}
            description={t('tryDifferentSearch')}
            actionLabel={t('topGlobal')}
            onAction={() => setActiveFilter('top')}
          />
        ) : (
          <div className="space-y-1">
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
