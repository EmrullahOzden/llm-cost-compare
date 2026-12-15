import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  GitCompareArrows,
  Maximize2,
  Minus,
  Share2,
  X,
} from 'lucide-react';
import { useT } from '../i18n.jsx';
import {
  TAG_STYLES,
  calculateMonthlyCost,
  formatContext,
  formatCurrency,
  formatTokenPrice,
  formatTokensCompact,
  getAffiliateUrl,
} from '../utils/formatters';

const ALL_CAPABILITIES = ['Vision', 'Reasoning', 'Free Tier', 'Open-Source'];

export default function CompareModal({
  isOpen,
  onClose,
  models,
  monthlyInputTokens,
  monthlyOutputTokens,
  affiliatesConfig,
  onRemoveModel,
}) {
  const t = useT();
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || models.length < 2) return null;

  const enriched = models.map((m) => ({
    ...m,
    monthlyCost: calculateMonthlyCost(m, monthlyInputTokens, monthlyOutputTokens),
  }));

  const minCost = Math.min(...enriched.map((m) => m.monthlyCost));
  const maxCost = Math.max(...enriched.map((m) => m.monthlyCost));
  const maxContext = Math.max(...enriched.map((m) => m.context_length || 0));

  const handleShare = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('compare', models.map((m) => m.id).join(','));
    url.searchParams.set('in', String(monthlyInputTokens));
    url.searchParams.set('out', String(monthlyOutputTokens));
    navigator.clipboard?.writeText(url.toString());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Yan Yana Model Karşılaştırması"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-zinc-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <GitCompareArrows className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-100">
                {t('Yan Yana Model Karşılaştırması')}
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                {t('Hesaplanan hacim:')} {formatTokensCompact(monthlyInputTokens)} Input +{' '}
                {formatTokensCompact(monthlyOutputTokens)} Output / {t('ay')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 cursor-pointer"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedLink ? t('Link Kopyalandı!') : t('Paylaşım Linkini Kopyala')}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="rounded-xl border border-zinc-800 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Comparison Cards */}
        <div
          className={`mt-5 grid gap-4 ${
            enriched.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          }`}
        >
          {enriched.map((model) => {
            const isCheapest = model.monthlyCost === minCost;
            const isLargestCtx = model.context_length === maxContext && maxContext > 0;
            const savingsPct =
              maxCost > 0 && model.monthlyCost < maxCost
                ? Math.round(((maxCost - model.monthlyCost) / maxCost) * 100)
                : 0;
            const costRatio =
              maxCost > 0 ? Math.max(4, Math.round((model.monthlyCost / maxCost) * 100)) : 0;

            return (
              <div
                key={model.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  isCheapest
                    ? 'border-emerald-500/45 bg-emerald-500/[0.04]'
                    : 'border-zinc-800 bg-zinc-900/50'
                }`}
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                        {model.provider}
                      </span>
                      {isCheapest && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <Award className="h-3 w-3" />
                          {t('En Ekonomik')}
                        </span>
                      )}
                      {isLargestCtx && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                          <Maximize2 className="h-3 w-3" />
                          {t('En Geniş Bağlam')}
                        </span>
                      )}
                    </div>

                    {enriched.length > 2 && (
                      <button
                        type="button"
                        onClick={() => onRemoveModel(model.id)}
                        title="Karşılaştırmadan çıkar"
                        className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-zinc-100">{model.name}</h3>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500 break-all">{model.id}</p>

                  {/* Monthly Cost Box */}
                  <div className="mt-4 rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-zinc-400">{t('Aylık Tahmini Maliyet')}</span>
                      {savingsPct > 0 && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                          {t('%{n} daha ucuz').replace('{n}', savingsPct)}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold text-zinc-100">
                      {model.monthlyCost === 0 ? (
                        <span className="text-emerald-400">{t('Ücretsiz')}</span>
                      ) : (
                        formatCurrency(model.monthlyCost)
                      )}
                      {model.monthlyCost > 0 && (
                        <span className="ml-1 text-xs font-normal text-zinc-500">/ {t('ay')}</span>
                      )}
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className={`h-full rounded-full ${
                          isCheapest ? 'bg-emerald-400' : 'bg-zinc-500'
                        }`}
                        style={{ width: `${model.monthlyCost === 0 ? 4 : costRatio}%` }}
                      />
                    </div>
                  </div>

                  {/* Specs Grid */}
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between border-b border-zinc-800/60 pb-2">
                      <span className="text-zinc-400">1M Input Token</span>
                      <span className="font-mono font-medium text-zinc-200">
                        {formatTokenPrice(model.input_price_per_1m, t('Ücretsiz'))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-zinc-800/60 pb-2">
                      <span className="text-zinc-400">1M Output Token</span>
                      <span className="font-mono font-medium text-zinc-200">
                        {formatTokenPrice(model.output_price_per_1m, t('Ücretsiz'))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-zinc-800/60 pb-2">
                      <span className="text-zinc-400">Context Window</span>
                      <span className="font-mono font-medium text-zinc-200">
                        {formatContext(model.context_length)} token
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-zinc-800/60 pb-2">
                      <span className="text-zinc-400">{t('Maks. Çıktı')}</span>
                      <span className="font-mono font-medium text-zinc-200">
                        {model.max_completion_tokens
                          ? `${formatContext(model.max_completion_tokens)} token`
                          : '—'}
                      </span>
                    </div>
                  </div>

                  {/* Capabilities Matrix */}
                  <div className="mt-4">
                    <div className="text-[11px] font-medium text-zinc-400 mb-2">{t('Özellikler')}</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ALL_CAPABILITIES.map((cap) => {
                        const supported = model.tags?.includes(cap);
                        return (
                          <div
                            key={cap}
                            className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] ${
                              supported
                                ? TAG_STYLES[cap]
                                : 'border-zinc-800/70 bg-zinc-950/40 text-zinc-600'
                            }`}
                          >
                            {supported ? (
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                            ) : (
                              <Minus className="h-3 w-3 shrink-0" />
                            )}
                            <span>{cap}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {model.description && (
                    <p className="mt-4 text-[11px] leading-relaxed text-zinc-400">
                      {model.description}
                    </p>
                  )}
                </div>

                {/* Footer CTA */}
                <div className="mt-5 pt-4 border-t border-zinc-800/80">
                  <a
                    href={getAffiliateUrl(model, affiliatesConfig)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 text-xs font-semibold text-zinc-100 transition hover:border-emerald-500/50 hover:bg-emerald-500/15 hover:text-emerald-300"
                  >
                    {model.provider} {t("API'sine Git")}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
