import React from 'react';
import useLanguageStore from '../../store/useLanguageStore';
import { cn } from '../../lib/utils';

/**
 * Marathi / English pill toggle matching the Nashik Simhastha theme.
 */
export default function LanguageToggle({ dark = false, className = '' }) {
  const { lang, setLang } = useLanguageStore();

  return (
    <div
      data-no-translate="true"
      role="group"
      aria-label="Language switcher"
      className={cn(
        'inline-flex items-center p-0.5 rounded-full text-[11px] font-semibold transition-colors',
        dark
          ? 'bg-white/15 text-amber-100'
          : 'bg-[#F3E9D8] text-brand-maroon',
        className
      )}
    >
      <button
        type="button"
        onClick={() => setLang('mr')}
        className={cn(
          'px-2.5 py-1 rounded-full transition-all cursor-pointer',
          lang === 'mr'
            ? 'bg-accent-gold text-brand-kumkum shadow-xs font-bold'
            : dark
              ? 'text-amber-100/80 hover:text-white'
              : 'text-text-muted hover:text-brand-maroon'
        )}
      >
        मराठी
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={cn(
          'px-2.5 py-1 rounded-full transition-all cursor-pointer',
          lang === 'en'
            ? 'bg-accent-gold text-brand-kumkum shadow-xs font-bold'
            : dark
              ? 'text-amber-100/80 hover:text-white'
              : 'text-text-muted hover:text-brand-maroon'
        )}
      >
        EN
      </button>
    </div>
  );
}
