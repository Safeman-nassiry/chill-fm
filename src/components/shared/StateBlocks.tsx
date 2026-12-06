import type { ReactNode } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';

export function StationSkeletonList({ count = 7 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading stations">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="border-b py-3.5 space-y-2 animate-pulse"
          style={{ borderColor: 'var(--chill-hairline)' }}
        >
          <div
            className="h-3.5 w-3/5 rounded-full"
            style={{ backgroundColor: 'var(--chill-bg-subtle)' }}
          />
          <div
            className="h-2.5 w-1/3 rounded-full"
            style={{ backgroundColor: 'var(--chill-bg-subtle)' }}
          />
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
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-3" style={{ color: 'var(--chill-text-subtle)' }}>
        {icon}
      </div>
      <h3 className="text-[14px] font-semibold" style={{ color: 'var(--chill-text)' }}>
        {title}
      </h3>
      <p className="mt-1 max-w-[230px] text-[12px] leading-relaxed" style={{ color: 'var(--chill-text-muted)' }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-full px-5 py-2 text-[12px] font-semibold transition-opacity hover:opacity-80"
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
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <h3 className="text-[14px] font-semibold" style={{ color: 'var(--chill-text)' }}>
        {t('loadError')}
      </h3>
      <p className="mt-1 max-w-[230px] text-[12px]" style={{ color: 'var(--chill-text-muted)' }}>
        {t('loadErrorDesc')}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold underline"
        style={{ color: 'var(--chill-text)' }}
      >
        <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.7} />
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
      className="flex items-center justify-center gap-2 border-b py-1.5 text-[11px] font-medium"
      style={{
        borderColor: 'var(--chill-hairline)',
        color: 'var(--chill-heart)',
      }}
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
      <span>{t('offline')}</span>
    </div>
  );
}
