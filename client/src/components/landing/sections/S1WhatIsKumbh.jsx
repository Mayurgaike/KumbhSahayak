import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { MapPin } from 'lucide-react';
import { gsap, useGSAP } from '../../../lib/gsapSetup';
import useT from '../../../i18n/useT';
import useReducedMotion from '../../../hooks/useReducedMotion';
import KalashShowcase from '../KalashShowcase';

export default function S1WhatIsKumbh() {
  const t = useT();
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const ringCircleRef = useRef(null);
  const countRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion || !sectionRef.current) return;

      if (ringCircleRef.current) {
        gsap.fromTo(
          ringCircleRef.current,
          { strokeDashoffset: 176 },
          {
            strokeDashoffset: 0,
            duration: 1.2,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 76%',
              once: true,
            },
          }
        );
      }

      if (countRef.current) {
        const counter = { val: 0 };
        gsap.to(counter, {
          val: 12,
          duration: 1.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 76%',
            once: true,
          },
          onUpdate: () => {
            if (!countRef.current) return;
            const n = Math.round(counter.val);
            const digits =
              t('s1.cycleValue') === '१२'
                ? String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)])
                : String(n);
            countRef.current.textContent = digits;
          },
        });
      }
    },
    { scope: sectionRef, dependencies: [prefersReducedMotion, t] }
  );

  const tirthas = [
    { key: 'prayagraj', active: false },
    { key: 'haridwar', active: false },
    { key: 'ujjain', active: false },
    { key: 'nashik', active: true },
  ];

  const revealProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 'some' },
        transition: { duration: 0.5, ease: 'easeOut' },
      };

  return (
    <section
      id="explore"
      ref={sectionRef}
      className="relative temple-parchment pt-6 pb-16 sm:pb-24 px-4 sm:px-6 overflow-x-hidden"
    >
      {/* Subtle torn-edge top paper border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-3 inset-x-0 h-4 overflow-hidden"
      >
        <svg viewBox="0 0 1200 18" preserveAspectRatio="none" className="w-full h-full block">
          <path
            d="M0 10 L32 4 L68 12 L110 5 L155 11 L205 4 L258 13 L312 6 L360 11 L415 3 L470 12 L525 5 L580 11 L635 4 L690 12 L748 5 L805 11 L862 4 L920 12 L978 5 L1035 12 L1095 4 L1150 11 L1200 6 V18 H0 Z"
            fill="#F3E6CC"
          />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pt-4">
        {/* Left: Heritage Story, Tirtha Chips, 12-Year Cycle Ring */}
        <motion.div {...revealProps} className="lg:col-span-6 space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9E1B2E]">
              {t('s1.eyebrow')}
            </p>
            <h2 className="font-temple-display text-3xl sm:text-4xl lg:text-[2.65rem] text-[#5C0F1B] mt-1.5">
              {t('s1.title')}
            </h2>
          </div>

          <div className="space-y-3 text-sm sm:text-base text-[#2A1810]/90 leading-relaxed">
            <p>{t('s1.p1')}</p>
            <p>{t('s1.p2')}</p>
            <p>{t('s1.p3')}</p>
          </div>

          {/* Four Tirtha Chips (Nashik highlighted) */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {tirthas.map(({ key, active }) => (
              <span
                key={key}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                  active
                    ? 'bg-[#5C0F1B] text-[#FFF7EA] border-[#5C0F1B] shadow-sm'
                    : 'bg-white/60 text-[#2A1810]/85 border-[#B8862E]/45'
                }`}
              >
                {active && <MapPin className="w-3.5 h-3.5 text-[#E8A317]" />}
                <span>{t(`s1.tirtha.${key}`)}</span>
              </span>
            ))}
          </div>

          {/* 12-Year Simhastha Cycle Ring */}
          <div className="pt-2 flex items-center gap-4">
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="#B8862E"
                  strokeOpacity="0.28"
                  strokeWidth="4"
                />
                <circle
                  ref={ringCircleRef}
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="#9E1B2E"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="176"
                  strokeDashoffset="0"
                />
              </svg>
              <span
                ref={countRef}
                className="absolute font-temple-display text-xl text-[#5C0F1B]"
              >
                {t('s1.cycleValue')}
              </span>
            </div>
            <div>
              <p className="text-base font-bold text-[#5C0F1B]">
                {t('s1.cycleValue')} {t('s1.cycleUnit')}
              </p>
              <p className="text-xs sm:text-sm text-[#2A1810]/75">{t('s1.cycleLabel')}</p>
            </div>
          </div>
        </motion.div>

        {/* Right: Interactive Purna Kalash Artwork */}
        <div className="lg:col-span-6">
          <div className="min-h-[340px] sm:min-h-[400px] lg:min-h-[430px]">
            <KalashShowcase label={t('s1.kalashLabel')} />
          </div>
        </div>
      </div>
    </section>
  );
}
