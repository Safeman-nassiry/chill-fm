import { useEffect, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, ArrowUpRight, Loader2 } from 'lucide-react';
import { LivingBackdrop } from '@/components/theme/LivingBackdrop';
import { resolveStudioTheme } from '@/constants/themes';
import { DEFAULT_PLAYBACK_SNAPSHOT, DEFAULT_WIDGET_CONFIG } from '@/constants';
import { tauriBridge } from '@/services/tauriBridge';
import { cn } from '@/utils';
import type { PlaybackSnapshot, WidgetCommand, WidgetConfig } from '@/types';

/**
 * Top-of-Desktop Floating Widget (348x76 default, 280x64 compact).
 * Defaults to the animated 30 FPS Electric Blue backdrop and reacts in real time
 * to playback & widget config updates emitted from Tauri / Settings.
 */
export function DesktopWidgetApp() {
  const [snapshot, setSnapshot] = useState<PlaybackSnapshot>(DEFAULT_PLAYBACK_SNAPSHOT);
  const [config, setConfig] = useState<WidgetConfig>(DEFAULT_WIDGET_CONFIG);

  useEffect(() => {
    let active = true;
    const unlisteners: Array<() => void> = [];

    Promise.all([
      tauriBridge.getPlaybackSnapshot().catch(() => DEFAULT_PLAYBACK_SNAPSHOT),
      tauriBridge.getWidgetConfig().catch(() => DEFAULT_WIDGET_CONFIG),
    ]).then(([initialSnap, initialConfig]) => {
      if (!active) return;
      if (initialSnap) setSnapshot(initialSnap);
      if (initialConfig) setConfig(initialConfig);
    });

    tauriBridge
      .onPlaybackUpdated((nextSnap) => {
        if (active && nextSnap) setSnapshot(nextSnap);
      })
      .then((unlisten) => {
        if (active) unlisteners.push(unlisten);
        else unlisten();
      })
      .catch(() => {});

    tauriBridge
      .onWidgetConfigUpdated((nextConfig) => {
        if (active && nextConfig) setConfig(nextConfig);
      })
      .then((unlisten) => {
        if (active) unlisteners.push(unlisten);
        else unlisten();
      })
      .catch(() => {});

    return () => {
      active = false;
      unlisteners.forEach((fn) => fn());
    };
  }, []);

  const theme = resolveStudioTheme(config.themeId, 'electric-blue');
  const isCompact = config.compact;
  const isPlaying = snapshot.status === 'playing';
  const isLoading = snapshot.status === 'loading';

  const sendCommand = (command: WidgetCommand) => {
    tauriBridge.sendWidgetCommand(command).catch(() => {});
  };

  const stopDrag = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      data-tauri-drag-region
      className={cn(
        'relative flex h-full w-full items-center justify-between overflow-hidden rounded-[20px] border select-none',
        isCompact ? 'px-3.5' : 'px-4'
      )}
      style={{
        backgroundColor: theme.bg,
        borderColor:
          theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 15, 16, 0.12)',
        color: theme.text,
      }}
      dir="ltr"
    >
      {/* 30 FPS Living Animated Backdrop (Electric Blue by default) */}
      <LivingBackdrop themeId={theme.id} variant="widget" />

      {/* Left: Live Dot + Bold FM Frequency + Clean Single-Line Station Name */}
      <div
        data-tauri-drag-region
        className="relative z-10 flex min-w-0 flex-1 flex-col justify-center pr-2.5"
      >
        <div data-tauri-drag-region className="flex items-center gap-1.5">
          {isPlaying ? (
            <span
              data-tauri-drag-region
              className="h-[6px] w-[6px] shrink-0 rounded-full"
              style={{ backgroundColor: theme.live }}
            />
          ) : isLoading ? (
            <span
              data-tauri-drag-region
              className="live-dot-pulse h-[6px] w-[6px] shrink-0 rounded-full"
              style={{ backgroundColor: theme.textMuted }}
            />
          ) : null}

          <span
            data-tauri-drag-region
            className={cn('freq-display leading-none', isCompact ? 'text-[18px]' : 'text-[21px]')}
            style={{ color: theme.text }}
          >
            {snapshot.frequency || '98.4'}
          </span>

          <span
            data-tauri-drag-region
            className="text-[9px] font-semibold tracking-[0.16em] uppercase"
            style={{ color: theme.textMuted }}
          >
            FM
          </span>
        </div>

        <p
          data-tauri-drag-region
          className={cn(
            'truncate font-medium leading-tight',
            isCompact ? 'mt-0.5 text-[11px]' : 'mt-1 text-[12px]'
          )}
          style={{ color: theme.textMuted }}
          title={snapshot.stationName}
        >
          {snapshot.stationName || 'Chill FM'}
        </p>
      </div>

      {/* Right: Minimal Prev, Circular Play/Pause, Next, Expand-to-Main */}
      <div
        data-tauri-drag-region="false"
        onMouseDown={stopDrag}
        className={cn('relative z-10 flex shrink-0 items-center', isCompact ? 'gap-1' : 'gap-1.5')}
      >
        <button
          type="button"
          data-tauri-drag-region="false"
          onMouseDown={stopDrag}
          onClick={() => sendCommand('prev')}
          aria-label="Previous station"
          title="Previous station"
          className={cn(
            'flex items-center justify-center rounded-full transition-opacity hover:opacity-60 active:scale-90',
            isCompact ? 'h-6 w-6' : 'h-7 w-7'
          )}
          style={{ color: theme.text }}
        >
          <SkipBack
            className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'}
            strokeWidth={1.85}
          />
        </button>

        <button
          type="button"
          data-tauri-drag-region="false"
          onMouseDown={stopDrag}
          onClick={() => sendCommand('toggle-play')}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          title={isPlaying ? 'Pause' : 'Play'}
          className={cn(
            'flex items-center justify-center rounded-full transition-transform hover:opacity-90 active:scale-90',
            isCompact ? 'h-[30px] w-[30px]' : 'h-[34px] w-[34px]'
          )}
          style={{
            backgroundColor: theme.accent,
            color: theme.accentFg,
          }}
        >
          {isLoading ? (
            <Loader2
              className={cn('animate-spin', isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4')}
              strokeWidth={2}
            />
          ) : isPlaying ? (
            <Pause
              className={cn('fill-current', isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4')}
              strokeWidth={1.8}
            />
          ) : (
            <Play
              className={cn('fill-current ml-0.5', isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4')}
              strokeWidth={1.8}
            />
          )}
        </button>

        <button
          type="button"
          data-tauri-drag-region="false"
          onMouseDown={stopDrag}
          onClick={() => sendCommand('next')}
          aria-label="Next station"
          title="Next station"
          className={cn(
            'flex items-center justify-center rounded-full transition-opacity hover:opacity-60 active:scale-90',
            isCompact ? 'h-6 w-6' : 'h-7 w-7'
          )}
          style={{ color: theme.text }}
        >
          <SkipForward
            className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'}
            strokeWidth={1.85}
          />
        </button>

        <button
          type="button"
          data-tauri-drag-region="false"
          onMouseDown={stopDrag}
          onClick={() => sendCommand('open-main')}
          aria-label="Open Chill FM"
          title="Open Chill FM"
          className={cn(
            'flex items-center justify-center rounded-full transition-opacity hover:opacity-60 active:scale-90',
            isCompact ? 'h-6 w-6' : 'h-7 w-7'
          )}
          style={{ color: theme.textMuted }}
        >
          <ArrowUpRight
            className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'}
            strokeWidth={1.8}
          />
        </button>
      </div>
    </div>
  );
}
