import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const TITLES = {
  en: 'KumbhSahayak | Nashik Simhastha 2027-28',
  mr: 'कुंभ सहायक | नाशिक सिंहस्थ २०२७–२८',
};

export function applyLangToDocument(lang) {
  if (typeof document === 'undefined') return;
  const safeLang = lang === 'mr' ? 'mr' : 'en';
  document.documentElement.lang = safeLang;
  document.title = TITLES[safeLang];
}

function getDefaultLang() {
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    if (navigator.language.toLowerCase().startsWith('mr')) {
      return 'mr';
    }
  }
  return 'en';
}

const useLangStore = create(
  persist(
    (set, get) => ({
      lang: getDefaultLang(),

      setLang: (nextLang) => {
        const safeLang = nextLang === 'mr' ? 'mr' : 'en';
        set({ lang: safeLang });
        applyLangToDocument(safeLang);
      },

      toggleLang: () => {
        const nextLang = get().lang === 'mr' ? 'en' : 'mr';
        set({ lang: nextLang });
        applyLangToDocument(nextLang);
      },
    }),
    {
      name: 'ks-lang',
      onRehydrateStorage: () => (state) => {
        if (state?.lang) {
          applyLangToDocument(state.lang);
        }
      },
    }
  )
);

export default useLangStore;
