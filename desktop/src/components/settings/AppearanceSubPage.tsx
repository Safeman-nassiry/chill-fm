import { Check } from 'lucide-react';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { useI18n } from '@/i18n/I18nProvider';
import { LIVING_THEME_IDS, MINIMAL_THEME_IDS, STUDIO_THEMES } from '@/constants/themes';
import type { StudioThemeId } from '@/types';

export function AppearanceSubPage() {
  const { t } = useI18n();
  const { prefs, setThemeId } = useThemeContext();

  const renderRow = (id: StudioThemeId) => {
    const theme = STUDIO_THEMES[id];
    const active = prefs.themeId === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => setThemeId(id)}
        className="flex w-full items-center justify-between border-b py-3 text-left transition-opacity hover:opacity-65"
        style={{ borderColor: 'var(--chill-hairline)' }}
      >
        <div className="flex items-center gap-3.5">
          <span
            className="h-6 w-6 rounded-full border shrink-0"
            style={{
              background: theme.swatchGradient,
              borderColor: theme.mode === 'light' ? 'rgba(15,15,16,0.14)' : 'rgba(255,255,255,0.2)',
            }}
          />
          <span
            className="text-[14px]"
            style={{
              color: 'var(--chill-text)',
              fontWeight: active ? 600 : 400,
            }}
          >
            {theme.name}
          </span>
        </div>

        {active && <Check className="h-4 w-4" strokeWidth={2} style={{ color: 'var(--chill-text)' }} />}
      </button>
    );
  };

  return (
    <div className="space-y-6 pt-2">
      <div>
        <div
          className="mb-1 text-[11px] font-medium uppercase tracking-wider"
          style={{ color: 'var(--chill-text-subtle)' }}
        >
          {t('minimalThemes')}
        </div>
        {MINIMAL_THEME_IDS.map(renderRow)}
      </div>

      <div>
        <div
          className="mb-1 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider"
          style={{ color: 'var(--chill-text-subtle)' }}
        >
          <span>{t('motionThemes')}</span>
          <span className="tabular-nums">30 FPS</span>
        </div>
        {LIVING_THEME_IDS.map(renderRow)}
      </div>
    </div>
  );
}

export function MinimalSwitch({ on }: { on: boolean }) {
  return (
    <span
      className="inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2px] transition-colors"
      style={{ backgroundColor: on ? 'var(--chill-text)' : 'var(--chill-hairline)' }}
    >
      <span
        className="h-[18px] w-[18px] rounded-full transition-transform"
        style={{
          backgroundColor: 'var(--chill-bg)',
          transform: on ? 'translateX(16px)' : 'translateX(0px)',
        }}
      />
    </span>
  );
}
