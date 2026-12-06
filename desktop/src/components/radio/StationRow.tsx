import { Heart } from 'lucide-react';
import { soundManager } from '@/services/soundManager';
import { cn } from '@/utils';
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
      className="group flex items-center justify-between gap-4 border-b py-3.5 transition-opacity cursor-pointer hover:opacity-75"
      style={{ borderColor: 'var(--chill-hairline)' }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {isActivelyPlaying && (
            <span className="flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
              {[
                { dur: '0.7s', delay: '0s' },
                { dur: '0.52s', delay: '0.14s' },
                { dur: '0.78s', delay: '0.08s' },
              ].map((b, i) => (
                <span
                  key={i}
                  className="live-bar w-[2px] h-full rounded-full"
                  style={
                    {
                      backgroundColor: 'var(--chill-live)',
                      '--bar-dur': b.dur,
                      '--bar-delay': b.delay,
                    } as React.CSSProperties
                  }
                />
              ))}
            </span>
          )}
          <p
            className={cn('truncate text-[14px] leading-snug', isCurrent ? 'font-semibold' : 'font-medium')}
            style={{ color: 'var(--chill-text)' }}
          >
            {station.name}
          </p>
        </div>

        <p className="mt-0.5 truncate text-[12px]" style={{ color: 'var(--chill-text-muted)' }}>
          {station.country || 'International'}
          {station.bitrate > 0 ? ` · ${station.bitrate}k` : ''}
        </p>
      </div>

      <button
        type="button"
        onClick={handleFavorite}
        aria-label={isFavorite ? t('removeFromFavorites') : t('addToFavorites')}
        aria-pressed={isFavorite}
        className="flex h-8 w-8 shrink-0 items-center justify-center transition-transform active:scale-90"
        style={{
          color: isFavorite ? 'var(--chill-heart)' : 'var(--chill-text-subtle)',
        }}
      >
        <Heart
          className={cn('h-[18px] w-[18px]', isFavorite && 'fill-current')}
          strokeWidth={1.65}
        />
      </button>
    </div>
  );
}
