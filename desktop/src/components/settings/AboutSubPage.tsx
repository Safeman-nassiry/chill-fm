import { useState } from 'react';
import { ExternalLink, Check } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { APP_NAME, APP_VERSION, PROJECT_LINKS } from '@/constants';

export function AboutSubPage() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(PROJECT_LINKS.REPO);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const links = [
    { label: t('starOnGithub'), href: PROJECT_LINKS.REPO },
    { label: t('reportBug'), href: PROJECT_LINKS.BUG_REPORT },
    { label: t('requestFeature'), href: PROJECT_LINKS.FEATURE_REQUEST },
    { label: t('viewChangelog'), href: PROJECT_LINKS.RELEASES },
    { label: t('readPrivacyPolicy'), href: PROJECT_LINKS.PRIVACY },
    { label: t('viewLicense'), href: PROJECT_LINKS.LICENSE },
  ];

  return (
    <div className="space-y-6 pt-2">
      <div>
        <button
          type="button"
          onClick={handleShare}
          className="flex w-full items-center justify-between border-b py-3.5 text-left text-[14px] font-medium transition-opacity hover:opacity-60"
          style={{ borderColor: 'var(--chill-hairline)', color: 'var(--chill-text)' }}
        >
          <span>{copied ? t('copied') : t('shareProject')}</span>
          {copied && <Check className="h-4 w-4" strokeWidth={2} />}
        </button>

        {links.map((item) => (
          <a
            key={item.href}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between border-b py-3.5 text-[14px] font-medium transition-opacity hover:opacity-60"
            style={{ borderColor: 'var(--chill-hairline)', color: 'var(--chill-text)' }}
          >
            <span>{item.label}</span>
            <ExternalLink
              className="h-3.5 w-3.5"
              strokeWidth={1.65}
              style={{ color: 'var(--chill-text-subtle)' }}
            />
          </a>
        ))}
      </div>

      <div className="space-y-2 pt-1">
        <p className="text-[12px] leading-relaxed" style={{ color: 'var(--chill-text-muted)' }}>
          {t('privacyText1')} {t('privacyText2')}
        </p>
        <p className="text-[11px]" style={{ color: 'var(--chill-text-subtle)' }}>
          {APP_NAME} · v{APP_VERSION} · Rust + Tauri
        </p>
      </div>
    </div>
  );
}
