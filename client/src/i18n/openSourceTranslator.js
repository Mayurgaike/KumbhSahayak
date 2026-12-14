import { TRANSLATIONS, PHRASE_GLOSSARY_MR } from './translations';
import useLanguageStore from '../store/useLanguageStore';

const CACHE_KEY = 'kumbh-tx-cache-mr';

let memoryCache = {};
try {
  const saved = localStorage.getItem(CACHE_KEY);
  if (saved) memoryCache = JSON.parse(saved);
} catch {
  memoryCache = {};
}

const inFlightRequests = new Map();

function saveCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(memoryCache));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Look up a translation key in the active language dictionary.
 */
export function tKey(lang, key, fallback) {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallback || key;
}

/**
 * React hook returning `lang`, `setLang`, `toggleLang`, and `t(key, fallback)`.
 */
export function useTranslation() {
  const lang = useLanguageStore((s) => s.lang);
  const setLang = useLanguageStore((s) => s.setLang);
  const toggleLang = useLanguageStore((s) => s.toggleLang);

  const t = (key, fallback) => tKey(lang, key, fallback);

  return { lang, setLang, toggleLang, t };
}

/**
 * Instant glossary lookup for arbitrary English UI strings.
 */
export function getGlossaryMarathi(text) {
  if (!text) return null;
  const trimmed = String(text).trim();
  if (!trimmed) return null;
  if (PHRASE_GLOSSARY_MR[trimmed]) return PHRASE_GLOSSARY_MR[trimmed];
  if (memoryCache[trimmed]) return memoryCache[trimmed];
  return null;
}

/**
 * Translates an English string to Marathi using open-source MyMemory Translation API
 * (with automatic glossary check, persistent caching, and safe offline fallback).
 */
export async function translateEnToMr(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.length < 2) return text;

  // Skip strings that are purely numbers, IDs, URLs, emails, or already Devanagari
  if (
    /^[\d\s\-_./:#@+(),•–—]+$/.test(trimmed) ||
    /[\u0900-\u097F]/.test(trimmed) ||
    /^https?:\/\//i.test(trimmed) ||
    /@/.test(trimmed) ||
    /^[a-f0-9]{16,}$/i.test(trimmed)
  ) {
    return text;
  }

  const instant = getGlossaryMarathi(trimmed);
  if (instant) return instant;

  if (inFlightRequests.has(trimmed)) {
    return inFlightRequests.get(trimmed);
  }

  const promise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        trimmed
      )}&langpair=en|mr`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return text;

      const json = await res.json();
      const translated = json?.responseData?.translatedText;

      if (
        translated &&
        typeof translated === 'string' &&
        !translated.toUpperCase().includes('MYMEMORY WARNING') &&
        translated.trim() !== trimmed
      ) {
        memoryCache[trimmed] = translated.trim();
        saveCache();
        return translated.trim();
      }
      return text;
    } catch {
      return text;
    } finally {
      clearTimeout(timer);
      inFlightRequests.delete(trimmed);
    }
  })();

  inFlightRequests.set(trimmed, promise);
  return promise;
}
