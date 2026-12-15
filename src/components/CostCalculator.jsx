import { Sparkles } from 'lucide-react';
import { formatCurrency, formatTokensCompact } from '../utils/formatters';
import { useT } from '../i18n.jsx';

const TOKEN_STEPS = [
  100_000, 250_000, 500_000, 1_000_000, 2_500_000, 5_000_000, 10_000_000, 20_000_000,
  35_000_000, 50_000_000, 75_000_000, 100_000_000, 150_000_000, 250_000_000, 500_000_000,
];

const PRESETS = [
  { label: 'Bireysel', input: 2_500_000, output: 500_000 },
  { label: 'Startup', input: 10_000_000, output: 2_500_000 },
  { label: 'SaaS', input: 50_000_000, output: 10_000_000 },
  { label: 'Kurumsal', input: 250_000_000, output: 50_000_000 },
];

function closestStepIndex(value) {
  let best = 0;
  for (let i = 1; i < TOKEN_STEPS.length; i++) {
    if (Math.abs(TOKEN_STEPS[i] - value) < Math.abs(TOKEN_STEPS[best] - value)) best = i;
  }
  return best;
}

function SliderRow({ id, label, value, onChange, color }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm text-zinc-400">
          {label}
        </label>
        <span className={`font-mono text-lg font-semibold ${color}`}>{formatTokensCompact(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={TOKEN_STEPS.length - 1}
        step={1}
        value={closestStepIndex(value)}
        onChange={(e) => onChange(TOKEN_STEPS[Number(e.target.value)])}
        className="cost-slider w-full"
      />
    </div>
  );
}

export default function CostCalculator({
  monthlyInputTokens,
  setMonthlyInputTokens,
  monthlyOutputTokens,
  setMonthlyOutputTokens,
  cheapestPaidModel,
  cheapestPaidCost,
}) {
  const t = useT();

  return (
    <section className="mx-auto max-w-3xl rounded-3xl border border-zinc-800/70 bg-zinc-900/40 p-6 shadow-2xl shadow-black/30 sm:p-8">
      <div className="flex flex-wrap justify-center gap-2">
        {PRESETS.map((p) => {
          const active = monthlyInputTokens === p.input && monthlyOutputTokens === p.output;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setMonthlyInputTokens(p.input);
                setMonthlyOutputTokens(p.output);
              }}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-sm transition ${
                active
                  ? 'bg-emerald-500 font-medium text-zinc-950'
                  : 'bg-zinc-800/70 text-zinc-300 hover:bg-zinc-700/70'
              }`}
            >
              {t(p.label)}
            </button>
          );
        })}
      </div>

      <div className="mt-7 grid gap-6 sm:grid-cols-2 sm:gap-8">
        <SliderRow
          id="input-slider"
          label={t('Girdi (input) / ay')}
          value={monthlyInputTokens}
          onChange={setMonthlyInputTokens}
          color="text-emerald-400"
        />
        <SliderRow
          id="output-slider"
          label={t('Çıktı (output) / ay')}
          value={monthlyOutputTokens}
          onChange={setMonthlyOutputTokens}
          color="text-sky-400"
        />
      </div>

      {cheapestPaidModel && (
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl bg-emerald-500/[0.07] px-4 py-3 text-sm">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <span className="text-zinc-400">{t('En ucuz seçenek')}:</span>
          <span className="font-medium text-zinc-100">{cheapestPaidModel.name}</span>
          <span className="font-mono font-semibold text-emerald-400">
            {formatCurrency(cheapestPaidCost)}/{t('ay')}
          </span>
        </div>
      )}
    </section>
  );
}
