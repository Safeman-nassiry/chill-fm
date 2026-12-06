import { Check } from 'lucide-react';
import { usePlayer } from '@/hooks/usePlayer';
import { useI18n } from '@/i18n/I18nProvider';
import { AMBIENT_MODES, SLEEP_TIMER_OPTIONS } from '@/constants';
import { MinimalSwitch } from './AppearanceSubPage';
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

  return (
    <div className="space-y-6 pt-2">
      {/* Ambience Soundscape */}
      <div>
        <div className="mb-1 text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--chill-text-subtle)' }}>
          {t('ambient')}
        </div>
        {AMBIENT_MODES.map((m) => {
          const active = ambientType === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setAmbientType(m.id as AmbientSoundType)}
              className="flex w-full items-center justify-between border-b py-3 text-left text-[14px] transition-opacity hover:opacity-65"
              style={{
                borderColor: 'var(--chill-hairline)',
                color: 'var(--chill-text)',
                fontWeight: active ? 600 : 400,
              }}
            >
              <span>{t(m.labelKey)}</span>
              {active && <Check className="h-4 w-4" strokeWidth={2} />}
            </button>
          );
        })}

        {ambientType !== 'off' && (
          <div className="flex items-center gap-3 pt-3">
            <span className="text-[12px]" style={{ color: 'var(--chill-text-muted)' }}>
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
              className="minimal-range flex-1"
            />
          </div>
        )}
      </div>

      {/* Sleep Timer */}
      <div className="space-y-2.5">
        <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--chill-text-subtle)' }}>
          {t('sleepTimer')}
        </div>
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--chill-hairline)' }}>
          {SLEEP_TIMER_OPTIONS.map((opt) => {
            const active = opt.minutes === null && !sleepTimerEnd;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setSleepTimer(opt.minutes)}
                className="text-[13px] transition-opacity hover:opacity-60"
                style={{
                  color: active ? 'var(--chill-text)' : 'var(--chill-text-muted)',
                  fontWeight: active ? 600 : 400,
                }}
              >
                {opt.minutes === null ? t('sleepOff') : opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Simple Toggles */}
      <div>
        <button
          type="button"
          onClick={() => updateUserPrefs({ autoSkipBroken: !userPrefs.autoSkipBroken })}
          className="flex w-full items-center justify-between border-b py-3.5 text-left"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          <span className="text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
            {t('autoSkipBroken')}
          </span>
          <MinimalSwitch on={userPrefs.autoSkipBroken} />
        </button>

        <button
          type="button"
          onClick={() => updateUserPrefs({ uiSounds: !userPrefs.uiSounds })}
          className="flex w-full items-center justify-between border-b py-3.5 text-left"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          <span className="text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
            {t('uiSounds')}
          </span>
          <MinimalSwitch on={userPrefs.uiSounds} />
        </button>
      </div>
    </div>
  );
}
