import { useState } from 'react';
import {
  Bug,
  Lightbulb,
  Sparkles,
  ExternalLink,
  ChevronDown,
  Star,
  Share2,
  GitPullRequest,
  HeartHandshake,
  ShieldCheck,
  FileText,
  Check,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { APP_NAME, APP_VERSION, PROJECT_LINKS } from '@/constants';

export function SupportSubPage() {
  const { t } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    { q: t('faq1Q'), a: t('faq1A') },
    { q: t('faq2Q'), a: t('faq2A') },
    { q: t('faq3Q'), a: t('faq3A') },
  ];

  const links = [
    { label: t('reportBug'), href: PROJECT_LINKS.BUG_REPORT, icon: Bug, color: 'var(--chill-danger)' },
    { label: t('requestFeature'), href: PROJECT_LINKS.FEATURE_REQUEST, icon: Lightbulb, color: 'var(--chill-accent)' },
    { label: t('viewChangelog'), href: PROJECT_LINKS.RELEASES, icon: Sparkles, color: 'var(--chill-live)' },
  ];

  return (
    <div className="space-y-4">
      <section className="space-y-2">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="glass-panel flex items-center justify-between rounded-2xl p-3.5 transition-colors hover:bg-[var(--chill-surface-hover)]"
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'var(--chill-surface-soft)', color: item.color }}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                  {item.label}
                </span>
              </div>
              <ExternalLink className="h-3.5 w-3.5" style={{ color: 'var(--chill-text-subtle)' }} />
            </a>
          );
        })}
      </section>

      <section className="space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider px-0.5" style={{ color: 'var(--chill-text-muted)' }}>
          {t('faqTitle')}
        </h3>
        <div className="space-y-2">
          {faqs.map((f, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={idx} className="glass-panel rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  className="flex w-full items-center justify-between gap-2 p-3 text-left"
                >
                  <span className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                    {f.q}
                  </span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 transition-transform"
                    style={{
                      color: 'var(--chill-text-muted)',
                      transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  />
                </button>
                {expanded && (
                  <div
                    className="px-3 pb-3 text-[11px] leading-relaxed"
                    style={{ color: 'var(--chill-text-muted)' }}
                  >
                    {f.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function DonateSubPage() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(PROJECT_LINKS.REPO);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-4">
      <section
        className="glass-panel rounded-2xl p-4 space-y-2"
        style={{
          background: 'linear-gradient(145deg, var(--chill-accent-soft), var(--chill-surface))',
        }}
      >
        <div className="flex items-center gap-2">
          <HeartHandshake className="h-5 w-5" style={{ color: 'var(--chill-accent)' }} />
          <h3 className="text-sm font-bold" style={{ color: 'var(--chill-text)' }}>
            {t('indieHeadline')}
          </h3>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--chill-text-muted)' }}>
          {t('indieBody')}
        </p>
      </section>

      <section className="space-y-2">
        <a
          href={PROJECT_LINKS.REPO}
          target="_blank"
          rel="noreferrer"
          className="glass-panel flex items-center justify-between rounded-2xl p-3 transition-colors hover:bg-[var(--chill-surface-hover)]"
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--chill-accent-soft)', color: 'var(--chill-accent)' }}
            >
              <Star className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
                {t('starOnGithub')}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                {t('starOnGithubDesc')}
              </div>
            </div>
          </div>
          <ExternalLink className="h-3.5 w-3.5" style={{ color: 'var(--chill-text-subtle)' }} />
        </a>

        <button
          type="button"
          onClick={handleShare}
          className="glass-panel flex w-full items-center justify-between rounded-2xl p-3 text-left transition-colors hover:bg-[var(--chill-surface-hover)]"
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--chill-live-soft)', color: 'var(--chill-live)' }}
            >
              {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            </div>
            <div>
              <div className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
                {copied ? t('copied') : t('shareProject')}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                {t('shareProjectDesc')}
              </div>
            </div>
          </div>
        </button>

        <a
          href={PROJECT_LINKS.CONTRIBUTING}
          target="_blank"
          rel="noreferrer"
          className="glass-panel flex items-center justify-between rounded-2xl p-3 transition-colors hover:bg-[var(--chill-surface-hover)]"
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--chill-surface-soft)', color: 'var(--chill-text)' }}
            >
              <GitPullRequest className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
                {t('contributeGithub')}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                {t('contributeGithubDesc')}
              </div>
            </div>
          </div>
          <ExternalLink className="h-3.5 w-3.5" style={{ color: 'var(--chill-text-subtle)' }} />
        </a>
      </section>

      {/* Honest Financial Support Block — never renders fake URLs */}
      <section className="glass-panel rounded-2xl p-3.5 space-y-2">
        <div className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
          {t('financialSupportTitle')}
        </div>
        {PROJECT_LINKS.SPONSOR_URL ? (
          <>
            <p className="text-[11px]" style={{ color: 'var(--chill-text-muted)' }}>
              {t('financialSupportConfigured')}
            </p>
            <a
              href={PROJECT_LINKS.SPONSOR_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
            >
              {t('openSponsorLink')}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </>
        ) : (
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--chill-text-muted)' }}>
            {t('financialSupportPending')}
          </p>
        )}
      </section>
    </div>
  );
}

export function AboutSubPage() {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <section className="glass-panel rounded-2xl p-4 flex items-center gap-3.5">
        <img
          src="icons/icon-128.png"
          alt="Chill FM"
          className="h-14 w-14 rounded-2xl shrink-0"
        />
        <div>
          <h3 className="text-base font-extrabold tracking-tight" style={{ color: 'var(--chill-text)' }}>
            {APP_NAME}
          </h3>
          <p className="text-xs font-medium" style={{ color: 'var(--chill-accent)' }}>
            {t('version')} {APP_VERSION} · Manifest V3
          </p>
          <p className="mt-0.5 text-[11px]" style={{ color: 'var(--chill-text-muted)' }}>
            Global Radio Studio
          </p>
        </div>
      </section>

      <section className="glass-panel rounded-2xl p-4 space-y-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" style={{ color: 'var(--chill-live)' }} />
          <span className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
            {t('privacyHeadline')}
          </span>
        </div>
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--chill-text-muted)' }}>
          {t('privacyText1')} {t('privacyText2')}
        </p>
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--chill-text-subtle)' }}>
          {t('privacyText3')}
        </p>
      </section>

      <section className="space-y-2">
        <a
          href={PROJECT_LINKS.PRIVACY}
          target="_blank"
          rel="noreferrer"
          className="glass-panel flex items-center justify-between rounded-2xl p-3 text-xs font-semibold hover:bg-[var(--chill-surface-hover)]"
          style={{ color: 'var(--chill-text)' }}
        >
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" style={{ color: 'var(--chill-live)' }} />
            {t('readPrivacyPolicy')}
          </span>
          <ExternalLink className="h-3.5 w-3.5" style={{ color: 'var(--chill-text-subtle)' }} />
        </a>

        <a
          href={PROJECT_LINKS.LICENSE}
          target="_blank"
          rel="noreferrer"
          className="glass-panel flex items-center justify-between rounded-2xl p-3 text-xs font-semibold hover:bg-[var(--chill-surface-hover)]"
          style={{ color: 'var(--chill-text)' }}
        >
          <span className="inline-flex items-center gap-2">
            <FileText className="h-4 w-4" style={{ color: 'var(--chill-accent)' }} />
            {t('viewLicense')}
          </span>
          <ExternalLink className="h-3.5 w-3.5" style={{ color: 'var(--chill-text-subtle)' }} />
        </a>
      </section>
    </div>
  );
}
