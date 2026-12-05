import { Radio, Compass, Search, Heart } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import type { NavTab } from '@/types';

interface BottomNavProps {
  activeTab: NavTab;
  favoritesCount: number;
  onTabChange: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, favoritesCount, onTabChange }: BottomNavProps) {
  const { t } = useI18n();

  const tabs: { id: NavTab; label: string; icon: typeof Radio; badge?: number }[] = [
    { id: 'tuner', label: t('tuner'), icon: Radio },
    { id: 'discover', label: t('discover'), icon: Compass },
    { id: 'search', label: t('search'), icon: Search },
    { id: 'library', label: t('library'), icon: Heart, badge: favoritesCount },
  ];

  return (
    <nav
      role="tablist"
      aria-label="Main navigation"
      className="grid grid-cols-4 px-2 py-1.5 shrink-0 border-t"
      style={{
        backgroundColor: 'var(--chill-surface)',
        borderColor: 'var(--chill-border)',
      }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onTabChange(tab.id)}
            className="relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition-all"
            style={{
              color: isActive ? 'var(--chill-accent)' : 'var(--chill-text-muted)',
              backgroundColor: isActive ? 'var(--chill-accent-soft)' : 'transparent',
            }}
          >
            <div className="relative">
              <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.3 : 1.9} />
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span
                  className="absolute -right-2.5 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[9px] font-bold tabular-nums"
                  style={{
                    backgroundColor: isActive ? 'var(--chill-accent)' : 'var(--chill-surface-hover)',
                    color: isActive ? 'var(--chill-accent-fg)' : 'var(--chill-text)',
                  }}
                >
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold leading-tight">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
