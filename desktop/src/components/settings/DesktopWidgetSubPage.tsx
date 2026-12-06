import { Check, Play, SkipBack, SkipForward, ArrowUpRight } from 'lucide-react';
import { useWidgetConfig } from '@/context/WidgetConfigContext';
import { useI18n } from '@/i18n/I18nProvider';
import {
  LIVING_THEME_IDS,
  MINIMAL_THEME_IDS,
  STUDIO_THEMES,
  resolveStudioTheme,
} from '@/constants/themes';
import { LivingBackdrop } from '@/components/theme/LivingBackdrop';
import { MinimalSwitch } from './AppearanceSubPage';
import type { StudioThemeId, WidgetPosition } from '@/types';

export function DesktopWidgetSubPage() {
  const { t } = useI18n();
  const { config, updateConfig } = useWidgetConfig();
  const previewTheme = resolveStudioTheme(config.themeId, 'electric-blue');

  const positions: { id: WidgetPosition; label: string }[] = [
    { id: 'top-left', label: t('widgetPosLeft') },
    { id: 'top-center', label: t('widgetPosCenter') },
    { id: 'top-right', label: t('widgetPosRight') },
  ];

  const renderThemeRow = (id: StudioThemeId) => {
    const theme = STUDIO_THEMES[id];
    const active = config.themeId === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => updateConfig({ themeId: id })}
        className="flex w-full items-center justify-between border-b py-3 text-left transition-opacity hover:opacity-65"
        style={{ borderColor: 'var(--chill-hairline)' }}
      >
        <div className="flex items-center gap-3.5">
          <span
            className="h-6 w-6 rounded-full border shrink-0"
            style={{
              background: theme.swatchGradient,
              borderColor:
                theme.mode === 'light' ? 'rgba(15,15,16,0.14)' : 'rgba(255,255,255,0.22)',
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
      {/* Live Mini Preview of the Floating Desktop Capsule */}
      <div className="flex justify-center py-1">
        <div
          className="relative overflow-hidden rounded-[18px] border transition-all duration-200"
          style={{
            width: config.compact ? '252px' : '100%',
            height: config.compact ? '56px' : '64px',
            backgroundColor: previewTheme.bg,
            borderColor:
              previewTheme.mode === 'dark'
                ? 'rgba(255, 255, 255, 0.16)'
                : 'rgba(15, 15, 16, 0.12)',
            opacity: config.enabled ? 1 : 0.45,
          }}
        >
          <LivingBackdrop themeId={previewTheme.id} variant="widget" />
          <div
            className="relative z-10 flex h-full w-full items-center justify-between px-4"
            dir="ltr"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: previewTheme.live }}
                />
                <span
                  className="freq-display text-[17px] leading-none"
                  style={{ color: previewTheme.text }}
                >
                  98.4
                </span>
                <span
                  className="text-[9px] font-semibold tracking-[0.14em]"
                  style={{ color: previewTheme.textMuted }}
                >
                  FM
                </span>
              </div>
              <p
                className="mt-1 truncate text-[11px] font-medium"
                style={{ color: previewTheme.textMuted }}
              >
                Chill FM Live
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <SkipBack className="h-3.5 w-3.5 opacity-80" style={{ color: previewTheme.text }} />
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full"
                style={{
                  backgroundColor: previewTheme.accent,
                  color: previewTheme.accentFg,
                }}
              >
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              </span>
              <SkipForward className="h-3.5 w-3.5 opacity-80" style={{ color: previewTheme.text }} />
              <ArrowUpRight className="h-3.5 w-3.5 opacity-65" style={{ color: previewTheme.text }} />
            </div>
          </div>
        </div>
      </div>

      {/* Core Widget Controls */}
      <div>
        <button
          type="button"
          onClick={() => updateConfig({ enabled: !config.enabled })}
          className="flex w-full items-center justify-between border-b py-3.5 text-left"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          <span className="text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
            {t('widgetEnabled')}
          </span>
          <MinimalSwitch on={config.enabled} />
        </button>

        <button
          type="button"
          onClick={() => updateConfig({ alwaysOnTop: !config.alwaysOnTop })}
          className="flex w-full items-center justify-between border-b py-3.5 text-left"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          <span className="text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
            {t('widgetAlwaysOnTop')}
          </span>
          <MinimalSwitch on={config.alwaysOnTop} />
        </button>

        <button
          type="button"
          onClick={() => updateConfig({ compact: !config.compact })}
          className="flex w-full items-center justify-between border-b py-3.5 text-left"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          <span className="text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
            {t('widgetCompact')}
          </span>
          <MinimalSwitch on={config.compact} />
        </button>
      </div>

      {/* Screen Position Selector */}
      <div className="space-y-2.5">
        <div
          className="text-[11px] font-medium uppercase tracking-wider"
          style={{ color: 'var(--chill-text-subtle)' }}
        >
          {t('widgetPosition')}
        </div>
        <div
          className="grid grid-cols-3 border-b pb-3"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          {positions.map((pos) => {
            const active = config.position === pos.id;
            return (
              <button
                key={pos.id}
                type="button"
                onClick={() => updateConfig({ position: pos.id })}
                className="relative py-1 text-center text-[13px] transition-opacity hover:opacity-65"
                style={{
                  color: active ? 'var(--chill-text)' : 'var(--chill-text-muted)',
                  fontWeight: active ? 600 : 400,
                }}
              >
                {pos.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Widget Theme Picker */}
      <div className="space-y-5">
        <div>
          <div
            className="mb-1 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider"
            style={{ color: 'var(--chill-text-subtle)' }}
          >
            <span>
              {t('widgetTheme')} · {t('motionThemes')}
            </span>
            <span className="tabular-nums">30 FPS</span>
          </div>
          {LIVING_THEME_IDS.map(renderThemeRow)}
        </div>

        <div>
          <div
            className="mb-1 text-[11px] font-medium uppercase tracking-wider"
            style={{ color: 'var(--chill-text-subtle)' }}
          >
            {t('minimalThemes')}
          </div>
          {MINIMAL_THEME_IDS.map(renderThemeRow)}
        </div>
      </div>
    </div>
  );
}
