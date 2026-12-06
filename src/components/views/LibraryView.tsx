import { useState } from 'react';
import { Heart, Clock, Trash2, Link2 } from 'lucide-react';
import { StationRow } from '@/components/radio/StationRow';
import { EmptyBlock } from '@/components/shared/StateBlocks';
import { useFavorites } from '@/hooks/useFavorites';
import { usePlayer } from '@/hooks/usePlayer';
import { useI18n } from '@/i18n/I18nProvider';

interface LibraryViewProps {
  onExploreClick: () => void;
  onAddCustomClick: () => void;
}

export function LibraryView({ onExploreClick, onAddCustomClick }: LibraryViewProps) {
  const { t } = useI18n();
  const [subTab, setSubTab] = useState<'favorites' | 'recent' | 'custom'>('favorites');
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const {
    currentStation,
    isPlaying,
    isBuffering,
    recentStations,
    customStations,
    togglePlay,
    clearRecent,
  } = usePlayer();

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* 3-Segment Glass Switcher */}
      <div className="px-4 pt-1.5 pb-2 flex items-center justify-between gap-2 shrink-0">
        <div className="glass-panel grid flex-1 grid-cols-3 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => setSubTab('favorites')}
            className="inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-all"
            style={
              subTab === 'favorites'
                ? { backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }
                : { color: 'var(--chill-text-muted)' }
            }
          >
            <Heart className="h-3 w-3" />
            <span>{t('favorites')}</span>
            <span className="tabular-nums opacity-80">({favorites.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('recent')}
            className="inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-all"
            style={
              subTab === 'recent'
                ? { backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }
                : { color: 'var(--chill-text-muted)' }
            }
          >
            <Clock className="h-3 w-3" />
            <span>{t('recent')}</span>
            <span className="tabular-nums opacity-80">({recentStations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('custom')}
            className="inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-all"
            style={
              subTab === 'custom'
                ? { backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }
                : { color: 'var(--chill-text-muted)' }
            }
          >
            <Link2 className="h-3 w-3" />
            <span>{t('customStreams')}</span>
            <span className="tabular-nums opacity-80">({customStations.length})</span>
          </button>
        </div>

        {subTab === 'recent' && recentStations.length > 0 && (
          <button
            type="button"
            onClick={clearRecent}
            aria-label={t('clearHistory')}
            title={t('clearHistory')}
            className="glass-panel flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-[var(--chill-surface-hover)]"
            style={{ color: 'var(--chill-text-muted)' }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Zero-latency local lists */}
      <div className="flex-1 overflow-y-auto px-4 pb-2">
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
        ) : subTab === 'recent' ? (
          recentStations.length === 0 ? (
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
          )
        ) : customStations.length === 0 ? (
          <EmptyBlock
            icon={<Link2 className="h-5 w-5" />}
            title={t('noCustomYet')}
            description={t('addCustomDesc')}
            actionLabel={t('addCustomTitle')}
            onAction={onAddCustomClick}
          />
        ) : (
          <div className="space-y-1">
            {customStations.map((station) => (
              <StationRow
                key={station.stationuuid}
                station={station}
                isCurrent={currentStation?.stationuuid === station.stationuuid}
                isPlaying={isPlaying}
                isBuffering={isBuffering}
                isFavorite={isFavorite(station.stationuuid)}
                onPlay={() => togglePlay(station, customStations)}
                onToggleFavorite={() => toggleFavorite(station)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
