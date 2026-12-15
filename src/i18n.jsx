import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './locales/en.js';

const LangContext = createContext({ lang: 'tr', setLang: () => {}, t: (s) => s });

const META = {
  tr: {
    title: 'LLM Fiyat & Maliyet Hesaplayıcı — Güncel Yapay Zeka Modelleri Karşılaştırma',
    description:
      'OpenAI, Anthropic, Google, Meta, DeepSeek ve Mistral gibi yüzlerce LLM modelinin güncel token fiyatlarını, context penceresini ve aylık maliyetini canlı hesaplayın ve yan yana karşılaştırın.',
  },
  en: {
    title: 'LLM Pricing & Cost Calculator — Compare AI Models (OpenAI, Claude, Gemini, DeepSeek)',
    description:
      'Compare live token prices, context windows and monthly costs of hundreds of LLMs from OpenAI, Anthropic, Google, Meta, DeepSeek and Mistral. Updated daily.',
  },
};

function detectInitialLang() {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'tr' || q === 'en') return q;
    const saved = localStorage.getItem('lang');
    if (saved === 'tr' || saved === 'en') return saved;
  } catch {
    /* ignore */
  }
  return (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(detectInitialLang);

  const setLang = useCallback((next) => {
    setLangState(next);
    try {
      localStorage.setItem('lang', next);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = META[lang].title;
    const setMeta = (selector, value) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', value);
    };
    setMeta('meta[name="description"]', META[lang].description);
    setMeta('meta[property="og:title"]', META[lang].title);
    setMeta('meta[property="og:description"]', META[lang].description);
    setMeta('meta[name="twitter:title"]', META[lang].title);
    setMeta('meta[name="twitter:description"]', META[lang].description);
  }, [lang]);

  const t = useCallback((text) => (lang === 'en' ? en[text] ?? text : text), [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
export const useT = () => useContext(LangContext).t;
