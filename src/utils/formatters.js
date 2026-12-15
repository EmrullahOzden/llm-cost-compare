/**
 * Maliyet hesaplama, sayı biçimlendirme ve affiliate URL yardımcıları
 */

export function calculateMonthlyCost(model, monthlyInputTokens, monthlyOutputTokens) {
  const inputCost = (monthlyInputTokens / 1_000_000) * (model.input_price_per_1m || 0);
  const outputCost = (monthlyOutputTokens / 1_000_000) * (model.output_price_per_1m || 0);
  return inputCost + outputCost;
}

export function formatCurrency(amount) {
  if (amount === 0) return '$0.00';
  if (amount < 0.01) return `$${amount.toFixed(4)}`;
  if (amount < 1) return `$${amount.toFixed(3)}`;
  if (amount < 1000) return `$${amount.toFixed(2)}`;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTokenPrice(pricePer1M, freeLabel = 'Ücretsiz') {
  if (pricePer1M === 0) return freeLabel;
  if (pricePer1M < 0.01) return `$${pricePer1M.toFixed(4)}`;
  if (pricePer1M < 1) return `$${pricePer1M.toFixed(3)}`;
  return `$${pricePer1M.toFixed(2)}`;
}

export function formatContext(length) {
  if (!length || length <= 0) return '—';
  if (length >= 1_000_000) {
    const val = length / 1_000_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1)}M`;
  }
  if (length >= 1_000) {
    return `${Math.round(length / 1_000)}K`;
  }
  return String(length);
}

export function formatTokensCompact(count) {
  if (count >= 1_000_000_000) return `${(count / 1_000_000_000).toFixed(1)}B`;
  if (count >= 1_000_000) {
    const m = count / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (count >= 1_000) {
    const k = count / 1_000;
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}K`;
  }
  return String(count);
}

export function formatUpdatedAt(isoString, lang = 'tr') {
  if (!isoString) return lang === 'en' ? 'Unknown' : 'Bilinmiyor';
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function getAffiliateUrl(model, affiliatesConfig) {
  const providersMap = affiliatesConfig?.providers || {};
  const entry = providersMap[model.provider_slug];
  const defaultParam = affiliatesConfig?.defaultAffiliateParam || '';

  if (entry?.url) {
    const sep = entry.url.includes('?') ? '&' : '?';
    const param = entry.affiliateParam || defaultParam;
    return param ? `${entry.url}${sep}${param}` : entry.url;
  }

  const base = `https://openrouter.ai/${encodeURIComponent(model.id).replace(/%2F/g, '/')}`;
  return defaultParam ? `${base}?${defaultParam}` : base;
}

export const TAG_STYLES = {
  Vision: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
  Reasoning: 'bg-violet-500/10 text-violet-300 border-violet-500/25',
  'Free Tier': 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  'Open-Source': 'bg-amber-500/10 text-amber-300 border-amber-500/25',
};

export const POPULAR_PROVIDERS_ORDER = [
  'OpenAI',
  'Anthropic',
  'Google',
  'DeepSeek',
  'Meta',
  'Mistral',
  'xAI',
  'Qwen',
  'Cohere',
  'Perplexity',
];
