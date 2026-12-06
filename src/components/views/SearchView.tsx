import { useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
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
  const inputRef = useRef<HTMLInputElement>(null);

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
    country: null,
    hdOnly: userPrefs.preferHd,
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
      {/* Clean Minimal Underline Search Bar */}
      <div
        className="flex items-center gap-3 border-b px-6 py-2.5 shrink-0"
        style={{ borderColor: 'var(--chill-hairline)' }}
      >
        <Search className="h-[18px] w-[18px] shrink-0" strokeWidth={1.65} style={{ color: 'var(--chill-text-muted)' }} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={selectedCountry ? `${t('search')} · ${selectedCountry}` : t('searchStations')}
          aria-label={t('searchStations')}
          className="w-full bg-transparent text-[14px] focus:outline-none"
          style={{ color: 'var(--chill-text)' }}
        />
        {(query || selectedTag) && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedTag(null);
            }}
            aria-label="Clear"
            className="p-0.5 transition-opacity hover:opacity-55"
            style={{ color: 'var(--chill-text-muted)' }}
          >
            <X className="h-4 w-4" strokeWidth={1.7} />
          </button>
        )}
      </div>

      {/* Results OR Minimal Genre Text List */}
      <div className="flex-1 overflow-y-auto px-6">
        {!hasFilter ? (
          <div className="py-4 space-y-6">
            {recentSearches.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--chill-text-subtle)' }}>
                    {t('recent')}
                  </span>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="text-[11px] hover:underline"
                    style={{ color: 'var(--chill-text-muted)' }}
                  >
                    {t('clearHistory')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="text-[14px] font-medium transition-opacity hover:opacity-55"
                      style={{ color: 'var(--chill-text)' }}
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              {MOOD_GENRES.map((genre) => (
                <button
                  key={genre.id}
                  type="button"
                  onClick={() => setSelectedTag(genre.tag)}
                  className="flex w-full items-center justify-between border-b py-3 text-left text-[14px] font-medium transition-opacity hover:opacity-55"
                  style={{
                    borderColor: 'var(--chill-hairline)',
                    color: 'var(--chill-text)',
                  }}
                >
                  <span>{genre.label}</span>
                  <span className="text-[12px]" style={{ color: 'var(--chill-text-subtle)' }}>
                    ›
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : isLoading ? (
          <StationSkeletonList count={7} />
        ) : isError ? (
          <ErrorBlock onRetry={() => refetch()} />
        ) : results.length === 0 ? (
          <EmptyBlock
            icon={<Search className="h-5 w-5" strokeWidth={1.6} />}
            title={t('noStationsFound')}
            description={t('tryDifferentSearch')}
            actionLabel={t('clearHistory')}
            onAction={() => {
              setQuery('');
              setSelectedTag(null);
            }}
          />
        ) : (
          <div>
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
