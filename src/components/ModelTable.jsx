import { ArrowUpRight, Check, Layers } from 'lucide-react';
import {
  formatContext,
  formatCurrency,
  formatTokenPrice,
  getAffiliateUrl,
} from '../utils/formatters';
import { useT } from '../i18n.jsx';

const TAG_DOT = {
  Vision: 'text-sky-300',
  Reasoning: 'text-violet-300',
  'Free Tier': 'text-emerald-300',
  'Open-Source': 'text-amber-300',
};

function Tags({ tags }) {
  if (!tags?.length) return null;
  return (
    <span className="ml-1 inline-flex flex-wrap gap-x-2 text-[11px]">
      {tags.map((tag) => (
        <span key={tag} className={TAG_DOT[tag] || 'text-zinc-400'}>
          {tag}
        </span>
      ))}
    </span>
  );
}

function SelectBox({ model, selectedIds, onToggleSelect }) {
  const isSelected = selectedIds.includes(model.id);
  const disabled = !isSelected && selectedIds.length >= 3;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onToggleSelect(model.id)}
      aria-label={`Compare ${model.name}`}
      className={`inline-flex h-5 w-5 items-center justify-center rounded-md border transition ${
        isSelected
          ? 'cursor-pointer border-emerald-500 bg-emerald-500 text-zinc-950'
          : disabled
          ? 'cursor-not-allowed border-zinc-800 opacity-30'
          : 'cursor-pointer border-zinc-700 hover:border-emerald-500/60'
      }`}
    >
      {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
    </button>
  );
}

export default function ModelTable({
  models,
  selectedIds,
  onToggleSelect,
  affiliatesConfig,
  visibleCount,
  onShowMore,
  onShowAll,
  onSortHeaderClick,
  sortBy,
}) {
  const t = useT();
  const visible = models.slice(0, visibleCount);
  const remaining = models.length - visible.length;
  const free = t('Ücretsiz');

  if (models.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/30 p-12 text-center">
        <Layers className="mx-auto h-8 w-8 text-zinc-600" />
        <h3 className="mt-3 text-sm font-medium text-zinc-200">{t('Eşleşen model bulunamadı')}</h3>
        <p className="mt-1 text-xs text-zinc-500">
          {t('Arama terimini değiştirin veya aktif filtrelerden bazılarını kaldırın.')}
        </p>
      </div>
    );
  }

  const cost = (m) => (m.monthlyCost === 0 ? free : formatCurrency(m.monthlyCost));

  return (
    <div className="space-y-4">
      {/* Desktop */}
      <div className="hidden overflow-hidden rounded-2xl border border-zinc-800/60 bg-zinc-900/30 md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60 text-xs text-zinc-500">
              <th className="w-12 py-3 pl-5 font-normal" />
              <th className="py-3 font-normal">Model</th>
              <th className="py-3 pr-4 text-right font-normal">Input / 1M</th>
              <th className="py-3 pr-4 text-right font-normal">Output / 1M</th>
              <th className="py-3 pr-4 text-right font-normal">
                <button
                  type="button"
                  className={`cursor-pointer hover:text-zinc-200 ${sortBy === 'context_desc' ? 'text-emerald-400' : ''}`}
                  onClick={() => onSortHeaderClick('context_desc')}
                >
                  Context
                </button>
              </th>
              <th className="py-3 pr-6 text-right font-normal">
                <button
                  type="button"
                  className={`cursor-pointer hover:text-zinc-200 ${sortBy.startsWith('monthly') ? 'text-emerald-400' : ''}`}
                  onClick={() => onSortHeaderClick(sortBy === 'monthly_asc' ? 'monthly_desc' : 'monthly_asc')}
                >
                  {t('Aylık Maliyet')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/40">
            {visible.map((m) => (
              <tr
                key={m.id}
                className={`transition hover:bg-zinc-800/25 ${selectedIds.includes(m.id) ? 'bg-emerald-500/[0.05]' : ''}`}
              >
                <td className="py-3.5 pl-5">
                  <SelectBox model={m} selectedIds={selectedIds} onToggleSelect={onToggleSelect} />
                </td>
                <td className="py-3.5 pr-4">
                  <a
                    href={getAffiliateUrl(m, affiliatesConfig)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 font-medium text-zinc-100 hover:text-emerald-300"
                  >
                    {m.name}
                    <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                  </a>
                  <div className="mt-0.5 text-xs text-zinc-500">
                    {m.provider}
                    <Tags tags={m.tags} />
                  </div>
                </td>
                <td className="py-3.5 pr-4 text-right font-mono text-xs text-zinc-400">
                  {formatTokenPrice(m.input_price_per_1m, free)}
                </td>
                <td className="py-3.5 pr-4 text-right font-mono text-xs text-zinc-400">
                  {formatTokenPrice(m.output_price_per_1m, free)}
                </td>
                <td className="py-3.5 pr-4 text-right font-mono text-xs text-zinc-400">
                  {formatContext(m.context_length)}
                </td>
                <td
                  className={`py-3.5 pr-6 text-right font-mono text-base font-semibold ${
                    m.monthlyCost === 0 ? 'text-emerald-400' : 'text-zinc-100'
                  }`}
                >
                  {cost(m)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <div className="space-y-2.5 md:hidden">
        {visible.map((m) => (
          <div
            key={m.id}
            className={`rounded-2xl border p-4 ${
              selectedIds.includes(m.id)
                ? 'border-emerald-500/40 bg-emerald-500/[0.05]'
                : 'border-zinc-800/60 bg-zinc-900/30'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <a
                  href={getAffiliateUrl(m, affiliatesConfig)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate font-medium text-zinc-100"
                >
                  {m.name}
                </a>
                <div className="mt-0.5 text-xs text-zinc-500">
                  {m.provider} · {formatContext(m.context_length)}
                </div>
              </div>
              <div
                className={`shrink-0 font-mono text-base font-semibold ${
                  m.monthlyCost === 0 ? 'text-emerald-400' : 'text-zinc-100'
                }`}
              >
                {cost(m)}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-500">
                {formatTokenPrice(m.input_price_per_1m, free)} / {formatTokenPrice(m.output_price_per_1m, free)}
              </span>
              <SelectBox model={m} selectedIds={selectedIds} onToggleSelect={onToggleSelect} />
            </div>
          </div>
        ))}
      </div>

      {remaining > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onShowMore}
            className="cursor-pointer rounded-full bg-zinc-800/70 px-5 py-2 text-sm text-zinc-200 transition hover:bg-zinc-700/70"
          >
            {t('Daha Fazla Göster')}
          </button>
          <button
            type="button"
            onClick={onShowAll}
            className="cursor-pointer text-sm text-zinc-500 hover:text-zinc-300"
          >
            {t('Tümünü Göster')} ({models.length})
          </button>
        </div>
      )}
    </div>
  );
}
