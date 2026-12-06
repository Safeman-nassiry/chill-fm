import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Check, Loader2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { LivingBackdrop } from '@/components/theme/LivingBackdrop';
import type { Country } from '@/types';

interface CountryModalProps {
  isOpen: boolean;
  onClose: () => void;
  countries: Country[];
  isLoading: boolean;
  selectedCountry: string | null;
  onSelect: (country: string | null) => void;
}

export function CountryModal({
  isOpen,
  onClose,
  countries,
  isLoading,
  selectedCountry,
  onSelect,
}: CountryModalProps) {
  const { t } = useI18n();
  const { prefs } = useThemeContext();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries.slice(0, 140);
    return countries.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 140);
  }, [countries, search]);

  const handleChoose = (name: string | null) => {
    onSelect(name);
    setSearch('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label={t('selectCountry')}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden"
          style={{ backgroundColor: 'var(--chill-bg)' }}
        >
          <LivingBackdrop themeId={prefs.themeId} />
          <div
            data-tauri-drag-region
            className="relative z-10 flex h-[52px] shrink-0 items-center justify-between border-b px-6"
            style={{ borderColor: 'var(--chill-hairline)' }}
          >
            <h2
              data-tauri-drag-region
              className="text-[15px] font-semibold"
              style={{ color: 'var(--chill-text)' }}
            >
              {t('selectCountry')}
            </h2>
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onClose}
              aria-label="Close"
              className="p-1 transition-opacity hover:opacity-55"
              style={{ color: 'var(--chill-text)' }}
            >
              <X className="h-[19px] w-[19px]" strokeWidth={1.65} />
            </button>
          </div>

          <div
            className="relative z-10 flex items-center gap-3 border-b px-6 py-2.5 shrink-0"
            style={{ borderColor: 'var(--chill-hairline)' }}
          >
            <Search className="h-[17px] w-[17px] shrink-0" strokeWidth={1.65} style={{ color: 'var(--chill-text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchCountries')}
              autoFocus
              className="w-full bg-transparent text-[14px] focus:outline-none"
              style={{ color: 'var(--chill-text)' }}
            />
          </div>

          <div className="relative z-10 flex-1 overflow-y-auto px-6 pb-6">
            <button
              type="button"
              onClick={() => handleChoose(null)}
              className="flex w-full items-center justify-between border-b py-3.5 text-left text-[15px] font-medium transition-opacity hover:opacity-60"
              style={{ borderColor: 'var(--chill-hairline)', color: 'var(--chill-text)' }}
            >
              <span>{t('allCountriesLong')}</span>
              {selectedCountry === null && <Check className="h-4 w-4" strokeWidth={2} />}
            </button>

            {isLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--chill-text-muted)' }} />
              </div>
            ) : filtered.length === 0 ? (
              <p className="py-8 text-center text-[13px]" style={{ color: 'var(--chill-text-muted)' }}>
                {t('noCountriesFound')}
              </p>
            ) : (
              filtered.map((country) => {
                const active = selectedCountry === country.name;
                return (
                  <button
                    key={`${country.iso_3166_1}-${country.name}`}
                    type="button"
                    onClick={() => handleChoose(country.name)}
                    className="flex w-full items-baseline justify-between gap-3 border-b py-3 text-left transition-opacity hover:opacity-60"
                    style={{ borderColor: 'var(--chill-hairline)', color: 'var(--chill-text)' }}
                  >
                    <span className="truncate text-[16px] font-medium tracking-tight">
                      {country.name}
                    </span>
                    <span
                      className="shrink-0 text-[12px] tabular-nums"
                      style={{ color: active ? 'var(--chill-text)' : 'var(--chill-text-subtle)' }}
                    >
                      {active ? '✓' : country.stationcount.toLocaleString()}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
