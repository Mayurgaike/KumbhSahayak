import { useCallback } from 'react';
import useLangStore from '../store/useLangStore';
import en from './en';
import mr from './mr';

const DICTIONARIES = { en, mr };

/**
 * Lightweight translation hook.
 * Missing keys in Marathi fall back to English and log a dev console warning.
 */
export function useT() {
  const lang = useLangStore((state) => state.lang);

  return useCallback(
    (key) => {
      const dict = DICTIONARIES[lang] || en;
      if (Object.prototype.hasOwnProperty.call(dict, key)) {
        return dict[key];
      }
      if (lang === 'mr' && import.meta.env.DEV) {
        console.warn(`[i18n] Missing Marathi key "${key}", falling back to English.`);
      }
      if (Object.prototype.hasOwnProperty.call(en, key)) {
        return en[key];
      }
      if (import.meta.env.DEV) {
        console.warn(`[i18n] Missing translation key "${key}".`);
      }
      return key;
    },
    [lang]
  );
}

export default useT;
