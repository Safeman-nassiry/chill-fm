import { useState, useEffect } from 'react';
import { Plus, Trash2, Play, Loader2 } from 'lucide-react';
import { usePlayer } from '@/hooks/usePlayer';
import { useI18n } from '@/i18n/I18nProvider';
import { BlockedStorage } from '@/storage/desktopStorage';
import { tauriBridge } from '@/services/tauriBridge';
import { MinimalSwitch } from './AppearanceSubPage';

interface DiscoverySubPageProps {
  selectedCountry: string | null;
  onOpenCountryModal: () => void;
}

export function DiscoverySubPage({
  selectedCountry,
  onOpenCountryModal,
}: DiscoverySubPageProps) {
  const { t } = useI18n();
  const {
    customStations,
    addCustomStation,
    removeCustomStation,
    playStation,
    userPrefs,
    updateUserPrefs,
  } = usePlayer();

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [blockedCount, setBlockedCount] = useState(0);

  useEffect(() => {
    BlockedStorage.getBlocked().then((ids) => setBlockedCount(ids.length));
  }, []);

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('Enter a station name');
      return;
    }
    if (!url.trim()) {
      setFormError('Enter a stream URL');
      return;
    }

    setIsValidating(true);
    try {
      const validatedUrl = await tauriBridge.validateStreamUrl(url.trim());
      await addCustomStation({ name: name.trim(), url: validatedUrl });
      setName('');
      setUrl('');
    } catch (err) {
      const msg = typeof err === 'string' ? err : err instanceof Error ? err.message : 'Invalid stream URL';
      setFormError(msg);
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="space-y-6 pt-2">
      <div>
        <button
          type="button"
          onClick={onOpenCountryModal}
          className="flex w-full items-center justify-between border-b py-3.5 text-left transition-opacity hover:opacity-65"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          <span className="text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
            {t('defaultRegion')}
          </span>
          <span className="text-[13px]" style={{ color: 'var(--chill-text-muted)' }}>
            {selectedCountry || t('allCountries')} ›
          </span>
        </button>

        <button
          type="button"
          onClick={() => updateUserPrefs({ preferHd: !userPrefs.preferHd })}
          className="flex w-full items-center justify-between border-b py-3.5 text-left"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          <span className="text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
            {t('hdOnly')}
          </span>
          <MinimalSwitch on={userPrefs.preferHd} />
        </button>

        {blockedCount > 0 && (
          <div
            className="flex items-center justify-between border-b py-3.5"
            style={{ borderColor: 'var(--chill-hairline)' }}
          >
            <span className="text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
              {t('blockedStations')} ({blockedCount})
            </span>
            <button
              type="button"
              onClick={async () => {
                await BlockedStorage.unblockAll();
                setBlockedCount(0);
              }}
              className="text-[12px] font-medium underline"
              style={{ color: 'var(--chill-text)' }}
            >
              {t('unblockAll')}
            </button>
          </div>
        )}
      </div>

      {/* Add Custom Stream URL (validated by Rust validate_stream_url security guard) */}
      <form onSubmit={handleAddCustom} className="space-y-3">
        <div
          className="text-[11px] font-medium uppercase tracking-wider"
          style={{ color: 'var(--chill-text-subtle)' }}
        >
          {t('addCustomTitle')}
        </div>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('stationNamePlaceholder')}
          className="w-full border-b bg-transparent py-2 text-[14px] focus:outline-none"
          style={{ borderColor: 'var(--chill-hairline)', color: 'var(--chill-text)' }}
        />
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={t('streamUrlPlaceholder')}
          className="w-full border-b bg-transparent py-2 text-[14px] focus:outline-none"
          style={{ borderColor: 'var(--chill-hairline)', color: 'var(--chill-text)' }}
        />
        {formError && (
          <p className="text-[12px]" style={{ color: 'var(--chill-heart)' }}>
            {formError}
          </p>
        )}
        <button
          type="submit"
          disabled={isValidating}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold transition-opacity hover:opacity-85 disabled:opacity-60"
          style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
        >
          {isValidating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
          ) : (
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          )}
          {isValidating ? t('validatingStream') : t('addStreamBtn')}
        </button>
      </form>

      {customStations.length > 0 && (
        <div>
          {customStations.map((st) => (
            <div
              key={st.stationuuid}
              className="flex items-center justify-between gap-3 border-b py-3"
              style={{ borderColor: 'var(--chill-hairline)' }}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
                  {st.name}
                </div>
                <div className="truncate text-[11px]" style={{ color: 'var(--chill-text-muted)' }}>
                  {st.url}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playStation(st)}
                  aria-label={t('play')}
                  className="p-1 transition-opacity hover:opacity-60"
                  style={{ color: 'var(--chill-text)' }}
                >
                  <Play className="h-4 w-4" strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  onClick={() => removeCustomStation(st.stationuuid)}
                  aria-label="Remove"
                  className="p-1 transition-opacity hover:opacity-60"
                  style={{ color: 'var(--chill-text-muted)' }}
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.7} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
