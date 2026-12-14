import React, { useId } from 'react';
import { motion } from 'motion/react';
import useLangStore from '../../store/useLangStore';
import useT from '../../i18n/useT';
import useReducedMotion from '../../hooks/useReducedMotion';

export default function LanguageToggle({ layoutSuffix, theme = 'dark', className = '' }) {
  const lang = useLangStore((state) => state.lang);
  const setLang = useLangStore((state) => state.setLang);
  const t = useT();
  const prefersReducedMotion = useReducedMotion();
  const fallbackId = useId();
  const pillId = `ks-lang-pill-${layoutSuffix || fallbackId}`;

  const options = [
    { code: 'mr', label: 'मराठी' },
    { code: 'en', label: 'EN' },
  ];

  const isLight = theme === 'light';

  return (
    <div
      role="group"
      aria-label={t('nav.langSwitchLabel')}
      className={`inline-flex items-center p-0.5 rounded-full border ${
        isLight
          ? 'bg-[#F3E6CC]/90 border-[#B8862E]/55'
          : 'bg-[#1A0A0D]/80 border-[#B8862E]/50'
      } ${className}`}
    >
      {options.map((opt) => {
        const isActive = lang === opt.code;
        return (
            <button
            key={opt.code}
            type="button"
            lang={opt.code}
            aria-pressed={isActive}
            onClick={() => setLang(opt.code)}
            className={`relative min-w-[44px] min-h-[38px] sm:min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] ${
              isActive
                ? 'text-[#1A0A0D]'
                : isLight
                ? 'text-[#5C0F1B]/85 hover:text-[#5C0F1B]'
                : 'text-[#F3E6CC]/85 hover:text-[#E8A317]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={pillId}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 rounded-full bg-[#E8A317]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
