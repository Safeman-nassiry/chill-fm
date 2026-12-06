import {
  Globe,
  Moon,
  Sun,
  SlidersHorizontal,
  PictureInPicture2,
  Minus,
  X,
} from 'lucide-react';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { useWidgetConfig } from '@/context/WidgetConfigContext';
import { useI18n } from '@/i18n/I18nProvider';
import { tauriBridge } from '@/services/tauriBridge';

interface TopHeaderProps {
  selectedCountry: string | null;
  onCountryOpen: () => void;
  onSettingsOpen: () => void;
}

export function TopHeader({
  selectedCountry,
  onCountryOpen,
  onSettingsOpen,
}: TopHeaderProps) {
  const { resolvedMode, toggleQuickDarkLight } = useThemeContext();
  const { config: widgetConfig, toggleWidget } = useWidgetConfig();
  const { t } = useI18n();

  const stopDrag = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <header
      data-tauri-drag-region
      className="flex h-[52px] shrink-0 items-center justify-between px-5"
    >
      <button
        type="button"
        onMouseDown={stopDrag}
        onClick={onCountryOpen}
        aria-label={t('selectCountryLabel')}
        className="flex items-center gap-2 py-1 text-[13px] font-medium transition-opacity hover:opacity-65 max-w-[155px]"
        style={{ color: 'var(--chill-text-muted)' }}
      >
        <Globe className="h-[16px] w-[16px] shrink-0" strokeWidth={1.65} />
        <span className="truncate">{selectedCountry || t('allCountries')}</span>
      </button>

      <div className="flex items-center gap-2.5" onMouseDown={stopDrag}>
        <button
          type="button"
          onClick={toggleWidget}
          aria-label={t('toggleWidget')}
          aria-pressed={widgetConfig.enabled}
          title={t('toggleWidget')}
          className="relative p-1 transition-opacity hover:opacity-55"
          style={{
            color: widgetConfig.enabled ? 'var(--chill-text)' : 'var(--chill-text-subtle)',
          }}
        >
          <PictureInPicture2 className="h-[18px] w-[18px]" strokeWidth={1.65} />
          {widgetConfig.enabled && (
            <span
              className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--chill-live)' }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={toggleQuickDarkLight}
          aria-label={t('toggleTheme')}
          title={t('toggleTheme')}
          className="p-1 transition-opacity hover:opacity-55"
          style={{ color: 'var(--chill-text)' }}
        >
          {resolvedMode === 'light' ? (
            <Moon className="h-[18px] w-[18px]" strokeWidth={1.65} />
          ) : (
            <Sun className="h-[18px] w-[18px]" strokeWidth={1.65} />
          )}
        </button>

        <button
          type="button"
          onClick={onSettingsOpen}
          aria-label={t('openSettings')}
          title={t('openSettings')}
          className="p-1 transition-opacity hover:opacity-55"
          style={{ color: 'var(--chill-text)' }}
        >
          <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={1.65} />
        </button>

        <span
          aria-hidden="true"
          className="mx-0.5 h-3.5 w-[1px]"
          style={{ backgroundColor: 'var(--chill-hairline)' }}
        />

        <button
          type="button"
          onClick={() => tauriBridge.minimizeMainWindow()}
          aria-label={t('minimizeWindow')}
          title={t('minimizeWindow')}
          className="p-1 transition-opacity hover:opacity-55"
          style={{ color: 'var(--chill-text-muted)' }}
        >
          <Minus className="h-[16px] w-[16px]" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => tauriBridge.hideMainWindow()}
          aria-label={t('hideToTray')}
          title={t('hideToTray')}
          className="p-1 transition-opacity hover:opacity-55"
          style={{ color: 'var(--chill-text-muted)' }}
        >
          <X className="h-[16px] w-[16px]" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
}
