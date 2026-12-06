import { Globe, Moon, Sun, SlidersHorizontal } from 'lucide-react';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { useI18n } from '@/i18n/I18nProvider';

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
  const { t } = useI18n();

  return (
    <header className="flex h-[52px] shrink-0 items-center justify-between px-6">
      <button
        type="button"
        onClick={onCountryOpen}
        aria-label={t('selectCountryLabel')}
        className="flex items-center gap-2 py-1 text-[13px] font-medium transition-opacity hover:opacity-65 max-w-[180px]"
        style={{ color: 'var(--chill-text-muted)' }}
      >
        <Globe className="h-[17px] w-[17px] shrink-0" strokeWidth={1.65} />
        <span className="truncate">{selectedCountry || t('allCountries')}</span>
      </button>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggleQuickDarkLight}
          aria-label={t('toggleTheme')}
          className="p-1 transition-opacity hover:opacity-55"
          style={{ color: 'var(--chill-text)' }}
        >
          {resolvedMode === 'light' ? (
            <Moon className="h-[19px] w-[19px]" strokeWidth={1.65} />
          ) : (
            <Sun className="h-[19px] w-[19px]" strokeWidth={1.65} />
          )}
        </button>

        <button
          type="button"
          onClick={onSettingsOpen}
          aria-label={t('openSettings')}
          className="p-1 transition-opacity hover:opacity-55"
          style={{ color: 'var(--chill-text)' }}
        >
          <SlidersHorizontal className="h-[19px] w-[19px]" strokeWidth={1.65} />
        </button>
      </div>
    </header>
  );
}
