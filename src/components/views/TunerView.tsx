import { useState, useEffect, useRef } from 'react';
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
  ChevronLeft,
  ChevronRight,
  Link2,
  Check,
  Plus,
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
} from '@/utils';

interface TunerViewProps {
  onSurpriseMe: () => void;
  onOpenCustomStream: () => void;
  isSurpriseLoading?: boolean;
}

// 41 fine Swiss precision ruler ticks (88 to 108 MHz, step 0.5 MHz)
const RULER_TICKS = Array.from({ length: 41 }, (_, i) => {
  const mhz = 88 + i * 0.5;
  const isMajor = i % 8 === 0; // 88, 92, 96, 100, 104, 108
  const isMid = !isMajor && i % 4 === 0; // 90, 94, 98, 102, 106
  return { i, mhz, isMajor, isMid };
});

// Symmetrical tactile dot-matrix waveform inspired by reference #7
const WAVE_DOTS = [
  0.22, 0.3, 0.42, 0.58, 0.78, 0.92, 1.0, 0.85, 0.65, 0.95, 0.72, 0.5, 0.88, 0.62, 0.44, 0.3, 0.22,
];

export function TunerView({
  onSurpriseMe,
  onOpenCustomStream,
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
    ambientType,
    sleepTimerEnd,
    presets,
    error,
    togglePlay,
    nextStation,
    previousStation,
    tuneByRatio,
    setVolume,
    toggleMute,
    cycleAmbient,
    setSleepTimer,
    pinPreset,
    playPreset,
    clearError,
  } = usePlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [remainingText, setRemainingText] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [dragPercent, setDragPercent] = useState<number | null>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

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

  const baseFrequency = currentStation ? generateStationFrequency(currentStation.stationuuid) : '98.4';
  const livePercent = dragPercent ?? frequencyToDialPercent(baseFrequency);
  const displayFrequency =
    dragPercent !== null ? (87.5 + (dragPercent / 100) * 20.5).toFixed(1) : baseFrequency;
  const paddedFreq = displayFrequency.length < 5 ? `0${displayFrequency}` : displayFrequency;

  const [glowA, glowB] = getStationColorPair(currentStation?.stationuuid ?? 'chill-fm-studio');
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

  const ambientLabel =
    ambientType === 'off'
      ? t('ambient')
      : t(`ambient${ambientType[0].toUpperCase()}${ambientType.slice(1)}`);

  const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  // Interactive draggable precision ruler handlers
  const ratioFromClientX = (clientX: number): number => {
    const el = rulerRef.current;
    if (!el) return 0.5;
    const rect = el.getBoundingClientRect();
    return Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const ratio = ratioFromClientX(e.clientX);
    setDragPercent(ratio * 100);
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const ratio = ratioFromClientX(e.clientX);
    setDragPercent(ratio * 100);
  };

  const handleRulerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const ratio = ratioFromClientX(e.clientX);
    setDragPercent(null);
    tuneByRatio(ratio);
  };

  const handleCopyStream = async () => {
    if (!currentStation) return;
    try {
      await navigator.clipboard.writeText(currentStation.url_resolved || currentStation.url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative flex flex-1 flex-col justify-between overflow-hidden px-4 py-1.5">
      {/* Subtle station-tinted atmospheric spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 left-1/2 h-40 w-80 -translate-x-1/2 rounded-full blur-3xl opacity-20 transition-all duration-700"
        style={{ background: `radial-gradient(circle, ${glowA}, ${glowB} 65%, transparent)` }}
      />

      {/* 1. Hero Station Glass Pill Stage (~76px) */}
      <div className="glass-panel relative rounded-2xl px-3 py-2.5 flex items-center gap-3">
        <StationArtwork
          stationuuid={currentStation?.stationuuid ?? 'chill-fm'}
          name={currentStation?.name ?? 'Chill FM'}
          favicon={currentStation?.favicon}
          size="md"
          isPlaying={status === 'playing'}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[9px] font-extrabold tracking-widest"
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
                className="rounded-md px-1.5 py-[1px] text-[9px] font-semibold tabular-nums"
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
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.14 }}
            >
              <h1
                className="truncate text-[15px] font-extrabold leading-snug tracking-tight"
                style={{ color: 'var(--chill-text)' }}
              >
                {currentStation?.name ?? t('selectStation')}
              </h1>
              <p
                className="flex items-center gap-1 truncate text-[11px]"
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

        {/* Right Quick Icons: Share/Copy & Favorite */}
        <div className="flex items-center gap-1 shrink-0">
          {currentStation && (
            <button
              type="button"
              onClick={handleCopyStream}
              title={copiedUrl ? t('copied') : t('copyStream')}
              aria-label={t('copyStream')}
              className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--chill-surface-hover)]"
              style={{ color: copiedUrl ? 'var(--chill-live)' : 'var(--chill-text-muted)' }}
            >
              {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            </button>
          )}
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
            className="flex h-8 w-8 items-center justify-center rounded-full transition-transform active:scale-90 hover:bg-[var(--chill-surface-hover)] disabled:opacity-35"
            style={{ color: fav ? 'var(--chill-danger)' : 'var(--chill-text-muted)' }}
          >
            <Heart className={cn('h-4 w-4', fav && 'fill-current')} />
          </button>
        </div>
      </div>

      {/* Inline Stream Error Strip (only renders on stream failure) */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-[11px] border"
            style={{
              backgroundColor: 'var(--chill-danger-soft)',
              borderColor: 'var(--chill-danger)',
              color: 'var(--chill-danger)',
            }}
          >
            <span className="inline-flex items-center gap-1.5 truncate font-semibold">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {t('streamError')}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  clearError();
                  togglePlay();
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold"
                style={{ backgroundColor: 'var(--chill-surface-solid)', color: 'var(--chill-text)' }}
              >
                <RefreshCw className="h-2.5 w-2.5" />
                {t('retry')}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearError();
                  nextStation();
                }}
                className="rounded-lg px-2 py-0.5 text-[10px] font-bold"
                style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
              >
                {t('tryNext')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Sculptural Swiss Precision FM Frequency Tuner + Interactive Ruler (~158px) */}
      <div className="glass-panel rounded-2xl px-4 py-3 flex flex-col gap-2">
        {/* Top Row: <  098.4 MHz  > + Dot-Matrix Acoustic Waveform */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={previousStation}
              aria-label={t('previousStation')}
              className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--chill-surface-hover)]"
              style={{ color: 'var(--chill-text-muted)' }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-baseline gap-1">
              <span className="text-[40px] font-extrabold leading-none tracking-tighter tabular-nums">
                {paddedFreq.startsWith('0') ? (
                  <>
                    <span style={{ color: 'var(--chill-text-subtle)', opacity: 0.45 }}>0</span>
                    <span style={{ color: 'var(--chill-text)' }}>{paddedFreq.slice(1)}</span>
                  </>
                ) : (
                  <span style={{ color: 'var(--chill-text)' }}>{paddedFreq}</span>
                )}
              </span>
              <span
                className="text-[11px] font-extrabold tracking-widest uppercase"
                style={{ color: 'var(--chill-accent)' }}
              >
                MHz
              </span>
            </div>

            <button
              type="button"
              onClick={nextStation}
              aria-label={t('nextStation')}
              className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--chill-surface-hover)]"
              style={{ color: 'var(--chill-text-muted)' }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Symmetrical Dot-Matrix Waveform (Reference #7) */}
          <div className="flex items-center gap-[3px] h-8" aria-hidden="true">
            {WAVE_DOTS.map((ratio, idx) => (
              <span
                key={idx}
                className={cn(
                  'w-[3px] rounded-full transition-all duration-300',
                  status === 'playing' && 'wave-pill'
                )}
                style={
                  {
                    height: status === 'playing' ? `${Math.max(4, Math.round(ratio * 28))}px` : '4px',
                    backgroundColor:
                      status === 'playing'
                        ? idx % 4 === 0
                          ? 'var(--chill-live)'
                          : 'var(--chill-accent)'
                        : 'var(--chill-text-subtle)',
                    opacity: status === 'playing' ? 0.92 : 0.4,
                    '--eq-dur': `${0.55 + (idx % 5) * 0.12}s`,
                    '--eq-delay': `${idx * 0.035}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>

        {/* Interactive Draggable Precision Ruler (References #5 & #6) */}
        <div
          ref={rulerRef}
          role="slider"
          aria-label={t('dragToTune')}
          aria-valuemin={88}
          aria-valuemax={108}
          aria-valuenow={parseFloat(displayFrequency)}
          tabIndex={0}
          onPointerDown={handleRulerPointerDown}
          onPointerMove={handleRulerPointerMove}
          onPointerUp={handleRulerPointerUp}
          title={t('dragToTune')}
          className="relative cursor-ew-resize select-none pt-3 pb-1 touch-none"
        >
          <div className="flex items-center justify-between h-7">
            {RULER_TICKS.map((tick) => (
              <div
                key={tick.i}
                className={cn(
                  'w-[1.25px] rounded-full transition-colors',
                  tick.isMajor ? 'h-6' : tick.isMid ? 'h-4' : 'h-2.5'
                )}
                style={{
                  backgroundColor: tick.isMajor
                    ? 'var(--chill-text-muted)'
                    : tick.isMid
                      ? 'var(--chill-text-subtle)'
                      : 'var(--chill-border-strong)',
                  opacity: tick.isMajor ? 0.85 : 0.6,
                }}
              />
            ))}
          </div>

          <div className="mt-1 flex items-center justify-between text-[9px] font-semibold tabular-nums" style={{ color: 'var(--chill-text-subtle)' }}>
            <span>88</span>
            <span>92</span>
            <span>96</span>
            <span>100</span>
            <span>104</span>
            <span>108</span>
          </div>

          {/* Tall Luminous Vertical Precision Needle */}
          <motion.div
            aria-hidden="true"
            animate={{ left: `${livePercent}%` }}
            transition={
              dragPercent !== null
                ? { duration: 0.02 }
                : { type: 'spring', stiffness: 260, damping: 26 }
            }
            className="pointer-events-none absolute top-0.5 bottom-4 -translate-x-1/2 flex flex-col items-center"
          >
            <div
              className="h-full w-[2.5px] rounded-full"
              style={{
                backgroundColor: 'var(--chill-needle)',
                boxShadow: '0 0 12px var(--chill-accent-glow)',
              }}
            />
          </motion.div>
        </div>
      </div>

      {/* 3. Five One-Tap Studio Preset Slots (P1 - P5) (~34px) */}
      <div className="grid grid-cols-5 gap-1.5" title={t('presetHint')}>
        {presets.map((slot, idx) => {
          const isSlotPlaying = Boolean(slot && currentStation?.stationuuid === slot.stationuuid);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => playPreset(idx)}
              onContextMenu={(e) => {
                e.preventDefault();
                pinPreset(idx, currentStation ?? null);
              }}
              title={
                slot
                  ? `${slot.name} — Right-click to replace with current`
                  : `Pin current station to P${idx + 1}`
              }
              className="glass-panel flex items-center justify-center gap-1 rounded-xl py-1.5 px-1.5 text-[10px] font-bold transition-all hover:bg-[var(--chill-surface-hover)] active:scale-95 truncate"
              style={{
                borderColor: isSlotPlaying ? 'var(--chill-accent)' : undefined,
                color: isSlotPlaying
                  ? 'var(--chill-accent)'
                  : slot
                    ? 'var(--chill-text)'
                    : 'var(--chill-text-subtle)',
              }}
            >
              <span className="shrink-0 opacity-70 tabular-nums">{idx + 1}</span>
              <span className="truncate">{slot ? slot.name.split(' ')[0] : '—'}</span>
            </button>
          );
        })}
      </div>

      {/* 4. Architectural Transport Deck (~56px) */}
      <div className="flex items-center justify-between px-3 py-0.5">
        <button
          type="button"
          onClick={onSurpriseMe}
          disabled={isSurpriseLoading}
          aria-label={t('surpriseMe')}
          title={t('surpriseMe')}
          className="glass-panel flex h-10 w-10 items-center justify-center rounded-full transition-all hover:bg-[var(--chill-surface-hover)] active:scale-90"
          style={{ color: 'var(--chill-text-muted)' }}
        >
          {isSurpriseLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shuffle className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={previousStation}
            aria-label={t('previousStation')}
            className="glass-panel flex h-11 w-11 items-center justify-center rounded-full transition-all hover:bg-[var(--chill-surface-hover)] active:scale-90"
            style={{ color: 'var(--chill-text)' }}
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => togglePlay()}
            aria-label={isPlaying ? t('pause') : t('play')}
            className="flex h-[54px] w-[54px] items-center justify-center rounded-full shadow-glow transition-all"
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
            className="glass-panel flex h-11 w-11 items-center justify-center rounded-full transition-all hover:bg-[var(--chill-surface-hover)] active:scale-90"
            style={{ color: 'var(--chill-text)' }}
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenCustomStream}
          aria-label={t('addCustomTitle')}
          title={t('addCustomTitle')}
          className="glass-panel flex h-10 w-10 items-center justify-center rounded-full transition-all hover:bg-[var(--chill-surface-hover)] active:scale-90"
          style={{ color: 'var(--chill-text-muted)' }}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* 5. Two-Column Bento Audio Instrument Row — ALWAYS VISIBLE (ZERO SCROLL) (~54px) */}
      <div className="flex items-stretch gap-2">
        {/* Left Bento: Master Volume Control */}
        <div className="glass-panel flex-[1.35] rounded-2xl px-3 py-2 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? t('unmute') : t('mute')}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-[var(--chill-surface-hover)]"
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
            className="studio-range flex-1 min-w-0"
          />

          <span
            className="w-8 text-right text-[11px] font-bold tabular-nums shrink-0"
            style={{ color: 'var(--chill-text)' }}
          >
            {Math.round((isMuted ? 0 : volume) * 100)}%
          </span>
        </div>

        {/* Right Bento: 3-Mode Ambience Cycle + Sleep Timer */}
        <div className="glass-panel flex-1 rounded-2xl p-1.5 flex items-center gap-1">
          <button
            type="button"
            onClick={cycleAmbient}
            title="Cycle Ambience: Off → Brown Noise → Soft Rain → Warm Vinyl"
            className="flex flex-1 items-center justify-center gap-1 rounded-xl py-2 px-1.5 text-[10px] font-bold transition-all truncate"
            style={{
              backgroundColor: ambientType !== 'off' ? 'var(--chill-live-soft)' : 'transparent',
              color: ambientType !== 'off' ? 'var(--chill-live)' : 'var(--chill-text-muted)',
            }}
          >
            <Waves className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{ambientLabel}</span>
          </button>

          <div className="relative flex-1">
            <button
              type="button"
              onClick={() => setShowSleepMenu((v) => !v)}
              className="flex w-full items-center justify-center gap-1 rounded-xl py-2 px-1.5 text-[10px] font-bold transition-all tabular-nums truncate"
              style={{
                backgroundColor: remainingText ? 'var(--chill-accent-soft)' : 'transparent',
                color: remainingText ? 'var(--chill-accent)' : 'var(--chill-text-muted)',
              }}
            >
              <MoonStar className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{remainingText ?? t('sleepTimer')}</span>
            </button>

            <AnimatePresence>
              {showSleepMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  className="glass-dock absolute bottom-full right-0 mb-2 w-44 rounded-2xl p-1.5 z-40 grid grid-cols-3 gap-1"
                >
                  {SLEEP_TIMER_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setSleepTimer(opt.minutes);
                        setShowSleepMenu(false);
                      }}
                      className="rounded-xl py-1.5 text-[11px] font-bold transition-colors hover:bg-[var(--chill-surface-hover)]"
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
      </div>
    </div>
  );
}
