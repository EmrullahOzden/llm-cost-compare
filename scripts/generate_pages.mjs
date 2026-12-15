// Post-build static SEO page generator.
// Reads public/data/models.json and writes crawlable HTML into dist/:
//   dist/model/<slug>/index.html   (one page per model)
//   dist/models/index.html         (directory of all models)
//   dist/sitemap.xml               (all URLs)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE = 'https://llm-cost-compare.vercel.app';

if (!existsSync(DIST)) {
  console.error('dist/ not found. Run vite build first.');
  process.exit(1);
}

const data = JSON.parse(readFileSync(join(ROOT, 'public/data/models.json'), 'utf-8'));
const models = data.models;
const updated = (data.updated_at || new Date().toISOString()).slice(0, 10);

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const slugify = (id) =>
  id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const usedSlugs = new Set();
for (const m of models) {
  let s = slugify(m.id);
  let i = 2;
  while (usedSlugs.has(s)) s = `${slugify(m.id)}-${i++}`;
  usedSlugs.add(s);
  m.slug = s;
}

const price = (p) => (p === 0 ? 'Free' : p < 0.01 ? `$${p.toFixed(4)}` : p < 1 ? `$${p.toFixed(3)}` : `$${p.toFixed(2)}`);
const money = (v) => (v === 0 ? 'Free' : v < 0.01 ? `$${v.toFixed(4)}` : v < 1 ? `$${v.toFixed(3)}` : v < 1000 ? `$${v.toFixed(2)}` : `$${Math.round(v).toLocaleString('en-US')}`);
const ctx = (n) => (!n ? '—' : n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0)}M` : `${Math.round(n / 1000)}K`);
const cost = (m, i, o) => (i / 1e6) * m.input_price_per_1m + (o / 1e6) * m.output_price_per_1m;
const total = (m) => m.input_price_per_1m + m.output_price_per_1m;

const SCENARIOS = [
  ['Personal', 2_500_000, 500_000],
  ['Startup', 10_000_000, 2_500_000],
  ['SaaS', 50_000_000, 10_000_000],
];

const CSS = `
*{box-sizing:border-box}body{margin:0;background:#09090b;color:#e4e4e7;font:16px/1.6 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
a{color:#34d399;text-decoration:none}a:hover{text-decoration:underline}
.w{max-width:820px;margin:0 auto;padding:24px 20px 64px}
nav{display:flex;justify-content:space-between;align-items:center;font-size:14px;color:#a1a1aa;margin-bottom:40px}
nav b{color:#f4f4f5}
h1{font-size:34px;line-height:1.2;margin:0 0 8px;color:#fafafa;letter-spacing:-.02em}
h2{font-size:20px;margin:40px 0 12px;color:#f4f4f5}
.sub{color:#a1a1aa;margin:0 0 28px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.card{background:#18181b99;border:1px solid #27272a;border-radius:16px;padding:16px}
.card small{display:block;color:#a1a1aa;font-size:12px;margin-bottom:4px}
.card strong{font:600 22px ui-monospace,Consolas,monospace;color:#fafafa}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #27272a}
th{color:#a1a1aa;font-weight:400}td.n,th.n{text-align:right;font-family:ui-monospace,Consolas,monospace}
.cta{display:inline-block;background:#10b981;color:#052e16;font-weight:600;padding:11px 20px;border-radius:12px;margin-top:8px}
.cta:hover{background:#34d399;text-decoration:none}
.tag{display:inline-block;font-size:12px;color:#a1a1aa;border:1px solid #3f3f46;border-radius:99px;padding:1px 10px;margin:0 6px 6px 0}
footer{margin-top:56px;font-size:13px;color:#71717a}
ul.l{columns:2;column-gap:32px;padding-left:18px}@media(max-width:600px){ul.l{columns:1}}
`;

const head = ({ title, desc, path, ld }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}"><meta name="robots" content="index,follow"><meta name="theme-color" content="#09090b">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/og-image.png"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>${CSS}</style></head><body><div class="w">
<nav><a href="/"><b>LLM Cost Compare</b></a><span><a href="/models/">All models</a> · <a href="/">Calculator</a></span></nav>`;

const foot = `<footer>Prices per 1M tokens in USD from the <a href="https://openrouter.ai/api/v1/models" rel="noopener">OpenRouter API</a>; they can differ from a provider's direct pricing. Data updated ${updated}.</footer></div></body></html>`;

function write(rel, html) {
  const file = join(DIST, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html, 'utf-8');
}

const byProvider = new Map();
for (const m of models) {
  if (!byProvider.has(m.provider)) byProvider.set(m.provider, []);
  byProvider.get(m.provider).push(m);
}

for (const m of models) {
  const path = `/model/${m.slug}/`;
  const isFree = m.input_price_per_1m === 0 && m.output_price_per_1m === 0;
  const title = `${m.name} API Pricing: ${isFree ? 'Free' : `${price(m.input_price_per_1m)} in / ${price(m.output_price_per_1m)} out per 1M tokens`} | LLM Cost Compare`;
  const desc = `${m.name} (${m.provider}) pricing: ${isFree ? 'free to use' : `${price(m.input_price_per_1m)} per 1M input tokens and ${price(m.output_price_per_1m)} per 1M output tokens`}, ${ctx(m.context_length)} context window. Estimate your monthly cost and compare alternatives.`;

  const sameProvider = (byProvider.get(m.provider) || [])
    .filter((x) => x.id !== m.id)
    .sort((a, b) => Math.abs(total(a) - total(m)) - Math.abs(total(b) - total(m)))
    .slice(0, 5);
  const cheaper = models
    .filter((x) => x.id !== m.id && x.provider !== m.provider && total(x) < total(m) && x.context_length >= m.context_length * 0.5 && total(x) > 0)
    .sort((a, b) => total(b) - total(a))
    .slice(0, 5);

  const faq = [
    [`How much does ${m.name} cost?`, isFree ? `${m.name} is currently free to use through OpenRouter.` : `${m.name} costs ${price(m.input_price_per_1m)} per 1M input tokens and ${price(m.output_price_per_1m)} per 1M output tokens.`],
    [`What is the context window of ${m.name}?`, `${m.name} supports a context window of ${ctx(m.context_length)} tokens.`],
    [`How much would ${m.name} cost per month?`, `For a startup workload (10M input and 2.5M output tokens per month) ${m.name} costs about ${money(cost(m, 10_000_000, 2_500_000))} per month.`],
  ];
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: 'Models', item: SITE + '/models/' },
        { '@type': 'ListItem', position: 3, name: m.name, item: SITE + path } ] },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };

  const alt = cheaper[0];
  const cmpHref = alt ? `/?compare=${encodeURIComponent(m.id)},${encodeURIComponent(alt.id)}` : '/';
  const rows = (list) => list.map((x) => `<tr><td><a href="/model/${x.slug}/">${esc(x.name)}</a> <span style="color:#71717a">${esc(x.provider)}</span></td><td class="n">${price(x.input_price_per_1m)}</td><td class="n">${price(x.output_price_per_1m)}</td><td class="n">${ctx(x.context_length)}</td></tr>`).join('');

  const html = head({ title, desc, path, ld }) + `
<h1>${esc(m.name)} API Pricing</h1>
<p class="sub">${esc(m.provider)} · <code>${esc(m.id)}</code></p>
${(m.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
<div class="grid" style="margin-top:16px">
<div class="card"><small>Input / 1M tokens</small><strong>${price(m.input_price_per_1m)}</strong></div>
<div class="card"><small>Output / 1M tokens</small><strong>${price(m.output_price_per_1m)}</strong></div>
<div class="card"><small>Context window</small><strong>${ctx(m.context_length)}</strong></div>
${m.max_completion_tokens ? `<div class="card"><small>Max output</small><strong>${ctx(m.max_completion_tokens)}</strong></div>` : ''}
</div>
${m.description ? `<p style="margin-top:24px;color:#a1a1aa">${esc(m.description)}</p>` : ''}
<h2>Estimated monthly cost</h2>
<table><tr><th>Workload</th><th class="n">Input / Output tokens</th><th class="n">Monthly cost</th></tr>
${SCENARIOS.map(([n, i, o]) => `<tr><td>${n}</td><td class="n">${i / 1e6}M / ${o / 1e6}M</td><td class="n">${money(cost(m, i, o))}</td></tr>`).join('')}
</table>
<p><a class="cta" href="${cmpHref}">Open in calculator${alt ? ` &amp; compare with ${esc(alt.name)}` : ''}</a></p>
${cheaper.length ? `<h2>Cheaper alternatives to ${esc(m.name)}</h2><table><tr><th>Model</th><th class="n">Input</th><th class="n">Output</th><th class="n">Context</th></tr>${rows(cheaper)}</table>` : ''}
${sameProvider.length ? `<h2>More ${esc(m.provider)} models</h2><table><tr><th>Model</th><th class="n">Input</th><th class="n">Output</th><th class="n">Context</th></tr>${rows(sameProvider)}</table>` : ''}
<h2>FAQ</h2>${faq.map(([q, a]) => `<p><b>${esc(q)}</b><br>${esc(a)}</p>`).join('')}
` + foot;
  write(`model/${m.slug}/index.html`, html);
}

// Directory page
{
  const path = '/models/';
  const title = `All LLM Models & API Prices (${models.length} models) | LLM Cost Compare`;
  const desc = `Browse pricing for ${models.length} LLM APIs from ${byProvider.size} providers including OpenAI, Anthropic, Google, Meta, DeepSeek and Mistral. Updated daily.`;
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: SITE + path };
  const order = [...byProvider.keys()].sort((a, b) => byProvider.get(b).length - byProvider.get(a).length);
  const html = head({ title, desc, path, ld }) + `<h1>All LLM models &amp; API prices</h1><p class="sub">${models.length} models from ${byProvider.size} providers. <a href="/">Open the cost calculator</a></p>` +
    order.map((p) => `<h2>${esc(p)} <span style="color:#71717a;font-size:14px">(${byProvider.get(p).length})</span></h2><ul class="l">${byProvider.get(p).map((x) => `<li><a href="/model/${x.slug}/">${esc(x.name)}</a></li>`).join('')}</ul>`).join('') + foot;
  write('models/index.html', html);
}

// Sitemap
{
  const urls = [
    `<url><loc>${SITE}/</loc><lastmod>${updated}</lastmod><changefreq>daily</changefreq><priority>1.0</priority><xhtml:link rel="alternate" hreflang="en" href="${SITE}/?lang=en"/><xhtml:link rel="alternate" hreflang="tr" href="${SITE}/?lang=tr"/></url>`,
    `<url><loc>${SITE}/models/</loc><lastmod>${updated}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
    ...models.map((m) => `<url><loc>${SITE}/model/${m.slug}/</loc><lastmod>${updated}</lastmod><changefreq>daily</changefreq><priority>0.6</priority></url>`),
  ];
  writeFileSync(
    join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
    'utf-8'
  );
}

console.log(`Generated ${models.length} model pages + directory + sitemap (${models.length + 2} URLs).`);
