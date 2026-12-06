import { Play, Pause, Loader2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import type { CompactStation } from '@/types';

interface MiniPlayerProps {
  station: CompactStation;
  isPlaying: boolean;
  isBuffering: boolean;
  onExpand: () => void;
  onTogglePlay: () => void;
}

export function MiniPlayer({
  station,
  isPlaying,
  isBuffering,
  onExpand,
  onTogglePlay,
}: MiniPlayerProps) {
  const { t } = useI18n();

  return (
    <div
      className="flex h-[48px] shrink-0 items-center justify-between gap-3 border-t px-6"
      style={{
        backgroundColor: 'transparent',
        borderColor: 'var(--chill-hairline)',
      }}
    >
      <button
        type="button"
        onClick={onExpand}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
      >
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: isPlaying ? 'var(--chill-live)' : 'var(--chill-text-subtle)' }}
        />
        <span className="truncate text-[13px] font-semibold" style={{ color: 'var(--chill-text)' }}>
          {station.name}
        </span>
        {station.country && (
          <span className="truncate text-[12px]" style={{ color: 'var(--chill-text-muted)' }}>
            · {station.country}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? t('pause') : t('play')}
        className="flex h-8 w-8 shrink-0 items-center justify-center transition-opacity hover:opacity-65"
        style={{ color: 'var(--chill-text)' }}
      >
        {isBuffering ? (
          <Loader2 className="h-[18px] w-[18px] animate-spin" strokeWidth={1.8} />
        ) : isPlaying ? (
          <Pause className="h-[18px] w-[18px] fill-current" strokeWidth={1.8} />
        ) : (
          <Play className="h-[18px] w-[18px] fill-current ml-0.5" strokeWidth={1.8} />
        )}
      </button>
    </div>
  );
}
