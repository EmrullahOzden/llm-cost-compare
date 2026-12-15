import { ArrowUpRight, Megaphone, Zap } from 'lucide-react';
import { useLang } from '../i18n.jsx';

export default function SponsoredBanner({ sponsor, sponsorHref }) {
  const { lang, t } = useLang();
  if (!sponsor || !sponsor.enabled) return null;

  const pick = (key) => (lang === 'en' && sponsor[`${key}En`]) || sponsor[key];

  return (
    <section
      aria-label="Sponsored API"
      className="group relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-zinc-900/90 via-zinc-900/80 to-emerald-950/30 px-5 py-4 transition hover:border-emerald-500/35"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Zap className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-300">
                {sponsor.badge || 'Featured / Sponsored API'}
              </span>
              <h3 className="text-sm font-semibold text-zinc-100">{sponsor.name}</h3>
            </div>
            <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{pick('tagline')}</p>
            {sponsor.highlight && (
              <p className="mt-1 text-[11px] font-medium text-emerald-400/90">{pick('highlight')}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <a
            href={sponsor.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            {pick('ctaLabel') || 'Learn more'}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          {sponsorHref && (
            <a
              href={sponsorHref}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-500 transition hover:text-emerald-300"
            >
              <Megaphone className="h-3 w-3" />
              {t('Sponsor Ol')}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
