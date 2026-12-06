import { useState, useRef, useEffect } from 'react';
import { Search, X, Sparkles, Clock, Radio } from 'lucide-react';
import { StationRow } from '@/components/radio/StationRow';
import { EmptyBlock, ErrorBlock, StationSkeletonList } from '@/components/shared/StateBlocks';
import { useSearch } from '@/hooks/useSearch';
import { usePlayer } from '@/hooks/usePlayer';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/i18n/I18nProvider';
import { MOOD_GENRES } from '@/constants';

interface SearchViewProps {
  selectedCountry: string | null;
  autoFocusTrigger?: number;
}

export function SearchView({ selectedCountry, autoFocusTrigger = 0 }: SearchViewProps) {
  const { t } = useI18n();
  const { currentStation, isPlaying, isBuffering, userPrefs, togglePlay } = usePlayer();
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [hdOnly, setHdOnly] = useState(userPrefs.preferHd);
  const [useCountryFilter, setUseCountryFilter] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setHdOnly(userPrefs.preferHd);
  }, [userPrefs.preferHd]);

  const {
    query,
    setQuery,
    recentSearches,
    commitSearchTerm,
    clearRecentSearches,
    results,
    isLoading,
    isError,
    refetch,
    hasFilter,
  } = useSearch({
    tag: selectedTag,
    country: useCountryFilter ? selectedCountry : null,
    hdOnly,
  });

  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    inputRef.current?.focus();
  }, [autoFocusTrigger]);

  const handlePlayResult = (station: (typeof results)[number]) => {
    if (query.trim().length >= 2) {
      commitSearchTerm(query.trim());
    }
    togglePlay(station, results);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="px-4 pt-1.5 pb-2 space-y-2 shrink-0">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--chill-text-muted)' }}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchStations')}
            aria-label={t('searchStations')}
            className="glass-panel w-full rounded-2xl py-2.5 pl-10 pr-9 text-xs font-medium focus:outline-none"
            style={{ color: 'var(--chill-text)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 hover:bg-[var(--chill-surface-hover)]"
              style={{ color: 'var(--chill-text-muted)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setHdOnly((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors"
            style={
              hdOnly
                ? {
                    backgroundColor: 'var(--chill-live-soft)',
                    borderColor: 'var(--chill-live)',
                    color: 'var(--chill-live)',
                  }
                : {
                    backgroundColor: 'var(--chill-surface)',
                    borderColor: 'var(--chill-border)',
                    color: 'var(--chill-text-muted)',
                  }
            }
          >
            <Sparkles className="h-3 w-3" />
            {t('hdOnly')}
          </button>

          {selectedCountry && (
            <button
              type="button"
              onClick={() => setUseCountryFilter((v) => !v)}
              className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors"
              style={
                useCountryFilter
                  ? {
                      backgroundColor: 'var(--chill-accent-soft)',
                      borderColor: 'var(--chill-accent)',
                      color: 'var(--chill-accent)',
                    }
                  : {
                      backgroundColor: 'var(--chill-surface)',
                      borderColor: 'var(--chill-border)',
                      color: 'var(--chill-text-muted)',
                    }
              }
            >
              {selectedCountry}
            </button>
          )}

          {selectedTag && (
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
            >
              <span>#{selectedTag}</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-2">
        {!hasFilter ? (
          <div className="space-y-4 pt-1">
            {recentSearches.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between px-0.5">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--chill-text-muted)' }}
                  >
                    <Clock className="h-3 w-3" />
                    {t('recentSearches')}
                  </span>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="text-[11px] font-semibold hover:underline"
                    style={{ color: 'var(--chill-accent)' }}
                  >
                    {t('clearHistory')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="glass-panel rounded-full px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[var(--chill-surface-hover)]"
                      style={{ color: 'var(--chill-text)' }}
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="mb-2 px-0.5">
                <span
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--chill-text-muted)' }}
                >
                  {t('quickGenres')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {MOOD_GENRES.map((genre) => (
                  <button
                    key={genre.id}
                    type="button"
                    onClick={() => setSelectedTag(genre.tag)}
                    className="glass-panel flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition-all hover:bg-[var(--chill-surface-hover)] active:scale-[0.98]"
                    style={{ color: 'var(--chill-text)' }}
                  >
                    <span>{genre.label}</span>
                    <Radio className="h-3.5 w-3.5 opacity-75" style={{ color: 'var(--chill-accent)' }} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : isLoading ? (
          <StationSkeletonList count={6} />
        ) : isError ? (
          <ErrorBlock onRetry={() => refetch()} />
        ) : results.length === 0 ? (
          <EmptyBlock
            icon={<Search className="h-5 w-5" />}
            title={t('noStationsFound')}
            description={t('tryDifferentSearch')}
            actionLabel={t('clearHistory')}
            onAction={() => {
              setQuery('');
              setSelectedTag(null);
              setHdOnly(false);
              setUseCountryFilter(false);
            }}
          />
        ) : (
          <div className="space-y-1">
            {results.map((station) => (
              <StationRow
                key={station.stationuuid}
                station={station}
                isCurrent={currentStation?.stationuuid === station.stationuuid}
                isPlaying={isPlaying}
                isBuffering={isBuffering}
                isFavorite={isFavorite(station.stationuuid)}
                onPlay={() => handlePlayResult(station)}
                onToggleFavorite={() => toggleFavorite(station)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
