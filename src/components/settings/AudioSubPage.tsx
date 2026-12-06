import { Waves, Volume2, FastForward, Keyboard, MoonStar } from 'lucide-react';
import { usePlayer } from '@/hooks/usePlayer';
import { useI18n } from '@/i18n/I18nProvider';
import { AMBIENT_MODES, SLEEP_TIMER_OPTIONS } from '@/constants';
import { TogglePill } from './AppearanceSubPage';
import type { AmbientSoundType } from '@/types';

export function AudioSubPage() {
  const { t } = useI18n();
  const {
    ambientType,
    noiseVolume,
    sleepTimerEnd,
    userPrefs,
    setAmbientType,
    setNoiseVolume,
    setSleepTimer,
    updateUserPrefs,
  } = usePlayer();

  const shortcuts = [
    { key: 'Space', label: `${t('play')} / ${t('pause')}` },
    { key: 'Shift + → / ←', label: `${t('nextStation')} / ${t('previousStation')}` },
    { key: '↑ / ↓', label: 'Volume' },
    { key: 'M', label: `${t('mute')} / ${t('unmute')}` },
    { key: 'Ctrl + K', label: t('search') },
  ];

  return (
    <div className="space-y-4">
      {/* 3-Mode Focus Soundscape Mixer */}
      <section className="glass-panel rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center gap-2">
          <Waves className="h-4 w-4" style={{ color: 'var(--chill-live)' }} />
          <div>
            <div className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
              {t('focusSoundscape')}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
              {t('focusSoundscapeDesc')}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {AMBIENT_MODES.map((m) => {
            const active = ambientType === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setAmbientType(m.id as AmbientSoundType)}
                className="rounded-xl py-2 px-3 text-xs font-semibold transition-all border"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--chill-accent)',
                        borderColor: 'var(--chill-accent)',
                        color: 'var(--chill-accent-fg)',
                      }
                    : {
                        backgroundColor: 'var(--chill-surface-soft)',
                        borderColor: 'var(--chill-border)',
                        color: 'var(--chill-text)',
                      }
                }
              >
                {t(m.labelKey)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <span className="text-[11px] font-medium shrink-0" style={{ color: 'var(--chill-text-muted)' }}>
            {t('ambientVolume')}
          </span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={noiseVolume}
            onChange={(e) => setNoiseVolume(parseFloat(e.target.value))}
            aria-label={t('ambientVolume')}
            className="studio-range flex-1"
          />
          <span className="w-8 text-right text-[11px] font-semibold tabular-nums" style={{ color: 'var(--chill-text)' }}>
            {Math.round(noiseVolume * 100)}%
          </span>
        </div>
      </section>

      {/* Sleep Timer Quick Selector */}
      <section className="glass-panel rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center gap-2">
          <MoonStar className="h-4 w-4" style={{ color: 'var(--chill-accent)' }} />
          <span className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
            {t('sleepTimer')}
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1">
          {SLEEP_TIMER_OPTIONS.map((opt) => {
            const isOffActive = opt.minutes === null && !sleepTimerEnd;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setSleepTimer(opt.minutes)}
                className="rounded-lg py-1.5 text-[11px] font-semibold transition-colors"
                style={{
                  backgroundColor: isOffActive ? 'var(--chill-accent)' : 'var(--chill-surface-soft)',
                  color: isOffActive ? 'var(--chill-accent-fg)' : 'var(--chill-text)',
                }}
              >
                {opt.minutes === null ? t('sleepOff') : opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Playback Behavior Toggles */}
      <section className="space-y-2">
        <button
          type="button"
          onClick={() => updateUserPrefs({ autoSkipBroken: !userPrefs.autoSkipBroken })}
          className="glass-panel flex w-full items-center justify-between rounded-2xl p-3 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <FastForward className="h-4 w-4 shrink-0" style={{ color: 'var(--chill-accent)' }} />
            <div className="min-w-0">
              <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                {t('autoSkipBroken')}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                {t('autoSkipBrokenDesc')}
              </div>
            </div>
          </div>
          <TogglePill on={userPrefs.autoSkipBroken} />
        </button>

        <button
          type="button"
          onClick={() => updateUserPrefs({ uiSounds: !userPrefs.uiSounds })}
          className="glass-panel flex w-full items-center justify-between rounded-2xl p-3 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Volume2 className="h-4 w-4 shrink-0" style={{ color: 'var(--chill-live)' }} />
            <div className="min-w-0">
              <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                {t('uiSounds')}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                {t('uiSoundsDesc')}
              </div>
            </div>
          </div>
          <TogglePill on={userPrefs.uiSounds} />
        </button>
      </section>

      {/* Keyboard Shortcuts */}
      <section className="glass-panel rounded-2xl p-3.5 space-y-2">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4" style={{ color: 'var(--chill-text-muted)' }} />
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--chill-text-muted)' }}>
            {t('shortcuts')}
          </span>
        </div>
        <div className="space-y-1.5">
          {shortcuts.map((s) => (
            <div key={s.key} className="flex items-center justify-between text-[11px]">
              <span style={{ color: 'var(--chill-text-muted)' }}>{s.label}</span>
              <kbd
                className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold"
                style={{ backgroundColor: 'var(--chill-surface-soft)', color: 'var(--chill-text)' }}
              >
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
