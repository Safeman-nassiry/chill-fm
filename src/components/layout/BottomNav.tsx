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
    <div className="relative z-20 shrink-0 px-4 pb-2.5 pt-1">
      <nav
        role="tablist"
        aria-label="Main navigation"
        className="glass-dock grid grid-cols-4 rounded-full p-1"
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
              className="relative flex items-center justify-center gap-1.5 rounded-full py-2 px-2 transition-all"
              style={{
                color: isActive ? 'var(--chill-accent-fg)' : 'var(--chill-text-muted)',
                backgroundColor: isActive ? 'var(--chill-accent)' : 'transparent',
              }}
            >
              <div className="relative shrink-0">
                <Icon className="h-4 w-4" strokeWidth={isActive ? 2.4 : 1.9} />
                {typeof tab.badge === 'number' && tab.badge > 0 && !isActive && (
                  <span
                    className="absolute -right-2 -top-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[8px] font-bold tabular-nums"
                    style={{
                      backgroundColor: 'var(--chill-accent)',
                      color: 'var(--chill-accent-fg)',
                    }}
                  >
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-bold leading-none truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
