import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Volume2,
  Volume1,
  VolumeX,
  Shuffle,
  MoonStar,
  Waves,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { StationArtwork } from '@/components/radio/StationArtwork';
import { usePlayer } from '@/hooks/usePlayer';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/i18n/I18nProvider';
import { soundManager } from '@/services/soundManager';
import { SLEEP_TIMER_OPTIONS } from '@/constants';
import {
  cn,
  countryCodeToFlag,
  formatRemainingTime,
  frequencyToDialPercent,
  generateStationFrequency,
  getStationColorPair,
  parseStationTags,
} from '@/utils';

interface TunerViewProps {
  onSurpriseMe: () => void;
  onExploreClick: () => void;
  isSurpriseLoading?: boolean;
}

const DIAL_TICKS = [88, 90, 92, 94, 96, 98, 100, 102, 104, 106, 108];
const EQ_BARS = [
  0.32, 0.52, 0.78, 0.45, 0.9, 0.65, 1, 0.72, 0.55, 0.95, 0.62, 0.84, 0.48, 0.75, 0.58, 0.4, 0.28,
];

export function TunerView({
  onSurpriseMe,
  onExploreClick,
  isSurpriseLoading = false,
}: TunerViewProps) {
  const { t } = useI18n();
  const {
    status,
    isPlaying,
    isBuffering,
    currentStation,
    volume,
    isMuted,
    noiseEnabled,
    noiseVolume,
    sleepTimerEnd,
    error,
    togglePlay,
    nextStation,
    previousStation,
    setVolume,
    toggleMute,
    toggleNoise,
    setNoiseVolume,
    setSleepTimer,
    clearError,
  } = usePlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [showNoiseSlider, setShowNoiseSlider] = useState(false);
  const [remainingText, setRemainingText] = useState<string | null>(null);

  useEffect(() => {
    if (!sleepTimerEnd) {
      setRemainingText(null);
      return;
    }
    const update = () => setRemainingText(formatRemainingTime(sleepTimerEnd));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [sleepTimerEnd]);

  const frequency = currentStation ? generateStationFrequency(currentStation.stationuuid) : '98.4';
  const dialPercent = frequencyToDialPercent(frequency);
  const [glowA, glowB] = getStationColorPair(currentStation?.stationuuid ?? 'chill-fm-default');
  const tags = parseStationTags(currentStation?.tags, 3);
  const fav = currentStation ? isFavorite(currentStation.stationuuid) : false;

  const statusBadge = (() => {
    if (status === 'playing') {
      return { label: t('live'), color: 'var(--chill-live)', bg: 'var(--chill-live-soft)', pulse: true };
    }
    if (status === 'loading' || status === 'buffering') {
      return { label: t('buffering'), color: 'var(--chill-accent)', bg: 'var(--chill-accent-soft)', pulse: true };
    }
    if (status === 'paused') {
      return { label: t('paused'), color: 'var(--chill-text-muted)', bg: 'var(--chill-surface-soft)', pulse: false };
    }
    return { label: t('ready'), color: 'var(--chill-text-muted)', bg: 'var(--chill-surface-soft)', pulse: false };
  })();

  const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="relative flex flex-1 flex-col justify-between overflow-y-auto px-4 py-2.5 no-scrollbar">
      {/* Subtle Dynamic Ambient Glow synced to active station */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full blur-3xl opacity-20 transition-all duration-700"
        style={{ background: `radial-gradient(circle, ${glowA}, ${glowB} 65%, transparent)` }}
      />

      {/* Top Hero Station Card */}
      <div
        className="relative rounded-2xl p-3.5 border shadow-studio-sm"
        style={{
          backgroundColor: 'var(--chill-surface)',
          borderColor: 'var(--chill-border)',
        }}
      >
        <div className="flex items-center gap-3.5">
          <StationArtwork
            stationuuid={currentStation?.stationuuid ?? 'chill-fm'}
            name={currentStation?.name ?? 'Chill FM'}
            favicon={currentStation?.favicon}
            size="lg"
            isPlaying={status === 'playing'}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider"
                style={{ backgroundColor: statusBadge.bg, color: statusBadge.color }}
              >
                <span
                  className={cn('h-1.5 w-1.5 rounded-full', statusBadge.pulse && 'live-pulse')}
                  style={{ backgroundColor: statusBadge.color }}
                />
                {statusBadge.label}
              </span>

              {currentStation && currentStation.bitrate > 0 && (
                <span
                  className="rounded-md px-1.5 py-0.5 text-[10px] font-medium tabular-nums"
                  style={{
                    backgroundColor: 'var(--chill-surface-soft)',
                    color: 'var(--chill-text-muted)',
                  }}
                >
                  {currentStation.codec ? `${currentStation.codec.toUpperCase()} · ` : ''}
                  {currentStation.bitrate}k
                </span>
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentStation?.stationuuid ?? 'empty'}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.16 }}
              >
                <h1
                  className="truncate text-[16px] font-bold leading-snug"
                  style={{ color: 'var(--chill-text)' }}
                >
                  {currentStation?.name ?? t('selectStation')}
                </h1>
                <p
                  className="mt-0.5 flex items-center gap-1 truncate text-xs"
                  style={{ color: 'var(--chill-text-muted)' }}
                >
                  {currentStation ? (
                    <>
                      <span>{countryCodeToFlag(currentStation.countrycode)}</span>
                      <span className="truncate">{currentStation.country || 'International'}</span>
                    </>
                  ) : (
                    <span>{t('chooseFromList')}</span>
                  )}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Genre Chips or Quick Explore Prompt */}
        {currentStation && tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full px-2.5 py-0.5 text-[10px] font-medium capitalize"
                style={{
                  backgroundColor: 'var(--chill-surface-soft)',
                  color: 'var(--chill-text-muted)',
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        ) : !currentStation ? (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={onSurpriseMe}
              disabled={isSurpriseLoading}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--chill-accent)',
                color: 'var(--chill-accent-fg)',
              }}
            >
              {isSurpriseLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Shuffle className="h-3.5 w-3.5" />
              )}
              {t('surpriseMe')}
            </button>
            <button
              type="button"
              onClick={onExploreClick}
              className="flex-1 rounded-xl py-2 text-xs font-semibold border transition-colors hover:bg-[var(--chill-surface-hover)]"
              style={{
                borderColor: 'var(--chill-border-strong)',
                color: 'var(--chill-text)',
              }}
            >
              {t('exploreStations')}
            </button>
          </div>
        ) : null}
      </div>

      {/* Inline Stream Error Recovery Strip */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-2.5 flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs border"
            style={{
              backgroundColor: 'var(--chill-danger-soft)',
              borderColor: 'var(--chill-danger)',
              color: 'var(--chill-danger)',
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate font-medium">{t('streamError')}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  clearError();
                  togglePlay();
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold"
                style={{ backgroundColor: 'var(--chill-surface)', color: 'var(--chill-text)' }}
              >
                <RefreshCw className="h-3 w-3" />
                {t('retry')}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearError();
                  nextStation();
                }}
                className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
              >
                {t('tryNext')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Precision Studio Frequency Tuner + Waveform */}
      <div
        className="my-2 rounded-2xl px-4 py-3 border"
        style={{
          backgroundColor: 'var(--chill-surface)',
          borderColor: 'var(--chill-border)',
        }}
      >
        <div className="flex items-end justify-between mb-2">
          <div className="flex items-baseline gap-1.5">
            <motion.span
              key={frequency}
              initial={{ opacity: 0.5, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="text-[38px] font-extrabold leading-none tracking-tight tabular-nums"
              style={{ color: 'var(--chill-text)' }}
            >
              {frequency}
            </motion.span>
            <span
              className="text-xs font-bold tracking-widest uppercase"
              style={{ color: 'var(--chill-accent)' }}
            >
              MHz
            </span>
          </div>

          {/* Acoustic Live Waveform */}
          <div className="flex items-end gap-[3px] h-7 pb-0.5" aria-hidden="true">
            {EQ_BARS.map((ratio, idx) => (
              <span
                key={idx}
                className={cn('w-[3px] rounded-full transition-all duration-300', status === 'playing' && 'eq-bar')}
                style={
                  {
                    height: `${Math.round(ratio * 24)}px`,
                    backgroundColor:
                      status === 'playing'
                        ? idx % 4 === 0
                          ? 'var(--chill-live)'
                          : 'var(--chill-accent)'
                        : 'var(--chill-border-strong)',
                    opacity: status === 'playing' ? 0.9 : 0.45,
                    '--eq-dur': `${0.52 + (idx % 5) * 0.14}s`,
                    '--eq-delay': `${idx * 0.04}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>

        {/* Precision Frequency Scale Track */}
        <div className="relative pt-2 pb-0.5">
          <div className="flex items-start justify-between">
            {DIAL_TICKS.map((mhz, i) => (
              <div key={mhz} className="flex flex-col items-center gap-1">
                <div
                  className={cn('w-[1.5px] rounded-full', i % 2 === 0 ? 'h-3' : 'h-1.5 mt-0.5')}
                  style={{
                    backgroundColor: i % 2 === 0 ? 'var(--chill-text-subtle)' : 'var(--chill-border-strong)',
                  }}
                />
                {i % 2 === 0 && (
                  <span
                    className="text-[9px] font-medium tabular-nums"
                    style={{ color: 'var(--chill-text-subtle)' }}
                  >
                    {mhz}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Animated Glowing Tuner Needle */}
          <motion.div
            aria-hidden="true"
            animate={{ left: `${dialPercent}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            className="pointer-events-none absolute top-1 -translate-x-1/2 flex flex-col items-center"
          >
            <div
              className="h-5 w-[2.5px] rounded-full"
              style={{
                backgroundColor: 'var(--chill-accent)',
                boxShadow: '0 0 10px var(--chill-accent-glow)',
              }}
            />
          </motion.div>
        </div>
      </div>

      {/* Primary Transport Deck */}
      <div className="flex items-center justify-between px-2 py-1">
        <button
          type="button"
          onClick={onSurpriseMe}
          disabled={isSurpriseLoading}
          aria-label={t('surpriseMe')}
          title={t('surpriseMe')}
          className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[var(--chill-surface-hover)] active:scale-90"
          style={{ color: 'var(--chill-text-muted)' }}
        >
          {isSurpriseLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shuffle className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={previousStation}
            aria-label={t('previousStation')}
            title={t('previousStation')}
            className="flex h-11 w-11 items-center justify-center rounded-full border transition-all hover:bg-[var(--chill-surface-hover)] active:scale-90"
            style={{
              backgroundColor: 'var(--chill-surface)',
              borderColor: 'var(--chill-border)',
              color: 'var(--chill-text)',
            }}
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => togglePlay()}
            aria-label={isPlaying ? t('pause') : t('play')}
            className="flex h-14 w-14 items-center justify-center rounded-full shadow-glow transition-all"
            style={{
              backgroundColor: 'var(--chill-accent)',
              color: 'var(--chill-accent-fg)',
            }}
          >
            {isBuffering ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6 ml-0.5" />
            )}
          </motion.button>

          <button
            type="button"
            onClick={nextStation}
            aria-label={t('nextStation')}
            title={t('nextStation')}
            className="flex h-11 w-11 items-center justify-center rounded-full border transition-all hover:bg-[var(--chill-surface-hover)] active:scale-90"
            style={{
              backgroundColor: 'var(--chill-surface)',
              borderColor: 'var(--chill-border)',
              color: 'var(--chill-text)',
            }}
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          disabled={!currentStation}
          onClick={() => {
            if (!currentStation) return;
            soundManager.play(fav ? 'favoriteRemove' : 'favoriteAdd');
            toggleFavorite(currentStation);
          }}
          aria-label={fav ? t('removeFromFavorites') : t('addToFavorites')}
          aria-pressed={fav}
          className="flex h-10 w-10 items-center justify-center rounded-full transition-all hover:bg-[var(--chill-surface-hover)] active:scale-90 disabled:opacity-35"
          style={{ color: fav ? 'var(--chill-danger)' : 'var(--chill-text-muted)' }}
        >
          <Heart className={cn('h-5 w-5', fav && 'fill-current')} />
        </button>
      </div>

      {/* Studio Utility Dock: Volume + Focus Noise + Sleep Timer */}
      <div
        className="mt-2 rounded-2xl p-3 border space-y-2.5"
        style={{
          backgroundColor: 'var(--chill-surface)',
          borderColor: 'var(--chill-border)',
        }}
      >
        {/* Volume Row */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? t('unmute') : t('mute')}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--chill-surface-hover)]"
            style={{ color: isMuted ? 'var(--chill-danger)' : 'var(--chill-text-muted)' }}
          >
            <VolumeIcon className="h-4 w-4" />
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            aria-label="Volume"
            className="studio-range flex-1"
          />

          <span
            className="w-8 text-right text-[11px] font-semibold tabular-nums"
            style={{ color: 'var(--chill-text-muted)' }}
          >
            {Math.round((isMuted ? 0 : volume) * 100)}%
          </span>
        </div>

        {/* Focus Noise + Sleep Timer Row */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              toggleNoise();
              if (!noiseEnabled) setShowNoiseSlider(true);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setShowNoiseSlider((v) => !v);
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-1.5 px-2.5 text-[11px] font-semibold transition-all border"
            style={{
              backgroundColor: noiseEnabled ? 'var(--chill-live-soft)' : 'var(--chill-surface-soft)',
              borderColor: noiseEnabled ? 'var(--chill-live)' : 'transparent',
              color: noiseEnabled ? 'var(--chill-live)' : 'var(--chill-text-muted)',
            }}
          >
            <Waves className="h-3.5 w-3.5" />
            <span>{t('focusNoise')}</span>
          </button>

          <div className="relative flex-1">
            <button
              type="button"
              onClick={() => setShowSleepMenu((v) => !v)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 px-2.5 text-[11px] font-semibold transition-all border tabular-nums"
              style={{
                backgroundColor: remainingText ? 'var(--chill-accent-soft)' : 'var(--chill-surface-soft)',
                borderColor: remainingText ? 'var(--chill-accent)' : 'transparent',
                color: remainingText ? 'var(--chill-accent)' : 'var(--chill-text-muted)',
              }}
            >
              <MoonStar className="h-3.5 w-3.5" />
              <span>{remainingText ?? t('sleepTimer')}</span>
            </button>

            <AnimatePresence>
              {showSleepMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  className="absolute bottom-full right-0 mb-2 w-44 rounded-xl p-1.5 shadow-studio border z-30 grid grid-cols-3 gap-1"
                  style={{
                    backgroundColor: 'var(--chill-surface)',
                    borderColor: 'var(--chill-border-strong)',
                  }}
                >
                  {SLEEP_TIMER_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setSleepTimer(opt.minutes);
                        setShowSleepMenu(false);
                      }}
                      className="rounded-lg py-1.5 text-[11px] font-semibold transition-colors hover:bg-[var(--chill-surface-hover)]"
                      style={{
                        color:
                          opt.minutes === null && !remainingText
                            ? 'var(--chill-accent)'
                            : 'var(--chill-text)',
                      }}
                    >
                      {opt.minutes === null ? t('sleepOff') : opt.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Inline Focus Noise Level Slider when active */}
        {noiseEnabled && showNoiseSlider && (
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[10px] font-medium" style={{ color: 'var(--chill-live)' }}>
              {t('focusNoise')}
            </span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={noiseVolume}
              onChange={(e) => setNoiseVolume(parseFloat(e.target.value))}
              aria-label="Focus noise volume"
              className="studio-range flex-1"
            />
            <span className="w-7 text-right text-[10px] tabular-nums" style={{ color: 'var(--chill-text-muted)' }}>
              {Math.round(noiseVolume * 100)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
