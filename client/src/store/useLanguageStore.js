import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useLanguageStore = create(
  persist(
    (set) => ({
      lang: 'en', // 'en' | 'mr'
      setLang: (lang) => set({ lang: lang === 'mr' ? 'mr' : 'en' }),
      toggleLang: () =>
        set((state) => ({ lang: state.lang === 'en' ? 'mr' : 'en' })),
    }),
    {
      name: 'kumbh-lang',
    }
  )
);

export default useLanguageStore;
