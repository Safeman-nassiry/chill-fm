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
  Moon,
  Waves,
  Loader2,
} from 'lucide-react';
import { usePlayer } from '@/hooks/usePlayer';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/i18n/I18nProvider';
import { soundManager } from '@/services/soundManager';
import { SLEEP_TIMER_OPTIONS } from '@/constants';
import { cn, formatRemainingTime, generateStationFrequency } from '@/utils';

interface TunerViewProps {
  onSurpriseMe: () => void;
  isSurpriseLoading?: boolean;
}

export function TunerView({ onSurpriseMe, isSurpriseLoading = false }: TunerViewProps) {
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
    error,
    togglePlay,
    nextStation,
    previousStation,
    setVolume,
    toggleMute,
    cycleAmbient,
    setSleepTimer,
    clearError,
  } = usePlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [showSleepMenu, setShowSleepMenu] = useState(false);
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
  const fav = currentStation ? isFavorite(currentStation.stationuuid) : false;
  const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="flex flex-1 flex-col justify-between overflow-hidden px-7 pb-6 pt-4">
      {/* 1. CENTERED SCULPTURAL FREQUENCY + DEDICATED STATION STAGE (NO ruler, NO boxes, huge calm whitespace) */}
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        {/* Bold Sculptural Frequency Readout */}
        <AnimatePresence mode="wait">
          <motion.div
            key={frequency}
            initial={{ opacity: 0.4, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0.4, y: -4 }}
            transition={{ duration: 0.18 }}
            className="flex items-baseline justify-center gap-2"
            dir="ltr"
          >
            <span
              className="freq-display text-[84px] leading-none"
              style={{ color: 'var(--chill-text)' }}
            >
              {frequency}
            </span>
            <span
              className="text-[13px] font-semibold tracking-[0.18em] uppercase"
              style={{ color: 'var(--chill-text-muted)' }}
            >
              FM
            </span>
          </motion.div>
        </AnimatePresence>

        {/* Dedicated Spacious Station Identity Stage */}
        <div className="mt-7 w-full max-w-[330px] min-h-[58px] flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStation?.stationuuid ?? 'empty'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="w-full flex flex-col items-center"
            >
              <h1
                className="line-clamp-2 text-[20px] font-semibold leading-snug tracking-[-0.02em]"
                style={{ color: 'var(--chill-text)' }}
              >
                {currentStation?.name ?? 'Chill FM'}
              </h1>

              <div
                className="mt-2 flex items-center justify-center gap-2 text-[13px] font-normal"
                style={{ color: 'var(--chill-text-muted)' }}
              >
                {status === 'playing' && (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: 'var(--chill-live)' }}
                  />
                )}
                <span className="truncate max-w-[260px]">
                  {status === 'loading' || status === 'buffering'
                    ? '...'
                    : currentStation?.country || t('allCountries')}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Inline ultra-minimal error recovery (only when needed) */}
        {error && (
          <div
            className="mt-3 flex items-center justify-center gap-3 text-[12px]"
            style={{ color: 'var(--chill-heart)' }}
          >
            <span>{t('streamError')}</span>
            <button
              type="button"
              onClick={() => {
                clearError();
                nextStation();
              }}
              className="underline font-medium"
            >
              {t('tryNext')}
            </button>
          </div>
        )}
      </div>

      {/* 2. CLEAN MINIMAL TRANSPORT + VOLUME FOOTER */}
      <div className="space-y-7 shrink-0">
        {/* Minimal Instagram-style Transport Controls */}
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={onSurpriseMe}
            disabled={isSurpriseLoading}
            aria-label={t('surpriseMe')}
            title={t('surpriseMe')}
            className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-55 active:scale-90"
            style={{ color: 'var(--chill-text-muted)' }}
          >
            {isSurpriseLoading ? (
              <Loader2 className="h-[19px] w-[19px] animate-spin" strokeWidth={1.65} />
            ) : (
              <Shuffle className="h-[19px] w-[19px]" strokeWidth={1.65} />
            )}
          </button>

          <button
            type="button"
            onClick={previousStation}
            aria-label={t('previousStation')}
            className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-55 active:scale-90"
            style={{ color: 'var(--chill-text)' }}
          >
            <SkipBack className="h-[22px] w-[22px]" strokeWidth={1.7} />
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => togglePlay()}
            aria-label={isPlaying ? t('pause') : t('play')}
            className="flex h-[60px] w-[60px] items-center justify-center rounded-full transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--chill-accent)',
              color: 'var(--chill-accent-fg)',
            }}
          >
            {isBuffering ? (
              <Loader2 className="h-6 w-6 animate-spin" strokeWidth={1.8} />
            ) : isPlaying ? (
              <Pause className="h-6 w-6 fill-current" strokeWidth={1.6} />
            ) : (
              <Play className="h-6 w-6 fill-current ml-0.5" strokeWidth={1.6} />
            )}
          </motion.button>

          <button
            type="button"
            onClick={nextStation}
            aria-label={t('nextStation')}
            className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-55 active:scale-90"
            style={{ color: 'var(--chill-text)' }}
          >
            <SkipForward className="h-[22px] w-[22px]" strokeWidth={1.7} />
          </button>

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
            className="flex h-10 w-10 items-center justify-center transition-transform active:scale-90 disabled:opacity-30"
            style={{ color: fav ? 'var(--chill-heart)' : 'var(--chill-text-muted)' }}
          >
            <Heart className={cn('h-[21px] w-[21px]', fav && 'fill-current')} strokeWidth={1.7} />
          </button>
        </div>

        {/* Whisper-Clean Volume Line + Quiet Icon-Only Utilities */}
        <div className="flex items-center gap-4">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? t('unmute') : t('mute')}
              className="transition-opacity hover:opacity-55 shrink-0"
              style={{ color: isMuted ? 'var(--chill-heart)' : 'var(--chill-text-muted)' }}
            >
              <VolumeIcon className="h-[18px] w-[18px]" strokeWidth={1.65} />
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Volume"
              className="minimal-range flex-1"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={cycleAmbient}
              aria-label={t('ambient')}
              title={
                ambientType === 'off'
                  ? t('ambient')
                  : t(`ambient${ambientType[0].toUpperCase()}${ambientType.slice(1)}`)
              }
              className="relative p-1 transition-opacity hover:opacity-60"
              style={{
                color: ambientType !== 'off' ? 'var(--chill-text)' : 'var(--chill-text-subtle)',
              }}
            >
              <Waves className="h-[18px] w-[18px]" strokeWidth={ambientType !== 'off' ? 2.1 : 1.6} />
              {ambientType !== 'off' && (
                <span
                  className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--chill-live)' }}
                />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSleepMenu((v) => !v)}
                aria-label={t('sleepTimer')}
                title={t('sleepTimer')}
                className="flex items-center gap-1 p-1 transition-opacity hover:opacity-60"
                style={{
                  color: remainingText ? 'var(--chill-text)' : 'var(--chill-text-subtle)',
                }}
              >
                <Moon className="h-[18px] w-[18px]" strokeWidth={remainingText ? 2.1 : 1.6} />
                {remainingText && (
                  <span className="text-[11px] font-medium tabular-nums">{remainingText}</span>
                )}
              </button>

              <AnimatePresence>
                {showSleepMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute bottom-full right-0 mb-2 flex items-center gap-1 rounded-xl border px-2 py-1.5 z-30"
                    style={{
                      backgroundColor: 'var(--chill-bg)',
                      borderColor: 'var(--chill-hairline)',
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
                        className="rounded-lg px-2 py-1 text-[11px] font-medium transition-opacity hover:opacity-60"
                        style={{
                          color:
                            opt.minutes === null && !remainingText
                              ? 'var(--chill-text)'
                              : 'var(--chill-text-muted)',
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
    </div>
  );
}
