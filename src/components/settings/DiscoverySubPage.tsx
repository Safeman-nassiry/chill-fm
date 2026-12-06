import { useState, useEffect } from 'react';
import { Globe, Sparkles, Plus, Trash2, Play, RefreshCw, ChevronRight } from 'lucide-react';
import { usePlayer } from '@/hooks/usePlayer';
import { useI18n } from '@/i18n/I18nProvider';
import { BlockedStorage } from '@/storage/chromeStorage';
import { TogglePill } from './AppearanceSubPage';

interface DiscoverySubPageProps {
  selectedCountry: string | null;
  onOpenCountryModal: () => void;
}

export function DiscoverySubPage({
  selectedCountry,
  onOpenCountryModal,
}: DiscoverySubPageProps) {
  const { t } = useI18n();
  const { customStations, addCustomStation, removeCustomStation, playStation, userPrefs, updateUserPrefs } =
    usePlayer();

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [blockedCount, setBlockedCount] = useState(0);

  useEffect(() => {
    BlockedStorage.getBlocked().then((ids) => setBlockedCount(ids.length));
  }, []);

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedUrl = url.trim();
    if (!trimmedName) {
      setFormError('Please enter a station name.');
      return;
    }
    if (!/^https?:\/\/.+/i.test(trimmedUrl)) {
      setFormError('URL must start with https:// or http://');
      return;
    }
    await addCustomStation({ name: trimmedName, url: trimmedUrl });
    setName('');
    setUrl('');
  };

  const handleUnblockAll = async () => {
    await BlockedStorage.unblockAll();
    setBlockedCount(0);
  };

  return (
    <div className="space-y-4">
      {/* Region & HD Preferences */}
      <section className="space-y-2">
        <button
          type="button"
          onClick={onOpenCountryModal}
          className="glass-panel flex w-full items-center justify-between rounded-2xl p-3 text-left transition-colors hover:bg-[var(--chill-surface-hover)]"
        >
          <div className="flex items-center gap-2.5">
            <Globe className="h-4 w-4" style={{ color: 'var(--chill-accent)' }} />
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                {t('defaultRegion')}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--chill-text-muted)' }}>
                {selectedCountry || t('allCountriesLong')}
              </div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4" style={{ color: 'var(--chill-text-subtle)' }} />
        </button>

        <button
          type="button"
          onClick={() => updateUserPrefs({ preferHd: !userPrefs.preferHd })}
          className="glass-panel flex w-full items-center justify-between rounded-2xl p-3 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--chill-live)' }} />
            <div className="min-w-0">
              <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                {t('preferHd')}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                {t('preferHdDesc')}
              </div>
            </div>
          </div>
          <TogglePill on={userPrefs.preferHd} />
        </button>
      </section>

      {/* Custom Radio Stream URLs (Inspired by Reference #5 Custom Mode!) */}
      <section className="glass-panel rounded-2xl p-3.5 space-y-2.5">
        <div className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
          {t('addCustomTitle')}
        </div>

        <form onSubmit={handleAddCustom} className="space-y-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('stationNamePlaceholder')}
            className="w-full rounded-xl px-3 py-2 text-xs border focus:outline-none"
            style={{
              backgroundColor: 'var(--chill-surface-soft)',
              borderColor: 'var(--chill-border-strong)',
              color: 'var(--chill-text)',
            }}
          />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t('streamUrlPlaceholder')}
            className="w-full rounded-xl px-3 py-2 text-xs border focus:outline-none"
            style={{
              backgroundColor: 'var(--chill-surface-soft)',
              borderColor: 'var(--chill-border-strong)',
              color: 'var(--chill-text)',
            }}
          />
          {formError && (
            <p className="text-[11px] font-medium" style={{ color: 'var(--chill-danger)' }}>
              {formError}
            </p>
          )}
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-transform active:scale-[0.98]"
            style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            {t('addStreamBtn')}
          </button>
        </form>

        {customStations.length > 0 && (
          <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--chill-border)' }}>
            {customStations.map((st) => (
              <div
                key={st.stationuuid}
                className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2"
                style={{ backgroundColor: 'var(--chill-surface-soft)' }}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                    {st.name}
                  </div>
                  <div className="truncate text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                    {st.url}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => playStation(st)}
                    aria-label={t('play')}
                    className="flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{ backgroundColor: 'var(--chill-accent-soft)', color: 'var(--chill-accent)' }}
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCustomStation(st.stationuuid)}
                    aria-label="Remove custom station"
                    className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--chill-danger-soft)]"
                    style={{ color: 'var(--chill-danger)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Filtered Offline Stations */}
      <section className="glass-panel flex items-center justify-between rounded-2xl p-3">
        <div>
          <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
            {t('blockedStations')} ({blockedCount})
          </div>
          <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
            {blockedCount === 0 ? t('noBlockedStations') : t('blockedStationsDesc')}
          </div>
        </div>
        {blockedCount > 0 && (
          <button
            type="button"
            onClick={handleUnblockAll}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
            style={{ backgroundColor: 'var(--chill-accent-soft)', color: 'var(--chill-accent)' }}
          >
            <RefreshCw className="h-3 w-3" />
            {t('unblockAll')}
          </button>
        )}
      </section>
    </div>
  );
}
