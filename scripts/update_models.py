#!/usr/bin/env python3
"""
Otonom LLM Veri Boru Hattı (OpenRouter -> public/data/models.json)
- OpenRouter ücretsiz API'sinden güncel LLM modellerini çeker.
- Fiyat, bağlam uzunluğu ve özellik etiketlerini temizler.
- Önceki models.json ile karşılaştırır; yeni model veya popüler modellerde
  fiyat düşüşü varsa Telegram üzerinden özet bildirim gönderir.
"""

from __future__ import annotations

import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

API_URL = "https://openrouter.ai/api/v1/models"
ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT_DIR / "public" / "data" / "models.json"
ENV_PATH = ROOT_DIR / ".env"

PROVIDER_DISPLAY_MAP: dict[str, str] = {
    "openai": "OpenAI",
    "anthropic": "Anthropic",
    "google": "Google",
    "meta-llama": "Meta",
    "deepseek": "DeepSeek",
    "mistralai": "Mistral",
    "x-ai": "xAI",
    "qwen": "Qwen",
    "cohere": "Cohere",
    "perplexity": "Perplexity",
    "amazon": "Amazon",
    "microsoft": "Microsoft",
    "nvidia": "NVIDIA",
    "allenai": "AllenAI",
    "nousresearch": "Nous Research",
    "moonshotai": "Moonshot AI",
    "minimax": "MiniMax",
    "z-ai": "Z.ai",
    "baidu": "Baidu",
    "ibm-granite": "IBM Granite",
    "arcee-ai": "Arcee AI",
    "stepfun": "StepFun",
    "inflection": "Inflection",
    "ai21": "AI21",
    "liquid": "Liquid",
    "bytedance": "ByteDance",
    "bytedance-seed": "ByteDance",
    "tencent": "Tencent",
    "xiaomi": "Xiaomi",
    "essentialai": "Essential AI",
    "inception": "Inception",
    "aion-labs": "Aion Labs",
}

POPULAR_PROVIDERS = {
    "OpenAI",
    "Anthropic",
    "Google",
    "Meta",
    "DeepSeek",
    "Mistral",
    "xAI",
    "Qwen",
}

OPEN_SOURCE_PREFIXES = (
    "meta-llama/",
    "deepseek/",
    "qwen/",
    "allenai/",
    "nousresearch/",
    "nvidia/",
    "ibm-granite/",
    "huggingfaceh4/",
    "tngtech/",
    "arcee-ai/",
    "moonshotai/",
    "z-ai/",
    "essentialai/",
)

OPEN_SOURCE_KEYWORDS = (
    "llama",
    "gemma",
    "deepseek",
    "qwen",
    "mixtral",
    "mistral-7b",
    "mistral-nemo",
    "mistral-small",
    "devstral",
    "phi-",
    "nemotron",
    "olmo",
    "hermes",
    "gpt-oss",
    "granite",
    "glm-",
    "kimi-",
    "command-r",
)

REASONING_REGEX = re.compile(
    r"(^|/)(o1|o3|o4|r1|qwq)([-.\s/:]|$)|reason|thinking|deepseek-r1|gpt-5",
    re.IGNORECASE,
)


def load_dotenv(env_path: Path) -> None:
    """Harici bağımlılık gerektirmeden yerel .env dosyasını yükler."""
    if not env_path.exists():
        return
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value
    except OSError as exc:
        print(f"[WARN] .env okunamadı: {exc}", file=sys.stderr)


def fetch_openrouter_models() -> list[dict[str, Any]]:
    req = urllib.request.Request(
        API_URL,
        headers={
            "User-Agent": "LLMCostCompareBot/1.0 (+https://github.com)",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    data = payload.get("data", [])
    if not isinstance(data, list):
        raise ValueError("OpenRouter API beklenen 'data' listesini döndürmedi.")
    return data


def format_provider(slug: str) -> str:
    if slug in PROVIDER_DISPLAY_MAP:
        return PROVIDER_DISPLAY_MAP[slug]
    cleaned = slug.replace("-", " ").replace("_", " ").strip()
    return " ".join(w.upper() if len(w) <= 2 else w.capitalize() for w in cleaned.split()) or "Diğer"


def clean_model_name(raw_name: str, provider: str) -> str:
    name = (raw_name or "").strip()
    if ": " in name:
        prefix, rest = name.split(": ", 1)
        if prefix.lower() in provider.lower() or provider.lower() in prefix.lower():
            name = rest.strip()
    return name


def parse_price_per_1m(value: Any) -> float | None:
    if value is None:
        return None
    try:
        per_token = float(value)
    except (TypeError, ValueError):
        return None
    if per_token < 0:
        return None
    return round(per_token * 1_000_000, 4)


def detect_tags(
    raw: dict[str, Any],
    model_id: str,
    model_name: str,
    input_price: float,
    output_price: float,
) -> list[str]:
    tags: list[str] = []
    arch = raw.get("architecture") or {}
    modality = str(arch.get("modality") or "").lower()
    input_modalities = [str(m).lower() for m in (arch.get("input_modalities") or [])]
    supported_params = [str(p).lower() for p in (raw.get("supported_parameters") or [])]
    pricing = raw.get("pricing") or {}

    # Vision
    if (
        "image" in input_modalities
        or "image" in modality
        or "vision" in model_id.lower()
        or "vision" in model_name.lower()
    ):
        tags.append("Vision")

    # Reasoning
    internal_reasoning_price = 0.0
    try:
        internal_reasoning_price = float(pricing.get("internal_reasoning") or 0)
    except (TypeError, ValueError):
        internal_reasoning_price = 0.0

    if (
        "reasoning" in supported_params
        or "include_reasoning" in supported_params
        or internal_reasoning_price > 0
        or REASONING_REGEX.search(model_id)
        or REASONING_REGEX.search(model_name)
    ):
        tags.append("Reasoning")

    # Free Tier
    if (input_price == 0.0 and output_price == 0.0) or ":free" in model_id.lower():
        tags.append("Free Tier")

    # Open-Source
    lower_id = model_id.lower()
    if lower_id.startswith(OPEN_SOURCE_PREFIXES) or any(kw in lower_id for kw in OPEN_SOURCE_KEYWORDS):
        tags.append("Open-Source")

    return tags


def truncate_description(desc: str | None, max_len: int = 180) -> str:
    if not desc:
        return ""
    cleaned = re.sub(r"\s+", " ", desc).strip()
    if len(cleaned) <= max_len:
        return cleaned
    return cleaned[: max_len - 1].rstrip() + "…"


def transform_models(raw_models: list[dict[str, Any]]) -> list[dict[str, Any]]:
    cleaned: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    for raw in raw_models:
        model_id = str(raw.get("id") or "").strip()
        if not model_id or model_id in seen_ids:
            continue
        if model_id.startswith("openrouter/") or model_id.startswith("~"):
            # Meta-router ve gizli/test (~) modellerini gerçek model listesine karıştırma
            continue

        pricing = raw.get("pricing") or {}
        input_price = parse_price_per_1m(pricing.get("prompt"))
        output_price = parse_price_per_1m(pricing.get("completion"))
        if input_price is None or output_price is None:
            continue

        provider_slug = model_id.split("/", 1)[0].lower() if "/" in model_id else "other"
        provider = format_provider(provider_slug)
        name = clean_model_name(str(raw.get("name") or model_id), provider)

        context_length = int(raw.get("context_length") or 0)
        top_provider = raw.get("top_provider") or {}
        max_completion = top_provider.get("max_completion_tokens")
        max_completion_int = int(max_completion) if isinstance(max_completion, (int, float)) and max_completion > 0 else None

        tags = detect_tags(raw, model_id, name, input_price, output_price)
        arch = raw.get("architecture") or {}

        cleaned.append(
            {
                "id": model_id,
                "name": name,
                "provider": provider,
                "provider_slug": provider_slug,
                "input_price_per_1m": input_price,
                "output_price_per_1m": output_price,
                "context_length": context_length,
                "max_completion_tokens": max_completion_int,
                "tags": tags,
                "modality": arch.get("modality") or "text->text",
                "description": truncate_description(raw.get("description")),
                "created": raw.get("created"),
            }
        )
        seen_ids.add(model_id)

    # Varsayılan sıralama: önce popüler sağlayıcılar, sonra maliyet/isim
    cleaned.sort(
        key=lambda m: (
            0 if m["provider"] in POPULAR_PROVIDERS else 1,
            m["provider"].lower(),
            m["input_price_per_1m"] + m["output_price_per_1m"],
            m["name"].lower(),
        )
    )
    return cleaned


def load_previous_models(path: Path) -> dict[str, dict[str, Any]]:
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        models = data.get("models", []) if isinstance(data, dict) else []
        return {m["id"]: m for m in models if isinstance(m, dict) and "id" in m}
    except (OSError, json.JSONDecodeError) as exc:
        print(f"[WARN] Önceki models.json okunamadı: {exc}", file=sys.stderr)
        return {}


def compute_diff(
    old_map: dict[str, dict[str, Any]],
    new_models: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    if not old_map:
        return [], []

    added: list[dict[str, Any]] = []
    price_drops: list[dict[str, Any]] = []

    for model in new_models:
        mid = model["id"]
        if mid not in old_map:
            added.append(model)
            continue

        prev = old_map[mid]
        old_in = float(prev.get("input_price_per_1m", 0))
        old_out = float(prev.get("output_price_per_1m", 0))
        new_in = float(model["input_price_per_1m"])
        new_out = float(model["output_price_per_1m"])

        in_dropped = old_in > 0 and new_in < old_in * 0.99
        out_dropped = old_out > 0 and new_out < old_out * 0.99

        if (in_dropped or out_dropped) and model["provider"] in POPULAR_PROVIDERS:
            price_drops.append(
                {
                    "model": model,
                    "old_in": old_in,
                    "new_in": new_in,
                    "old_out": old_out,
                    "new_out": new_out,
                }
            )

    return added, price_drops


def send_telegram_notification(
    added: list[dict[str, Any]],
    price_drops: list[dict[str, Any]],
) -> None:
    bot_token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.environ.get("TELEGRAM_CHAT_ID", "").strip()

    if not bot_token or not chat_id:
        print("[INFO] TELEGRAM_BOT_TOKEN veya TELEGRAM_CHAT_ID tanımlı değil; bildirim atlandı.")
        return

    if not added and not price_drops:
        print("[INFO] Yeni model veya önemli fiyat düşüşü yok; Telegram bildirimi gerekmedi.")
        return

    lines = ["🆕 Yeni LLM Eklendi / Fiyat Güncellendi", ""]

    if added:
        lines.append(f"✨ Yeni Eklenen Modeller ({len(added)}):")
        for m in added[:8]:
            price_str = (
                "Ücretsiz"
                if "Free Tier" in m["tags"]
                else f"${m['input_price_per_1m']:.2f} / ${m['output_price_per_1m']:.2f} (1M)"
            )
            lines.append(f"• {m['provider']} — {m['name']} ({price_str})")
        if len(added) > 8:
            lines.append(f"… ve {len(added) - 8} model daha.")
        lines.append("")

    if price_drops:
        lines.append(f"📉 Fiyatı Düşen Popüler Modeller ({len(price_drops)}):")
        for item in price_drops[:8]:
            m = item["model"]
            lines.append(
                f"• {m['provider']} — {m['name']}: "
                f"In ${item['old_in']:.2f}→${item['new_in']:.2f}, "
                f"Out ${item['old_out']:.2f}→${item['new_out']:.2f}"
            )
        if len(price_drops) > 8:
            lines.append(f"… ve {len(price_drops) - 8} fiyat düşüşü daha.")

    text = "\n".join(lines).strip()
    url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    body = urllib.parse.urlencode(
        {
            "chat_id": chat_id,
            "text": text,
            "disable_web_page_preview": "true",
        }
    ).encode("utf-8")

    req = urllib.request.Request(url, data=body, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status == 200:
                print("[OK] Telegram bildirimi gönderildi.")
            else:
                print(f"[WARN] Telegram HTTP {resp.status} döndürdü.", file=sys.stderr)
    except urllib.error.URLError as exc:
        print(f"[WARN] Telegram bildirimi gönderilemedi: {exc}", file=sys.stderr)


def main() -> int:
    load_dotenv(ENV_PATH)

    print(f"[INFO] OpenRouter API'den modeller çekiliyor: {API_URL}")
    try:
        raw_models = fetch_openrouter_models()
    except Exception as exc:
        print(f"[ERROR] Veri çekme başarısız: {exc}", file=sys.stderr)
        return 1

    models = transform_models(raw_models)
    if not models:
        print("[ERROR] Hiçbir geçerli model işlenemedi.", file=sys.stderr)
        return 1

    old_map = load_previous_models(OUTPUT_PATH)
    added, price_drops = compute_diff(old_map, models)

    providers = sorted({m["provider"] for m in models})
    payload = {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "source": API_URL,
        "total_models": len(models),
        "providers": providers,
        "models": models,
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(
        f"[OK] {len(models)} model ({len(providers)} sağlayıcı) kaydedildi -> {OUTPUT_PATH.relative_to(ROOT_DIR)}"
    )
    if old_map:
        print(f"[INFO] Değişiklik özeti: +{len(added)} yeni model, {len(price_drops)} popüler fiyat düşüşü.")
    else:
        print("[INFO] İlk veri oluşturuldu (karşılaştırma için önceki dosya yoktu).")

    send_telegram_notification(added, price_drops)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
