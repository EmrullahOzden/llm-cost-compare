import { useState } from 'react';
import { useT } from '../i18n.jsx';
import { ArrowUpRight, Check, Copy, Layers } from 'lucide-react';
import {
  TAG_STYLES,
  formatContext,
  formatCurrency,
  formatTokenPrice,
  getAffiliateUrl,
} from '../utils/formatters';

export default function ModelTable({
  models,
  selectedIds,
  onToggleSelect,
  affiliatesConfig,
  maxMonthlyCostInView,
  visibleCount,
  onShowMore,
  onShowAll,
  onSortHeaderClick,
  sortBy,
}) {
  const t = useT();
  const [copiedId, setCopiedId] = useState(null);

  const handleCopyId = (modelId) => {
    navigator.clipboard?.writeText(modelId);
    setCopiedId(modelId);
    setTimeout(() => setCopiedId((curr) => (curr === modelId ? null : curr)), 1500);
  };

  const visibleModels = models.slice(0, visibleCount);
  const remaining = models.length - visibleModels.length;

  if (models.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-12 text-center">
        <Layers className="mx-auto h-8 w-8 text-zinc-600" />
        <h3 className="mt-3 text-sm font-medium text-zinc-200">{t('Eşleşen model bulunamadı')}</h3>
        <p className="mt-1 text-xs text-zinc-500">
          {t('Arama terimini değiştirin veya aktif filtrelerden bazılarını kaldırın.')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/40">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-800/90 bg-zinc-950/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="w-11 py-3.5 pl-4 pr-2 text-center" title="Karşılaştırmak için en fazla 3 model seçin">
                  {t('Seç')}
                </th>
                <th className="py-3.5 px-3">{t('Model & Özellikler')}</th>
                <th className="py-3.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => onSortHeaderClick('input_asc')}
                    className={`inline-flex items-center gap-1 hover:text-zinc-100 cursor-pointer ${
                      sortBy === 'input_asc' ? 'text-emerald-400' : ''
                    }`}
                  >
                    1M Input
                  </button>
                </th>
                <th className="py-3.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => onSortHeaderClick('output_asc')}
                    className={`inline-flex items-center gap-1 hover:text-zinc-100 cursor-pointer ${
                      sortBy === 'output_asc' ? 'text-emerald-400' : ''
                    }`}
                  >
                    1M Output
                  </button>
                </th>
                <th className="py-3.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => onSortHeaderClick('context_desc')}
                    className={`inline-flex items-center gap-1 hover:text-zinc-100 cursor-pointer ${
                      sortBy === 'context_desc' ? 'text-emerald-400' : ''
                    }`}
                  >
                    Context
                  </button>
                </th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      onSortHeaderClick(sortBy === 'monthly_asc' ? 'monthly_desc' : 'monthly_asc')
                    }
                    className={`inline-flex items-center gap-1 hover:text-zinc-100 cursor-pointer ${
                      sortBy === 'monthly_asc' || sortBy === 'monthly_desc'
                        ? 'text-emerald-400'
                        : ''
                    }`}
                  >
                    {t('Aylık Maliyet')}
                  </button>
                </th>
                <th className="w-20 py-3.5 pl-2 pr-4 text-right">API</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-sm">
              {visibleModels.map((model) => {
                const isSelected = selectedIds.includes(model.id);
                const disableSelect = !isSelected && selectedIds.length >= 3;
                const isFree = model.monthlyCost === 0;
                const barWidth =
                  maxMonthlyCostInView > 0
                    ? Math.min(100, Math.max(2, (model.monthlyCost / maxMonthlyCostInView) * 100))
                    : 0;

                return (
                  <tr
                    key={model.id}
                    className={`transition hover:bg-zinc-800/35 ${
                      isSelected ? 'bg-emerald-500/[0.06]' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="py-3.5 pl-4 pr-2 text-center align-middle">
                      <button
                        type="button"
                        disabled={disableSelect}
                        onClick={() => onToggleSelect(model.id)}
                        aria-label={`${model.name} karşılaştırmaya ekle`}
                        title={
                          disableSelect
                            ? 'En fazla 3 model seçebilirsiniz'
                            : isSelected
                            ? 'Karşılaştırmadan çıkar'
                            : 'Karşılaştırmaya ekle'
                        }
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-md border transition ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-500 text-zinc-950 cursor-pointer'
                            : disableSelect
                            ? 'border-zinc-800 bg-zinc-900/40 opacity-35 cursor-not-allowed'
                            : 'border-zinc-700 bg-zinc-950 hover:border-emerald-500/60 cursor-pointer'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>
                    </td>

                    {/* Model Info */}
                    <td className="py-3.5 px-3 align-middle">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[11px] font-medium text-zinc-300">
                          {model.provider}
                        </span>
                        <span className="font-medium text-zinc-100">{model.name}</span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyId(model.id)}
                          title="Model ID kopyala"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 hover:text-zinc-300 transition cursor-pointer"
                        >
                          <span>{model.id}</span>
                          {copiedId === model.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-2.5 w-2.5 opacity-60" />
                          )}
                        </button>

                        {model.tags?.map((tag) => (
                          <span
                            key={tag}
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              TAG_STYLES[tag] || 'border-zinc-700 bg-zinc-800 text-zinc-300'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Input Price */}
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs text-zinc-300 whitespace-nowrap">
                      {formatTokenPrice(model.input_price_per_1m, t('Ücretsiz'))}
                    </td>

                    {/* Output Price */}
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs text-zinc-300 whitespace-nowrap">
                      {formatTokenPrice(model.output_price_per_1m, t('Ücretsiz'))}
                    </td>

                    {/* Context */}
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs text-zinc-300 whitespace-nowrap">
                      {formatContext(model.context_length)}
                    </td>

                    {/* Monthly Estimated Cost */}
                    <td className="py-3.5 px-4 text-right align-middle whitespace-nowrap">
                      <div
                        className={`font-mono text-sm font-semibold ${
                          isFree ? 'text-emerald-400' : 'text-zinc-100'
                        }`}
                      >
                        {isFree ? t('Ücretsiz') : formatCurrency(model.monthlyCost)}
                      </div>
                      {!isFree && (
                        <div className="mt-1 ml-auto h-1 w-24 overflow-hidden rounded-full bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-emerald-500/80 transition-all duration-150"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      )}
                    </td>

                    {/* Affiliate / Provider Link */}
                    <td className="py-3.5 pl-2 pr-4 text-right align-middle">
                      <a
                        href={getAffiliateUrl(model, affiliatesConfig)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
                      >
                        API
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="grid gap-3 md:hidden">
        {visibleModels.map((model) => {
          const isSelected = selectedIds.includes(model.id);
          const disableSelect = !isSelected && selectedIds.length >= 3;
          const isFree = model.monthlyCost === 0;

          return (
            <div
              key={model.id}
              className={`rounded-2xl border p-4 transition ${
                isSelected
                  ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                  : 'border-zinc-800/90 bg-zinc-900/50'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                      {model.provider}
                    </span>
                    <h3 className="truncate text-sm font-semibold text-zinc-100">{model.name}</h3>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">{model.id}</p>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`font-mono text-base font-bold ${
                      isFree ? 'text-emerald-400' : 'text-zinc-100'
                    }`}
                  >
                    {isFree ? t('Ücretsiz') : formatCurrency(model.monthlyCost)}
                  </div>
                  <div className="text-[10px] text-zinc-500">{t('tahmini / ay')}</div>
                </div>
              </div>

              {model.tags?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {model.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        TAG_STYLES[tag] || 'border-zinc-700 bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-zinc-950/60 p-2.5 text-center border border-zinc-800/60">
                <div>
                  <div className="text-[10px] text-zinc-500">1M Input</div>
                  <div className="font-mono text-xs text-zinc-200">
                    {formatTokenPrice(model.input_price_per_1m, t('Ücretsiz'))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">1M Output</div>
                  <div className="font-mono text-xs text-zinc-200">
                    {formatTokenPrice(model.output_price_per_1m, t('Ücretsiz'))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">Context</div>
                  <div className="font-mono text-xs text-zinc-200">
                    {formatContext(model.context_length)}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={disableSelect}
                  onClick={() => onToggleSelect(model.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : disableSelect
                      ? 'border-zinc-800 text-zinc-600 cursor-not-allowed'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {isSelected ? <Check className="h-3.5 w-3.5" /> : null}
                  {isSelected ? t('Seçildi') : t('Karşılaştır')}
                </button>

                <a
                  href={getAffiliateUrl(model, affiliatesConfig)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300"
                >
                  {t("API'ye Git")}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Controls */}
      {remaining > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onShowMore}
            className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800/80 cursor-pointer"
          >
            {t('Daha Fazla Göster')} (+{Math.min(50, remaining)})
          </button>
          <button
            type="button"
            onClick={onShowAll}
            className="rounded-xl px-4 py-2.5 text-xs font-medium text-zinc-400 transition hover:text-zinc-200 cursor-pointer"
          >
            {t('Tümünü Göster')} ({models.length})
          </button>
        </div>
      )}
    </div>
  );
}
