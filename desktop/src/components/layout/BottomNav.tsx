import { Radio, Compass, Search, Heart } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/utils';
import type { NavTab } from '@/types';

interface BottomNavProps {
  activeTab: NavTab;
  favoritesCount: number;
  onTabChange: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, favoritesCount, onTabChange }: BottomNavProps) {
  const { t } = useI18n();

  const tabs: { id: NavTab; label: string; icon: typeof Radio }[] = [
    { id: 'tuner', label: t('tuner'), icon: Radio },
    { id: 'discover', label: t('discover'), icon: Compass },
    { id: 'search', label: t('search'), icon: Search },
    { id: 'library', label: t('library'), icon: Heart },
  ];

  return (
    <nav
      role="tablist"
      aria-label="Main navigation"
      className="grid h-[54px] shrink-0 grid-cols-4 items-center border-t"
      style={{
        backgroundColor: 'transparent',
        borderColor: 'var(--chill-hairline)',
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
            aria-label={tab.label}
            title={tab.label}
            onClick={() => onTabChange(tab.id)}
            className="relative flex h-full items-center justify-center transition-opacity hover:opacity-75"
            style={{
              color: isActive ? 'var(--chill-text)' : 'var(--chill-text-subtle)',
            }}
          >
            <Icon
              className={cn(
                'h-[22px] w-[22px] transition-transform',
                isActive && 'scale-105',
                tab.id === 'library' && isActive && 'fill-current'
              )}
              strokeWidth={isActive ? 2.2 : 1.6}
            />
            {tab.id === 'library' && favoritesCount > 0 && !isActive && (
              <span
                className="absolute top-3 right-[calc(50%-13px)] h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--chill-heart)' }}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
