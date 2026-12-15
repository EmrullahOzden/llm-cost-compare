import { Search, X } from 'lucide-react';
import { POPULAR_PROVIDERS_ORDER } from '../utils/formatters';
import { useT } from '../i18n.jsx';

const QUICK_FILTERS = [
  { id: 'free', label: 'Sadece Ücretsizler' },
  { id: 'ctx100k', label: '100K+ Context' },
  { id: 'vision', label: 'Vision Destekli' },
];

const SORT_OPTIONS = [
  { value: 'monthly_asc', label: 'Aylık Maliyet (Ucuz → Pahalı)' },
  { value: 'monthly_desc', label: 'Aylık Maliyet (Pahalı → Ucuz)' },
  { value: 'context_desc', label: 'Context Window (Büyük → Küçük)' },
  { value: 'name_asc', label: 'Model Adı (A → Z)' },
];

const selectClass =
  'cursor-pointer rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-2 text-sm text-zinc-300 outline-none transition hover:border-zinc-700 focus:border-emerald-500/50';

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
    const ia = POPULAR_PROVIDERS_ORDER.indexOf(a);
    const ib = POPULAR_PROVIDERS_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  const hasActive = searchQuery.trim() !== '' || selectedProvider !== 'ALL' || activeFilters.length > 0;

  return (
    <section className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('Model ara... (gpt, claude, gemini, deepseek)')}
          className="w-full rounded-2xl border border-zinc-800/80 bg-zinc-900/50 py-3 pl-11 pr-10 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-emerald-500/50"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer text-zinc-500 hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {QUICK_FILTERS.map((f) => {
          const active = activeFilters.includes(f.id);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => toggleFilter(f.id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'bg-zinc-800/60 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t(f.label)}
            </button>
          );
        })}

        <select
          value={selectedProvider}
          onChange={(e) => setSelectedProvider(e.target.value)}
          aria-label="Provider"
          className={`${selectClass} ml-auto`}
        >
          <option value="ALL">{t('Tüm Sağlayıcılar')}</option>
          {sortedProviders.map((p) => (
            <option key={p} value={p}>
              {p} ({providerCounts[p] || 0})
            </option>
          ))}
        </select>

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort" className={selectClass}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {t(o.label)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span className="font-mono">
          {filteredCount} / {totalCount} {t('model')}
        </span>
        {hasActive && (
          <button type="button" onClick={resetFilters} className="cursor-pointer hover:text-zinc-200">
            {t('Sıfırla')}
          </button>
        )}
      </div>
    </section>
  );
}
