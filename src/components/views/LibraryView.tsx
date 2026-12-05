import { useState } from 'react';
import { Heart, Clock, Trash2 } from 'lucide-react';
import { StationRow } from '@/components/radio/StationRow';
import { EmptyBlock } from '@/components/shared/StateBlocks';
import { useFavorites } from '@/hooks/useFavorites';
import { usePlayer } from '@/hooks/usePlayer';
import { useI18n } from '@/i18n/I18nProvider';

interface LibraryViewProps {
  onExploreClick: () => void;
}

export function LibraryView({ onExploreClick }: LibraryViewProps) {
  const { t } = useI18n();
  const [subTab, setSubTab] = useState<'favorites' | 'recent'>('favorites');
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const { currentStation, isPlaying, isBuffering, recentStations, togglePlay, clearRecent } = usePlayer();

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Segmented Control */}
      <div className="px-3 pt-2.5 pb-2 flex items-center justify-between gap-2 shrink-0">
        <div
          className="grid flex-1 grid-cols-2 rounded-xl p-1 border"
          style={{
            backgroundColor: 'var(--chill-surface)',
            borderColor: 'var(--chill-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setSubTab('favorites')}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all"
            style={
              subTab === 'favorites'
                ? { backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }
                : { color: 'var(--chill-text-muted)' }
            }
          >
            <Heart className="h-3.5 w-3.5" />
            <span>{t('favorites')}</span>
            <span className="tabular-nums opacity-80">({favorites.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('recent')}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all"
            style={
              subTab === 'recent'
                ? { backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }
                : { color: 'var(--chill-text-muted)' }
            }
          >
            <Clock className="h-3.5 w-3.5" />
            <span>{t('recent')}</span>
            <span className="tabular-nums opacity-80">({recentStations.length})</span>
          </button>
        </div>

        {subTab === 'recent' && recentStations.length > 0 && (
          <button
            type="button"
            onClick={clearRecent}
            aria-label={t('clearHistory')}
            title={t('clearHistory')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--chill-surface-hover)]"
            style={{
              backgroundColor: 'var(--chill-surface)',
              borderColor: 'var(--chill-border)',
              color: 'var(--chill-text-muted)',
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Zero-latency local lists */}
      <div className="flex-1 overflow-y-auto px-3 pb-2">
        {subTab === 'favorites' ? (
          favorites.length === 0 ? (
            <EmptyBlock
              icon={<Heart className="h-5 w-5" />}
              title={t('noFavoritesYet')}
              description={t('tapHeartToAdd')}
              actionLabel={t('exploreStations')}
              onAction={onExploreClick}
            />
          ) : (
            <div className="space-y-1">
              {favorites.map((station) => (
                <StationRow
                  key={station.stationuuid}
                  station={station}
                  isCurrent={currentStation?.stationuuid === station.stationuuid}
                  isPlaying={isPlaying}
                  isBuffering={isBuffering}
                  isFavorite={true}
                  onPlay={() => togglePlay(station, favorites)}
                  onToggleFavorite={() => toggleFavorite(station)}
                />
              ))}
            </div>
          )
        ) : recentStations.length === 0 ? (
          <EmptyBlock
            icon={<Clock className="h-5 w-5" />}
            title={t('noRecentYet')}
            description={t('startListeningDesc')}
            actionLabel={t('exploreStations')}
            onAction={onExploreClick}
          />
        ) : (
          <div className="space-y-1">
            {recentStations.map((station) => (
              <StationRow
                key={station.stationuuid}
                station={station}
                isCurrent={currentStation?.stationuuid === station.stationuuid}
                isPlaying={isPlaying}
                isBuffering={isBuffering}
                isFavorite={isFavorite(station.stationuuid)}
                onPlay={() => togglePlay(station, recentStations)}
                onToggleFavorite={() => toggleFavorite(station)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
