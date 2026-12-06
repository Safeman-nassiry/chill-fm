import { useState } from 'react';
import { Heart, Clock, Link2, Trash2 } from 'lucide-react';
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

  const tabs: { id: 'favorites' | 'recent' | 'custom'; label: string; count: number }[] = [
    { id: 'favorites', label: t('favorites'), count: favorites.length },
    { id: 'recent', label: t('recent'), count: recentStations.length },
    { id: 'custom', label: t('customStreams'), count: customStations.length },
  ];

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Clean Underline Tabs */}
      <div
        className="flex items-center justify-between border-b px-6 shrink-0"
        style={{ borderColor: 'var(--chill-hairline)' }}
      >
        <div className="flex items-center gap-6">
          {tabs.map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className="relative py-2.5 text-[13px] transition-colors"
                style={{
                  color: active ? 'var(--chill-text)' : 'var(--chill-text-muted)',
                  fontWeight: active ? 600 : 400,
                }}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className="ml-1 text-[11px] tabular-nums opacity-60">{tab.count}</span>
                )}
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

        {subTab === 'recent' && recentStations.length > 0 && (
          <button
            type="button"
            onClick={clearRecent}
            aria-label={t('clearHistory')}
            className="p-1 transition-opacity hover:opacity-55"
            style={{ color: 'var(--chill-text-muted)' }}
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.6} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6">
        {subTab === 'favorites' ? (
          favorites.length === 0 ? (
            <EmptyBlock
              icon={<Heart className="h-5 w-5" strokeWidth={1.6} />}
              title={t('noFavoritesYet')}
              description={t('tapHeartToAdd')}
              actionLabel={t('exploreStations')}
              onAction={onExploreClick}
            />
          ) : (
            <div>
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
              icon={<Clock className="h-5 w-5" strokeWidth={1.6} />}
              title={t('noRecentYet')}
              description={t('startListeningDesc')}
              actionLabel={t('exploreStations')}
              onAction={onExploreClick}
            />
          ) : (
            <div>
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
            icon={<Link2 className="h-5 w-5" strokeWidth={1.6} />}
            title={t('noCustomYet')}
            description={t('addCustomDesc')}
            actionLabel={t('addCustomTitle')}
            onAction={onAddCustomClick}
          />
        ) : (
          <div>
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
