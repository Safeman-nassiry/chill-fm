import type { ReactNode } from 'react';
import { WifiOff, AlertTriangle, RefreshCw } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';

export function StationSkeletonList({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-2 py-1" aria-busy="true" aria-label="Loading stations">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-2xl px-2.5 py-2 animate-pulse"
          style={{ backgroundColor: 'var(--chill-surface)' }}
        >
          <div
            className="h-11 w-11 shrink-0 rounded-xl"
            style={{ backgroundColor: 'var(--chill-surface-hover)' }}
          />
          <div className="flex-1 space-y-2">
            <div
              className="h-3.5 w-3/5 rounded-full"
              style={{ backgroundColor: 'var(--chill-surface-hover)' }}
            />
            <div
              className="h-2.5 w-2/5 rounded-full"
              style={{ backgroundColor: 'var(--chill-surface-soft)' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyBlock({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
        style={{ backgroundColor: 'var(--chill-surface)', color: 'var(--chill-accent)' }}
      >
        {icon}
      </div>
      <h3 className="text-sm font-semibold" style={{ color: 'var(--chill-text)' }}>
        {title}
      </h3>
      <p className="mt-1 max-w-[240px] text-xs leading-relaxed" style={{ color: 'var(--chill-text-muted)' }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-full px-4 py-2 text-xs font-semibold transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--chill-accent)',
            color: 'var(--chill-accent-fg)',
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorBlock({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
        style={{ backgroundColor: 'var(--chill-danger-soft)', color: 'var(--chill-danger)' }}
      >
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold" style={{ color: 'var(--chill-text)' }}>
        {t('loadError')}
      </h3>
      <p className="mt-1 max-w-[230px] text-xs" style={{ color: 'var(--chill-text-muted)' }}>
        {t('loadErrorDesc')}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-transform active:scale-95"
        style={{
          backgroundColor: 'var(--chill-surface-hover)',
          color: 'var(--chill-text)',
        }}
      >
        <RefreshCw className="h-3.5 w-3.5" />
        {t('retry')}
      </button>
    </div>
  );
}

export function OfflineStrip({ isOffline }: { isOffline: boolean }) {
  const { t } = useI18n();
  if (!isOffline) return null;
  return (
    <div
      role="status"
      className="mx-3 mt-2 flex items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-[11px] font-semibold"
      style={{
        backgroundColor: 'var(--chill-danger-soft)',
        color: 'var(--chill-danger)',
      }}
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>{t('offline')}</span>
    </div>
  );
}
