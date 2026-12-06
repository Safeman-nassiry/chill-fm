import { Globe, Moon, Sun, Settings, Palette } from 'lucide-react';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { useI18n } from '@/i18n/I18nProvider';
import { countryCodeToFlag } from '@/utils';

interface TopHeaderProps {
  selectedCountry: string | null;
  selectedCountryCode?: string | null;
  onCountryOpen: () => void;
  onThemesOpen: () => void;
  onSettingsOpen: () => void;
}

export function TopHeader({
  selectedCountry,
  selectedCountryCode,
  onCountryOpen,
  onThemesOpen,
  onSettingsOpen,
}: TopHeaderProps) {
  const { resolvedMode, toggleQuickDarkLight } = useThemeContext();
  const { t } = useI18n();

  return (
    <header className="relative z-20 flex h-[48px] shrink-0 items-center justify-between px-4">
      {/* Brand Lockup */}
      <div className="flex items-center gap-2 min-w-0">
        <svg
          width="26"
          height="26"
          viewBox="0 0 128 128"
          fill="none"
          aria-hidden="true"
          className="shrink-0 rounded-lg shadow-studio-sm"
        >
          <defs>
            <radialGradient id="hdrBg2" cx="30%" cy="22%" r="88%">
              <stop offset="0%" stopColor="#253048" />
              <stop offset="60%" stopColor="#111622" />
              <stop offset="100%" stopColor="#090C13" />
            </radialGradient>
            <linearGradient id="hdrSig2" x1="24" y1="104" x2="108" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF522E" />
              <stop offset="50%" stopColor="#FF832B" />
              <stop offset="100%" stopColor="#FFD07F" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="124" height="124" rx="28" fill="url(#hdrBg2)" />
          <path d="M 40 28 A 58 58 0 0 1 98 86" stroke="url(#hdrSig2)" strokeWidth="11" strokeLinecap="round" />
          <path d="M 40 50 A 36 36 0 0 1 76 86" stroke="url(#hdrSig2)" strokeWidth="10.5" strokeLinecap="round" opacity="0.82" />
          <line x1="40" y1="86" x2="80" y2="46" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
          <circle cx="40" cy="86" r="12.5" fill="url(#hdrSig2)" />
          <circle cx="40" cy="86" r="5" fill="#FFFFFF" />
          <circle cx="96" cy="32" r="7" fill="#2DD4BF" />
        </svg>

        <div className="flex items-baseline gap-1">
          <span className="text-[15px] font-extrabold tracking-tight" style={{ color: 'var(--chill-text)' }}>
            Chill
          </span>
          <span className="text-[15px] font-extrabold tracking-tight" style={{ color: 'var(--chill-accent)' }}>
            FM
          </span>
        </div>
      </div>

      {/* Right Glass Controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onCountryOpen}
          aria-label={t('selectCountryLabel')}
          className="glass-panel flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors max-w-[136px] hover:bg-[var(--chill-surface-hover)]"
          style={{ color: 'var(--chill-text)' }}
        >
          {selectedCountryCode ? (
            <span className="text-xs leading-none">{countryCodeToFlag(selectedCountryCode)}</span>
          ) : (
            <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--chill-accent)' }} />
          )}
          <span className="truncate">{selectedCountry || t('allCountries')}</span>
        </button>

        <button
          type="button"
          onClick={onThemesOpen}
          aria-label={t('secAppearance')}
          title={t('secAppearance')}
          className="glass-panel flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--chill-surface-hover)]"
          style={{ color: 'var(--chill-accent)' }}
        >
          <Palette className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={toggleQuickDarkLight}
          aria-label={t('toggleTheme')}
          title={t('toggleTheme')}
          className="glass-panel flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--chill-surface-hover)]"
          style={{ color: 'var(--chill-text-muted)' }}
        >
          {resolvedMode === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onSettingsOpen}
          aria-label={t('openSettings')}
          title={t('settings')}
          className="glass-panel flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--chill-surface-hover)]"
          style={{ color: 'var(--chill-text-muted)' }}
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
