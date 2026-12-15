# LLM Cost Compare

Live LLM pricing and monthly cost calculator. Compare 400+ models from OpenAI, Anthropic, Google, Meta, DeepSeek, Mistral and more, updated every night.

**Live site: https://llm-cost-compare.vercel.app**

## Features

- **Live cost calculator**: set monthly input/output tokens (or daily messages) and see every model's estimated monthly bill, sorted cheapest to most expensive.
- **Filters and search**: provider, free only, 100K+ context, vision, reasoning, open-source.
- **Side-by-side compare**: pick 2–3 models and share the comparison via URL.
- **TR / EN** interface.
- **Zero server cost**: static site, data refreshed nightly by GitHub Actions.

## How it works

```
OpenRouter public API -> scripts/update_models.py -> public/data/models.json -> Vite/React site (Vercel)
                                  ^
                     GitHub Actions (daily cron)
```

The script also sends a Telegram summary when a new model appears or a popular model's price drops.

## Run locally

```bash
npm install
python scripts/update_models.py   # refresh data (optional)
npm run dev
```

## Configuration

- `config/affiliates.json`: sponsor card, affiliate parameters, sponsor contact email.
- Secrets (GitHub Actions) / `.env` (local): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`. See `.env.example`.

## Stack

React, Vite, Tailwind CSS, Python (stdlib only), GitHub Actions, Vercel.

## Data source

Prices come from the [OpenRouter models API](https://openrouter.ai/api/v1/models) and may differ from providers' direct pricing.
