import { Play, Pause, Heart, Loader2 } from 'lucide-react';
import { StationArtwork } from '@/components/radio/StationArtwork';
import { soundManager } from '@/services/soundManager';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/utils';
import type { CompactStation } from '@/types';

interface MiniPlayerProps {
  station: CompactStation;
  isPlaying: boolean;
  isBuffering: boolean;
  isFavorite: boolean;
  onExpand: () => void;
  onTogglePlay: () => void;
  onToggleFavorite: () => void;
}

export function MiniPlayer({
  station,
  isPlaying,
  isBuffering,
  isFavorite,
  onExpand,
  onTogglePlay,
  onToggleFavorite,
}: MiniPlayerProps) {
  const { t } = useI18n();

  return (
    <div
      className="mx-3 mb-2 shrink-0 rounded-2xl p-2 shadow-studio-sm border transition-all"
      style={{
        backgroundColor: 'var(--chill-surface)',
        borderColor: 'var(--chill-border-strong)',
      }}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onExpand}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <StationArtwork
            stationuuid={station.stationuuid}
            name={station.name}
            favicon={station.favicon}
            size="xs"
            isPlaying={isPlaying && !isBuffering}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {isPlaying && (
                <span
                  className="live-pulse h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: 'var(--chill-live)' }}
                />
              )}
              <p className="truncate text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                {station.name}
              </p>
            </div>
            <p className="truncate text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
              {isBuffering ? t('buffering') : station.country || 'Chill FM Live'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            soundManager.play(isFavorite ? 'favoriteRemove' : 'favoriteAdd');
            onToggleFavorite();
          }}
          aria-label={isFavorite ? t('removeFromFavorites') : t('addToFavorites')}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-[var(--chill-surface-hover)]"
          style={{ color: isFavorite ? 'var(--chill-danger)' : 'var(--chill-text-muted)' }}
        >
          <Heart className={cn('h-4 w-4', isFavorite && 'fill-current')} />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? t('pause') : t('play')}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90"
          style={{
            backgroundColor: 'var(--chill-accent)',
            color: 'var(--chill-accent-fg)',
          }}
        >
          {isBuffering ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 ml-0.5" />
          )}
        </button>
      </div>
    </div>
  );
}
