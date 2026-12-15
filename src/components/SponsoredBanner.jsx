import { ArrowUpRight } from 'lucide-react';
import { useLang } from '../i18n.jsx';

export default function SponsoredBanner({ sponsor, sponsorHref }) {
  const { lang, t } = useLang();
  if (!sponsor || !sponsor.enabled) return null;

  const pick = (key) => (lang === 'en' && sponsor[`${key}En`]) || sponsor[key];

  return (
    <aside
      aria-label="Sponsored"
      className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-zinc-800/60 bg-zinc-900/30 px-5 py-3"
    >
      <div className="min-w-0 text-sm">
        <span className="mr-2 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">
          {sponsor.badge || 'Sponsored'}
        </span>
        <span className="font-medium text-zinc-200">{sponsor.name}</span>
        <span className="hidden text-zinc-500 sm:inline"> — {pick('highlight') || pick('tagline')}</span>
      </div>
      <div className="flex items-center gap-4 text-xs">
        {sponsorHref && (
          <a href={sponsorHref} className="text-zinc-500 hover:text-zinc-300">
            {t('Sponsor Ol')}
          </a>
        )}
        <a
          href={sponsor.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="inline-flex items-center gap-1 font-medium text-emerald-400 hover:text-emerald-300"
        >
          {pick('ctaLabel') || 'Learn more'}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </aside>
  );
}
