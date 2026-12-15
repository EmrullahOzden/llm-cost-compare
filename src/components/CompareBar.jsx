import { GitCompareArrows, Trash2, X } from 'lucide-react';
import { useT } from '../i18n.jsx';

export default function CompareBar({
  selectedModels,
  onRemove,
  onClear,
  onOpenCompare,
}) {
  const t = useT();
  if (selectedModels.length === 0) return null;

  const canCompare = selectedModels.length >= 2;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2">
      <div className="flex flex-col gap-3 rounded-2xl border border-emerald-500/30 bg-zinc-950/95 p-3.5 shadow-2xl shadow-black/70 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-400 mr-1">
            {t('Karşılaştırma')} ({selectedModels.length}/3):
          </span>
          {selectedModels.map((model) => (
            <span
              key={model.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200"
            >
              <span className="max-w-[140px] truncate font-medium">{model.name}</span>
              <button
                type="button"
                onClick={() => onRemove(model.id)}
                aria-label={`${model.name} kaldır`}
                className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('Temizle')}
          </button>
          <button
            type="button"
            disabled={!canCompare}
            onClick={onOpenCompare}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              canCompare
                ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400 cursor-pointer'
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            {t('Karşılaştır')} {canCompare ? `(${selectedModels.length})` : `(${t('En az 2')})`}
          </button>
        </div>
      </div>
    </div>
  );
}
