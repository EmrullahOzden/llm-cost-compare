import { Calculator, MessageSquare, Sliders, Sparkles, TrendingDown } from 'lucide-react';
import { formatCurrency, formatTokensCompact } from '../utils/formatters';
import { useT } from '../i18n.jsx';

const TOKEN_STEPS = [
  100_000,
  250_000,
  500_000,
  1_000_000,
  2_500_000,
  5_000_000,
  10_000_000,
  20_000_000,
  35_000_000,
  50_000_000,
  75_000_000,
  100_000_000,
  150_000_000,
  250_000_000,
  500_000_000,
];

const MESSAGE_STEPS = [
  25, 50, 100, 250, 500, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000,
];

const WORKLOAD_PROFILES = [
  { id: 'chat', label: 'Sohbet / Destek', inPerMsg: 800, outPerMsg: 300 },
  { id: 'code', label: 'Kodlama / Agent', inPerMsg: 4_500, outPerMsg: 1_200 },
  { id: 'rag', label: 'Belge / RAG', inPerMsg: 12_000, outPerMsg: 800 },
];

const TOKEN_PRESETS = [
  { label: 'Bireysel', sub: '2.5M / 500K', input: 2_500_000, output: 500_000 },
  { label: 'Startup', sub: '10M / 2.5M', input: 10_000_000, output: 2_500_000 },
  { label: 'SaaS', sub: '50M / 10M', input: 50_000_000, output: 10_000_000 },
  { label: 'Kurumsal', sub: '250M / 50M', input: 250_000_000, output: 50_000_000 },
];

function closestStepIndex(steps, value) {
  let bestIdx = 0;
  let bestDiff = Math.abs(steps[0] - value);
  for (let i = 1; i < steps.length; i++) {
    const diff = Math.abs(steps[i] - value);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export default function CostCalculator({
  calcMode,
  setCalcMode,
  monthlyInputTokens,
  setMonthlyInputTokens,
  monthlyOutputTokens,
  setMonthlyOutputTokens,
  dailyMessages,
  setDailyMessages,
  workloadProfileId,
  setWorkloadProfileId,
  cheapestPaidModel,
  cheapestPaidCost,
  freeModelCount,
}) {
  const t = useT();
  const inputIdx = closestStepIndex(TOKEN_STEPS, monthlyInputTokens);
  const outputIdx = closestStepIndex(TOKEN_STEPS, monthlyOutputTokens);
  const msgIdx = closestStepIndex(MESSAGE_STEPS, dailyMessages);

  const activeProfile =
    WORKLOAD_PROFILES.find((p) => p.id === workloadProfileId) || WORKLOAD_PROFILES[0];

  const handleModeSwitch = (mode) => {
    setCalcMode(mode);
    if (mode === 'messages') {
      setMonthlyInputTokens(dailyMessages * activeProfile.inPerMsg * 30);
      setMonthlyOutputTokens(dailyMessages * activeProfile.outPerMsg * 30);
    }
  };

  const handleDailyMessagesChange = (newDaily) => {
    setDailyMessages(newDaily);
    setMonthlyInputTokens(newDaily * activeProfile.inPerMsg * 30);
    setMonthlyOutputTokens(newDaily * activeProfile.outPerMsg * 30);
  };

  const handleProfileChange = (profile) => {
    setWorkloadProfileId(profile.id);
    setMonthlyInputTokens(dailyMessages * profile.inPerMsg * 30);
    setMonthlyOutputTokens(dailyMessages * profile.outPerMsg * 30);
  };

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5 sm:p-6 shadow-xl shadow-black/20 backdrop-blur">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
            <Calculator className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              {t('Canlı Aylık Maliyet Hesaplayıcı')}
            </h2>
            <p className="text-xs text-zinc-400">
              {t('Kaydırıcıları hareket ettirin; tablodaki tüm modellerin tahmini aylık faturası anlık güncellensin.')}
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950/80 p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleModeSwitch('tokens')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              calcMode === 'tokens'
                ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            {t('Aylık Token')}
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('messages')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              calcMode === 'messages'
                ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {t('Günlük Mesaj')}
          </button>
        </div>
      </div>

      {calcMode === 'tokens' ? (
        <div className="mt-5 space-y-5">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-500 mr-1">{t('Hazır senaryolar:')}</span>
            {TOKEN_PRESETS.map((preset) => {
              const isActive =
                monthlyInputTokens === preset.input && monthlyOutputTokens === preset.output;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setMonthlyInputTokens(preset.input);
                    setMonthlyOutputTokens(preset.output);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition cursor-pointer ${
                    isActive
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <span className="font-medium">{t(preset.label)}</span>
                  <span className="ml-1.5 font-mono text-[11px] opacity-75">{preset.sub}</span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {/* Input Token Slider */}
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4">
              <div className="flex items-baseline justify-between mb-3">
                <label htmlFor="input-slider" className="text-xs font-medium text-zinc-300">
                  {t('Aylık Input (Girdi) Token')}
                </label>
                <span className="font-mono text-lg font-semibold text-emerald-400">
                  {formatTokensCompact(monthlyInputTokens)}
                  <span className="ml-1 text-xs font-normal text-zinc-500">{t('token/ay')}</span>
                </span>
              </div>
              <input
                id="input-slider"
                type="range"
                min={0}
                max={TOKEN_STEPS.length - 1}
                step={1}
                value={inputIdx}
                onChange={(e) => setMonthlyInputTokens(TOKEN_STEPS[Number(e.target.value)])}
                className="cost-slider w-full"
              />
              <div className="mt-2 flex justify-between font-mono text-[10px] text-zinc-500">
                <span>100K</span>
                <span>5M</span>
                <span>50M</span>
                <span>500M</span>
              </div>
            </div>

            {/* Output Token Slider */}
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4">
              <div className="flex items-baseline justify-between mb-3">
                <label htmlFor="output-slider" className="text-xs font-medium text-zinc-300">
                  {t('Aylık Output (Çıktı) Token')}
                </label>
                <span className="font-mono text-lg font-semibold text-sky-400">
                  {formatTokensCompact(monthlyOutputTokens)}
                  <span className="ml-1 text-xs font-normal text-zinc-500">{t('token/ay')}</span>
                </span>
              </div>
              <input
                id="output-slider"
                type="range"
                min={0}
                max={TOKEN_STEPS.length - 1}
                step={1}
                value={outputIdx}
                onChange={(e) => setMonthlyOutputTokens(TOKEN_STEPS[Number(e.target.value)])}
                className="cost-slider w-full"
              />
              <div className="mt-2 flex justify-between font-mono text-[10px] text-zinc-500">
                <span>100K</span>
                <span>5M</span>
                <span>50M</span>
                <span>500M</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {/* Daily Messages Slider */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4">
            <div className="flex items-baseline justify-between mb-3">
              <label htmlFor="messages-slider" className="text-xs font-medium text-zinc-300">
                {t('Günlük Mesaj / API İsteği')}
              </label>
              <span className="font-mono text-lg font-semibold text-emerald-400">
                {dailyMessages.toLocaleString('tr-TR')}
                <span className="ml-1 text-xs font-normal text-zinc-500">{t('istek/gün')}</span>
              </span>
            </div>
            <input
              id="messages-slider"
              type="range"
              min={0}
              max={MESSAGE_STEPS.length - 1}
              step={1}
              value={msgIdx}
              onChange={(e) => handleDailyMessagesChange(MESSAGE_STEPS[Number(e.target.value)])}
              className="cost-slider w-full"
            />
            <div className="mt-2 flex justify-between font-mono text-[10px] text-zinc-500">
              <span>25</span>
              <span>500</span>
              <span>5.000</span>
              <span>100.000</span>
            </div>
          </div>

          {/* Workload Profile */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4">
            <div className="text-xs font-medium text-zinc-300 mb-2.5">
              {t('Ortalama İstek Profili (30 gün)')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {WORKLOAD_PROFILES.map((profile) => {
                const active = profile.id === activeProfile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => handleProfileChange(profile)}
                    className={`rounded-lg border p-2 text-left transition cursor-pointer ${
                      active
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-xs font-medium truncate">{t(profile.label)}</div>
                    <div className="mt-0.5 font-mono text-[10px] opacity-75">
                      {formatTokensCompact(profile.inPerMsg)} / {formatTokensCompact(profile.outPerMsg)}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 text-[11px] text-zinc-400 font-mono">
              {t('Hesaplanan hacim:')} {formatTokensCompact(monthlyInputTokens)} Input +{' '}
              {formatTokensCompact(monthlyOutputTokens)} Output / {t('ay')}
            </div>
          </div>
        </div>
      )}

      {/* Live Summary Strip */}
      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-zinc-800/80 pt-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl bg-zinc-950/50 px-3.5 py-2.5 border border-zinc-800/60">
          <span className="text-xs text-zinc-400">{t('Toplam Aylık Hacim')}</span>
          <span className="font-mono text-sm font-semibold text-zinc-100">
            {formatTokensCompact(monthlyInputTokens + monthlyOutputTokens)} token
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-zinc-950/50 px-3.5 py-2.5 border border-zinc-800/60">
          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
            <TrendingDown className="h-3.5 w-3.5 text-emerald-400" />
            {t('En Ucuz Ücretli')}
          </span>
          <span className="font-mono text-sm font-semibold text-emerald-400 truncate max-w-[180px]" title={cheapestPaidModel?.name}>
            {cheapestPaidModel ? `${formatCurrency(cheapestPaidCost)}/{t('ay')}` : '—'}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-zinc-950/50 px-3.5 py-2.5 border border-zinc-800/60">
          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            {t('Ücretsiz Modeller')}
          </span>
          <span className="font-mono text-sm font-semibold text-zinc-100">
            {freeModelCount} {t('model')}
          </span>
        </div>
      </div>
    </section>
  );
}
