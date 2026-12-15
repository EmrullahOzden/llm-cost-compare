import { useEffect, useMemo, useState } from 'react';
import { Clock, Cpu, Database, Languages, RefreshCw } from 'lucide-react';
import { useLang } from './i18n.jsx';
import affiliatesConfig from '../config/affiliates.json';
import CostCalculator from './components/CostCalculator';
import SponsoredBanner from './components/SponsoredBanner';
import FilterBar from './components/FilterBar';
import ModelTable from './components/ModelTable';
import CompareBar from './components/CompareBar';
import CompareModal from './components/CompareModal';
import { calculateMonthlyCost, formatUpdatedAt } from './utils/formatters';

function getInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const compareParam = params.get('compare');
  const compareIds = compareParam
    ? compareParam
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const inParam = Number(params.get('in'));
  const outParam = Number(params.get('out'));

  return {
    compareIds,
    inputTokens: Number.isFinite(inParam) && inParam > 0 ? inParam : 10_000_000,
    outputTokens: Number.isFinite(outParam) && outParam > 0 ? outParam : 2_500_000,
    openCompareOnLoad: compareIds.length >= 2,
  };
}

export default function App() {
  const { lang, setLang, t } = useLang();
  const sponsorContact = affiliatesConfig.sponsorContact;
  const sponsorHref = sponsorContact?.email
    ? `mailto:${sponsorContact.email}?subject=${encodeURIComponent(sponsorContact.subject || 'Sponsorship')}`
    : null;
  const initial = useMemo(() => getInitialUrlState(), []);

  const [dataset, setDataset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Calculator state
  const [calcMode, setCalcMode] = useState('tokens');
  const [monthlyInputTokens, setMonthlyInputTokens] = useState(initial.inputTokens);
  const [monthlyOutputTokens, setMonthlyOutputTokens] = useState(initial.outputTokens);
  const [dailyMessages, setDailyMessages] = useState(500);
  const [workloadProfileId, setWorkloadProfileId] = useState('chat');

  // Filter & Sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvider, setSelectedProvider] = useState('ALL');
  const [activeFilters, setActiveFilters] = useState([]);
  const [sortBy, setSortBy] = useState('monthly_asc');
  const [visibleCount, setVisibleCount] = useState(50);

  // Compare state
  const [selectedIds, setSelectedIds] = useState(initial.compareIds);
  const [isCompareOpen, setIsCompareOpen] = useState(initial.openCompareOnLoad);

  useEffect(() => {
    let cancelled = false;
    async function loadModels() {
      try {
        setLoading(true);
        const res = await fetch('./data/models.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setDataset(data);
          // Validate URL compare IDs against actual models
          if (initial.compareIds.length > 0 && Array.isArray(data.models)) {
            const validSet = new Set(data.models.map((m) => m.id));
            const validSelected = initial.compareIds.filter((id) => validSet.has(id));
            setSelectedIds(validSelected);
            if (validSelected.length < 2) setIsCompareOpen(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Model verileri yüklenemedi.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadModels();
    return () => {
      cancelled = true;
    };
  }, [initial.compareIds]);

  // Sync URL query params for shareable Compare Mode
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedIds.length > 0) {
      url.searchParams.set('compare', selectedIds.join(','));
      url.searchParams.set('in', String(monthlyInputTokens));
      url.searchParams.set('out', String(monthlyOutputTokens));
    } else {
      url.searchParams.delete('compare');
      url.searchParams.delete('in');
      url.searchParams.delete('out');
    }
    window.history.replaceState({}, '', url.toString());
  }, [selectedIds, monthlyInputTokens, monthlyOutputTokens]);

  const rawModels = dataset?.models || [];

  const providerCounts = useMemo(() => {
    const counts = {};
    for (const m of rawModels) {
      counts[m.provider] = (counts[m.provider] || 0) + 1;
    }
    return counts;
  }, [rawModels]);

  const enrichedModels = useMemo(() => {
    return rawModels.map((model) => ({
      ...model,
      monthlyCost: calculateMonthlyCost(model, monthlyInputTokens, monthlyOutputTokens),
    }));
  }, [rawModels, monthlyInputTokens, monthlyOutputTokens]);

  const { cheapestPaidModel, cheapestPaidCost, freeModelCount } = useMemo(() => {
    let bestModel = null;
    let bestCost = Infinity;
    let freeCount = 0;

    for (const m of enrichedModels) {
      if (m.monthlyCost === 0 || m.tags?.includes('Free Tier')) {
        freeCount++;
      } else if (m.monthlyCost < bestCost) {
        bestCost = m.monthlyCost;
        bestModel = m;
      }
    }

    return {
      cheapestPaidModel: bestModel,
      cheapestPaidCost: bestModel ? bestCost : 0,
      freeModelCount: freeCount,
    };
  }, [enrichedModels]);

  const filteredAndSortedModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = enrichedModels.filter((m) => {
      if (selectedProvider !== 'ALL' && m.provider !== selectedProvider) return false;

      if (q) {
        const hay = `${m.name} ${m.provider} ${m.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (activeFilters.includes('free') && !m.tags?.includes('Free Tier')) return false;
      if (activeFilters.includes('ctx100k') && (m.context_length || 0) < 100_000) return false;
      if (activeFilters.includes('vision') && !m.tags?.includes('Vision')) return false;
      if (activeFilters.includes('reasoning') && !m.tags?.includes('Reasoning')) return false;
      if (activeFilters.includes('opensource') && !m.tags?.includes('Open-Source')) return false;

      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'monthly_asc':
          return a.monthlyCost - b.monthlyCost || a.name.localeCompare(b.name);
        case 'monthly_desc':
          return b.monthlyCost - a.monthlyCost || a.name.localeCompare(b.name);
        case 'input_asc':
          return a.input_price_per_1m - b.input_price_per_1m || a.monthlyCost - b.monthlyCost;
        case 'output_asc':
          return a.output_price_per_1m - b.output_price_per_1m || a.monthlyCost - b.monthlyCost;
        case 'context_desc':
          return (b.context_length || 0) - (a.context_length || 0) || a.monthlyCost - b.monthlyCost;
        case 'name_asc':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

    return sorted;
  }, [enrichedModels, searchQuery, selectedProvider, activeFilters, sortBy]);

  // Percentile-capped max cost so one ultra-expensive model doesn't flatten all bars
  const maxMonthlyCostInView = useMemo(() => {
    const paid = filteredAndSortedModels
      .slice(0, visibleCount)
      .map((m) => m.monthlyCost)
      .filter((c) => c > 0)
      .sort((a, b) => a - b);
    if (paid.length === 0) return 0;
    const p90Idx = Math.min(paid.length - 1, Math.floor(paid.length * 0.9));
    return paid[p90Idx] || paid[paid.length - 1];
  }, [filteredAndSortedModels, visibleCount]);

  const selectedModels = useMemo(() => {
    const map = new Map(enrichedModels.map((m) => [m.id, m]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean);
  }, [enrichedModels, selectedIds]);

  const toggleFilter = (filterId) => {
    setVisibleCount(50);
    setActiveFilters((prev) =>
      prev.includes(filterId) ? prev.filter((id) => id !== filterId) : [...prev, filterId]
    );
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedProvider('ALL');
    setActiveFilters([]);
    setVisibleCount(50);
  };

  const toggleSelectModel = (modelId) => {
    setSelectedIds((prev) => {
      if (prev.includes(modelId)) {
        return prev.filter((id) => id !== modelId);
      }
      if (prev.length >= 3) return prev;
      return [...prev, modelId];
    });
  };

  const handleRemoveSelected = (modelId) => {
    setSelectedIds((prev) => {
      const next = prev.filter((id) => id !== modelId);
      if (next.length < 2) setIsCompareOpen(false);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Subtle top ambient gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-emerald-500/[0.07] via-transparent to-transparent"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 pb-28">
        {/* Header */}
        <header className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {t('Her Gece Otomatik Güncellenir • Sıfır Sunucu Maliyeti')}
            </div>
            <h1 className="mt-3 flex items-center gap-2.5 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
              <Cpu className="h-7 w-7 text-emerald-400 shrink-0" />
              {t('LLM Maliyet & Model Karşılaştırıcı')}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
              {t('Güncel yapay zeka API fiyatlarını canlı hesaplayın, bağlam penceresi ve yeteneklere göre filtreleyin, en uygun modeli yan yana seçin.')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
            <button
              type="button"
              onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
              aria-label="Switch language / Dili değiştir"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800/90 bg-zinc-900/60 px-3 py-2 font-mono transition hover:border-emerald-500/40 hover:text-emerald-300 cursor-pointer"
            >
              <Languages className="h-3.5 w-3.5 text-emerald-400" />
              {lang === 'tr' ? 'EN' : 'TR'}
            </button>
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800/90 bg-zinc-900/60 px-3 py-2 font-mono">
              <Database className="h-3.5 w-3.5 text-emerald-400" />
              <span>{dataset?.total_models ?? '—'} {t('model')}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800/90 bg-zinc-900/60 px-3 py-2 font-mono">
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
              <span>{t('Güncelleme')}: {formatUpdatedAt(dataset?.updated_at, lang)}</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mt-6 space-y-6">
          <CostCalculator
            calcMode={calcMode}
            setCalcMode={setCalcMode}
            monthlyInputTokens={monthlyInputTokens}
            setMonthlyInputTokens={setMonthlyInputTokens}
            monthlyOutputTokens={monthlyOutputTokens}
            setMonthlyOutputTokens={setMonthlyOutputTokens}
            dailyMessages={dailyMessages}
            setDailyMessages={setDailyMessages}
            workloadProfileId={workloadProfileId}
            setWorkloadProfileId={setWorkloadProfileId}
            cheapestPaidModel={cheapestPaidModel}
            cheapestPaidCost={cheapestPaidCost}
            freeModelCount={freeModelCount}
          />

          <SponsoredBanner sponsor={affiliatesConfig.featuredSponsor} sponsorHref={sponsorHref} />

          <FilterBar
            searchQuery={searchQuery}
            setSearchQuery={(v) => {
              setSearchQuery(v);
              setVisibleCount(50);
            }}
            selectedProvider={selectedProvider}
            setSelectedProvider={(v) => {
              setSelectedProvider(v);
              setVisibleCount(50);
            }}
            providers={dataset?.providers || []}
            providerCounts={providerCounts}
            activeFilters={activeFilters}
            toggleFilter={toggleFilter}
            sortBy={sortBy}
            setSortBy={setSortBy}
            resetFilters={resetFilters}
            filteredCount={filteredAndSortedModels.length}
            totalCount={rawModels.length}
          />

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800/80 bg-zinc-900/40 py-20 text-zinc-400">
              <RefreshCw className="h-6 w-6 animate-spin text-emerald-400" />
              <p className="mt-3 text-sm">{t('Güncel LLM verileri yükleniyor...')}</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-950/20 p-6 text-center text-sm text-red-300">
              {t('Veri dosyası okunamadı')}: {error}. {t('Önce')}{' '}
              <code className="font-mono text-xs bg-zinc-900 px-1.5 py-0.5 rounded">
                python scripts/update_models.py
              </code>{' '}
              {t('komutunu çalıştırın.')}
            </div>
          ) : (
            <ModelTable
              models={filteredAndSortedModels}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelectModel}
              affiliatesConfig={affiliatesConfig}
              maxMonthlyCostInView={maxMonthlyCostInView}
              visibleCount={visibleCount}
              onShowMore={() => setVisibleCount((c) => c + 50)}
              onShowAll={() => setVisibleCount(filteredAndSortedModels.length)}
              onSortHeaderClick={setSortBy}
              sortBy={sortBy}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="mt-12 border-t border-zinc-800/70 pt-6 text-xs text-zinc-500 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {t('Veri kaynağı:')}{' '}
            <a
              href="https://openrouter.ai/api/v1/models"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 underline decoration-zinc-700 hover:text-zinc-200"
            >
              OpenRouter Public API
            </a>{' '}
            {t('• Fiyatlar 1M token başına USD cinsindendir.')}
          </p>
          <p className="font-mono text-[11px]">
            {t('GitHub Actions ile otonom günlük güncelleme')}
            {sponsorHref && (
              <>
                {' · '}
                <a href={sponsorHref} className="text-zinc-400 hover:text-emerald-300">
                  {t('Sponsor Ol')}
                </a>
              </>
            )}
          </p>
        </footer>
      </div>

      {/* Floating Compare Bar */}
      <CompareBar
        selectedModels={selectedModels}
        onRemove={handleRemoveSelected}
        onClear={() => {
          setSelectedIds([]);
          setIsCompareOpen(false);
        }}
        onOpenCompare={() => setIsCompareOpen(true)}
      />

      {/* Side-by-Side Compare Modal */}
      <CompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        models={selectedModels}
        monthlyInputTokens={monthlyInputTokens}
        monthlyOutputTokens={monthlyOutputTokens}
        affiliatesConfig={affiliatesConfig}
        onRemoveModel={handleRemoveSelected}
      />
    </div>
  );
}
