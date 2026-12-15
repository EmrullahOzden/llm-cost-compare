import { ArrowUpDown, RotateCcw, Search, X } from 'lucide-react';
import { POPULAR_PROVIDERS_ORDER } from '../utils/formatters';
import { useT } from '../i18n.jsx';

const QUICK_FILTERS = [
  { id: 'free', label: 'Sadece Ücretsizler' },
  { id: 'ctx100k', label: '100K+ Context' },
  { id: 'vision', label: 'Vision Destekli' },
  { id: 'reasoning', label: 'Reasoning' },
  { id: 'opensource', label: 'Open-Source' },
];

const SORT_OPTIONS = [
  { value: 'monthly_asc', label: 'Aylık Maliyet (Ucuz → Pahalı)' },
  { value: 'monthly_desc', label: 'Aylık Maliyet (Pahalı → Ucuz)' },
  { value: 'input_asc', label: '1M Input Fiyatı (Ucuz → Pahalı)' },
  { value: 'output_asc', label: '1M Output Fiyatı (Ucuz → Pahalı)' },
  { value: 'context_desc', label: 'Context Window (Büyük → Küçük)' },
  { value: 'name_asc', label: 'Model Adı (A → Z)' },
];

export default function FilterBar({
  searchQuery,
  setSearchQuery,
  selectedProvider,
  setSelectedProvider,
  providers,
  providerCounts,
  activeFilters,
  toggleFilter,
  sortBy,
  setSortBy,
  resetFilters,
  filteredCount,
  totalCount,
}) {
  const t = useT();
  const sortedProviders = [...providers].sort((a, b) => {
    const idxA = POPULAR_PROVIDERS_ORDER.indexOf(a);
    const idxB = POPULAR_PROVIDERS_ORDER.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedProvider !== 'ALL' || activeFilters.length > 0;

  return (
    <section className="space-y-3">
      <div className="grid gap-3 md:grid-cols-12">
        {/* Search Input */}
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('Model adı, sağlayıcı veya ID ara (örn. gpt-4o, claude, deepseek)...')}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 py-2.5 pl-10 pr-9 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Aramayı temizle"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Provider Select */}
        <div className="md:col-span-3">
          <select
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value)}
            aria-label="Sağlayıcıya göre filtrele"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5 text-sm text-zinc-200 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15 cursor-pointer"
          >
            <option value="ALL">{t('Tüm Sağlayıcılar')} ({totalCount})</option>
            {sortedProviders.map((prov) => (
              <option key={prov} value={prov}>
                {prov} ({providerCounts[prov] || 0})
              </option>
            ))}
          </select>
        </div>

        {/* Sort Select */}
        <div className="relative md:col-span-4">
          <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sıralama"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 py-2.5 pl-10 pr-3.5 text-sm text-zinc-200 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15 cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(opt.label)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Filter Pills + Result Count */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_FILTERS.map((filter) => {
            const active = activeFilters.includes(filter.id);
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => toggleFilter(filter.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 shadow-sm shadow-emerald-500/10'
                    : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {t(filter.label)}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              {t('Sıfırla')}
            </button>
          )}
        </div>

        <div className="text-xs text-zinc-400 font-mono">
          <span className="font-semibold text-zinc-200">{filteredCount}</span> / {totalCount} {t('model')}
        </div>
      </div>
    </section>
  );
}
