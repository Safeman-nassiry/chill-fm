import { Heart, Play, Pause, Loader2 } from 'lucide-react';
import { StationArtwork } from './StationArtwork';
import { soundManager } from '@/services/soundManager';
import { cn, countryCodeToFlag, parseStationTags } from '@/utils';
import { useI18n } from '@/i18n/I18nProvider';
import type { CompactStation, Station } from '@/types';

interface StationRowProps {
  station: Station | CompactStation;
  isCurrent: boolean;
  isPlaying: boolean;
  isBuffering?: boolean;
  isFavorite: boolean;
  onPlay: () => void;
  onToggleFavorite: () => void;
}

export function StationRow({
  station,
  isCurrent,
  isPlaying,
  isBuffering = false,
  isFavorite,
  onPlay,
  onToggleFavorite,
}: StationRowProps) {
  const { t } = useI18n();
  const flag = countryCodeToFlag(station.countrycode);
  const primaryTag = parseStationTags(station.tags, 1)[0];
  const isActivelyPlaying = isCurrent && isPlaying && !isBuffering;

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.play(isFavorite ? 'favoriteRemove' : 'favoriteAdd');
    onToggleFavorite();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onPlay}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPlay();
        }
      }}
      className={cn(
        'group flex items-center gap-3 rounded-2xl px-2.5 py-2 transition-all duration-150 cursor-pointer border',
        isCurrent ? 'shadow-studio-sm' : 'border-transparent hover:border-[var(--chill-border)]'
      )}
      style={{
        backgroundColor: isCurrent ? 'var(--chill-surface)' : 'transparent',
        borderColor: isCurrent ? 'var(--chill-accent-soft)' : undefined,
      }}
    >
      <StationArtwork
        stationuuid={station.stationuuid}
        name={station.name}
        favicon={station.favicon}
        size="sm"
        isPlaying={isActivelyPlaying}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p
            className="truncate text-[13px] font-semibold leading-tight"
            style={{ color: isCurrent ? 'var(--chill-accent)' : 'var(--chill-text)' }}
          >
            {station.name}
          </p>
        </div>

        <div
          className="mt-1 flex items-center gap-1.5 text-[11px] truncate"
          style={{ color: 'var(--chill-text-muted)' }}
        >
          <span className="shrink-0" aria-hidden="true">
            {flag}
          </span>
          <span className="truncate">{station.country || 'International'}</span>
          {station.bitrate > 0 && (
            <span
              className="shrink-0 rounded-md px-1.5 py-[1px] text-[10px] font-medium tabular-nums"
              style={{
                backgroundColor: 'var(--chill-surface-soft)',
                color: station.bitrate >= 128 ? 'var(--chill-live)' : 'var(--chill-text-muted)',
              }}
            >
              {station.bitrate}k
            </span>
          )}
          {primaryTag && (
            <span
              className="hidden sm:inline-block shrink-0 rounded-md px-1.5 py-[1px] text-[10px] capitalize truncate max-w-[74px]"
              style={{
                backgroundColor: 'var(--chill-surface-soft)',
                color: 'var(--chill-text-subtle)',
              }}
            >
              {primaryTag}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isFavorite ? t('removeFromFavorites') : t('addToFavorites')}
          aria-pressed={isFavorite}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full transition-all',
            isFavorite
              ? 'opacity-100'
              : 'opacity-45 group-hover:opacity-100 hover:bg-[var(--chill-surface-hover)]'
          )}
          style={{ color: isFavorite ? 'var(--chill-danger)' : 'var(--chill-text-muted)' }}
        >
          <Heart className={cn('h-4 w-4', isFavorite && 'fill-current')} />
        </button>

        <div
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full transition-all',
            isCurrent
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100'
          )}
          style={{
            backgroundColor: isCurrent ? 'var(--chill-accent-soft)' : 'var(--chill-surface-soft)',
            color: isCurrent ? 'var(--chill-accent)' : 'var(--chill-text)',
          }}
        >
          {isCurrent && isBuffering ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : isActivelyPlaying ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5 ml-0.5" />
          )}
        </div>
      </div>
    </div>
  );
}
