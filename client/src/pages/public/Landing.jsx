import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Activity, Compass, Radio, SearchCheck, ShieldAlert } from 'lucide-react';
import useLangStore from '../../store/useLangStore';
import useT from '../../i18n/useT';
import useReducedMotion from '../../hooks/useReducedMotion';
import useLowEnd from '../../hooks/useLowEnd';
import useSplashDone from '../../hooks/useSplashDone';
import { refreshScrollTrigger } from '../../lib/gsapSetup';
import ArchSlider from '../../components/landing/ArchSlider';
import HeroBackdrop from '../../components/landing/HeroBackdrop';
import { KalashIcon } from '../../components/landing/TempleMotifs';

const S1WhatIsKumbh = lazy(() => import('../../components/landing/sections/S1WhatIsKumbh'));
const S2Challenge = lazy(() => import('../../components/landing/sections/S2Challenge'));
const S3FiveLamps = lazy(() => import('../../components/landing/sections/S3FiveLamps'));
const S4HowItWorks = lazy(() => import('../../components/landing/sections/S4HowItWorks'));
const S5LiveGhatStatus = lazy(() => import('../../components/landing/sections/S5LiveGhatStatus'));
const S6ThreeRoles = lazy(() => import('../../components/landing/sections/S6ThreeRoles'));
const S7FinalCta = lazy(() => import('../../components/landing/sections/S7FinalCta'));

function SectionReserve({ minHeightClass, dark = false }) {
  return (
    <div
      aria-hidden="true"
      className={`${minHeightClass} ${dark ? 'bg-[#1A0A0D]' : 'temple-parchment'}`}
    />
  );
}

const EMBERS = [
  { left: '8%', top: '76%', size: 5, dur: '10s', delay: '0s', drift: '14px', color: '#E9AE45', opacity: 0.3 },
  { left: '16%', top: '84%', size: 4, dur: '12s', delay: '2s', drift: '-12px', color: '#C65F23', opacity: 0.28 },
  { left: '25%', top: '70%', size: 6, dur: '11s', delay: '4s', drift: '18px', color: '#FFF7EA', opacity: 0.2 },
  { left: '34%', top: '86%', size: 4, dur: '13s', delay: '1.5s', drift: '-10px', color: '#E9AE45', opacity: 0.25 },
  { left: '46%', top: '80%', size: 5, dur: '9.5s', delay: '3.2s', drift: '12px', color: '#C65F23', opacity: 0.3 },
  { left: '54%', top: '88%', size: 6, dur: '12.5s', delay: '0.8s', drift: '-16px', color: '#E9AE45', opacity: 0.28 },
  { left: '62%', top: '74%', size: 4, dur: '10.5s', delay: '2.7s', drift: '15px', color: '#FFF7EA', opacity: 0.24 },
  { left: '70%', top: '83%', size: 5, dur: '11.5s', delay: '5s', drift: '-14px', color: '#E9AE45', opacity: 0.32 },
  { left: '77%', top: '72%', size: 6, dur: '13s', delay: '1.2s', drift: '10px', color: '#C65F23', opacity: 0.26 },
  { left: '84%', top: '86%', size: 4, dur: '10s', delay: '3.8s', drift: '-12px', color: '#E9AE45', opacity: 0.28 },
  { left: '90%', top: '78%', size: 5, dur: '12s', delay: '2.1s', drift: '14px', color: '#FFF7EA', opacity: 0.22 },
  { left: '42%', top: '66%', size: 4, dur: '14s', delay: '4.5s', drift: '8px', color: '#E9AE45', opacity: 0.2 },
];

export default function Landing() {
  const lang = useLangStore((state) => state.lang);
  const t = useT();
  const prefersReducedMotion = useReducedMotion();
  const isLowEnd = useLowEnd();
  const splashDone = useSplashDone();

  const heroRef = useRef(null);
  const rafRef = useRef(null);
  const [hasScrolled, setHasScrolled] = useState(false);

  const highPerfDevice = !isLowEnd;

  const canUseLamplight = useMemo(() => {
    if (isLowEnd || typeof window === 'undefined') return false;
    if (typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(pointer: fine)').matches;
  }, [isLowEnd]);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 28) {
        setHasScrolled(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Refresh GSAP ScrollTrigger after fonts finish loading and after language switches
  useEffect(() => {
    refreshScrollTrigger();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        refreshScrollTrigger();
      });
    }
  }, [lang]);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleHeroPointerMove = (e) => {
    if (!canUseLamplight || e.pointerType !== 'mouse' || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      if (!heroRef.current) return;
      heroRef.current.style.setProperty('--lx', `${x}px`);
      heroRef.current.style.setProperty('--ly', `${y}px`);
    });
  };

  const handleHeroPointerLeave = () => {
    if (!canUseLamplight || !heroRef.current) return;
    heroRef.current.style.setProperty('--lx', '-500px');
    heroRef.current.style.setProperty('--ly', '-500px');
  };

  const trustChips = [
    { icon: Activity, label: t('hero.chipCrowd') },
    { icon: ShieldAlert, label: t('hero.chipSos') },
    { icon: SearchCheck, label: t('hero.chipLostFound') },
  ];

  const shouldRevealText = prefersReducedMotion || splashDone;

  return (
    <div className="w-full overflow-x-hidden">
      {/* Temple Doorway Hero */}
      <section
        id="hero"
        ref={heroRef}
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="relative min-h-[calc(100svh-4rem)] mt-16 lg:mt-0 lg:min-h-[100svh] flex items-center px-4 sm:px-6 pt-6 sm:pt-12 lg:pt-20 pb-20 sm:pb-24 overflow-hidden bg-[#1A0A0D]"
      >
        <HeroBackdrop
          heroRef={heroRef}
          prefersReducedMotion={prefersReducedMotion}
          disableHeavyMotion={isLowEnd}
        />

        {canUseLamplight && (
          <div
            aria-hidden="true"
            className="temple-lamplight-layer pointer-events-none absolute inset-0 z-[4]"
          />
        )}

        {highPerfDevice && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4] overflow-hidden">
            {EMBERS.map((ember, idx) => (
              <span
                key={idx}
                className="temple-ember absolute rounded-full"
                style={{
                  left: ember.left,
                  top: ember.top,
                  width: `${ember.size}px`,
                  height: `${ember.size}px`,
                  backgroundColor: ember.color,
                  boxShadow: `0 0 8px ${ember.color}`,
                  '--ember-dur': ember.dur,
                  '--ember-delay': ember.delay,
                  '--ember-drift': ember.drift,
                  '--ember-opacity': ember.opacity,
                }}
              />
            ))}
          </div>
        )}

        <div className="relative z-10 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="order-1 lg:order-2 lg:col-span-6 flex justify-center">
            <ArchSlider />
          </div>

          <div className="order-2 lg:order-1 lg:col-span-6 text-center lg:text-left flex flex-col items-center lg:items-start">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={shouldRevealText ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: 'easeOut' }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#E9AE45]/45 bg-[#1A0A0D]/75 text-xs sm:text-sm font-medium text-[#FFF7EA] mb-4 sm:mb-5"
            >
              <KalashIcon className="w-4 h-4 shrink-0" strokeColor="#E9AE45" />
              <span>{t('hero.eyebrow')}</span>
            </motion.div>

            <h1 className="font-temple-display text-3xl sm:text-5xl xl:text-[3.4rem] leading-[1.2] text-[#FFF7EA]">
              <span className="block overflow-hidden">
                <motion.span
                  className="block"
                  initial={prefersReducedMotion ? false : { y: '108%', opacity: 0 }}
                  animate={shouldRevealText ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.65,
                    delay: prefersReducedMotion ? 0 : 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {lang === 'mr' ? (
                    <>
                      <span className="temple-gold-foil">{t('hero.line1Gold')}</span>
                      <span>{t('hero.line1Suffix')}</span>
                    </>
                  ) : (
                    <>
                      <span>{t('hero.line1Prefix')}</span>
                      <span className="temple-gold-foil">{t('hero.line1Gold')}</span>
                    </>
                  )}
                </motion.span>
              </span>

              <span className="block overflow-hidden mt-1">
                <motion.span
                  className="block"
                  initial={prefersReducedMotion ? false : { y: '108%', opacity: 0 }}
                  animate={shouldRevealText ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.65,
                    delay: prefersReducedMotion ? 0 : 0.22,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {t('hero.line2')}
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={shouldRevealText ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.55,
                delay: prefersReducedMotion ? 0 : 0.34,
                ease: 'easeOut',
              }}
              className="mt-4 max-w-xl text-base sm:text-lg text-[#F3E6CC]/90 leading-relaxed"
            >
              {t('hero.subline')}
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={shouldRevealText ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.55,
                delay: prefersReducedMotion ? 0 : 0.44,
                ease: 'easeOut',
              }}
              className="mt-6 sm:mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto"
            >
              <a
                href="#services"
                className="temple-btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md text-base font-semibold bg-[#E9AE45] text-[#1A0A0D] hover:bg-[#f2bd5c] transition-colors shadow-[0_8px_24px_rgba(233,174,69,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF7EA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1A0A0D]"
              >
                <Compass className="w-5 h-5" />
                {t('hero.exploreCta')}
              </a>

              <Link
                to="/login"
                state={{ fromLanding: true }}
                className="temple-btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md text-base font-semibold bg-[#9E1B2E] text-[#FFF7EA] border border-[#E9AE45]/50 hover:bg-[#b52238] transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9AE45] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1A0A0D]"
              >
                <ShieldAlert className="w-5 h-5 text-[#E9AE45]" />
                {t('hero.sosCta')}
              </Link>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={shouldRevealText ? { opacity: 1 } : { opacity: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.5,
                delay: prefersReducedMotion ? 0 : 0.54,
              }}
              className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-2.5"
            >
              {trustChips.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#5C0F1B]/60 border border-[#B8862E]/45 text-xs sm:text-sm font-medium text-[#FFF7EA]/90"
                >
                  <Icon className="w-3.5 h-3.5 text-[#E9AE45] shrink-0" />
                  <span>{label}</span>
                </span>
              ))}
            </motion.div>

            <div className="mt-5">
              <Link
                to="/public/status"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#E9AE45] hover:text-[#FFF7EA] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9AE45] rounded px-1"
              >
                <Radio className="w-4 h-4 text-[#1B3B3A] bg-[#FFF7EA] rounded-full p-0.5 shrink-0" />
                <span>{t('hero.liveStatusLink')} →</span>
              </Link>
            </div>
          </div>
        </div>

        <motion.a
          href="#explore"
          aria-label={t('hero.scrollCue')}
          initial={false}
          animate={{ opacity: hasScrolled || !shouldRevealText ? 0 : 0.9 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
          className={`absolute bottom-11 sm:bottom-14 left-1/2 -translate-x-1/2 z-10 inline-flex flex-col items-center gap-1 text-xs font-medium text-[#FFF7EA]/85 hover:text-[#E9AE45] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9AE45] rounded px-2 py-1 ${
            hasScrolled ? 'pointer-events-none' : ''
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
            <path
              d="M12 3C12 3 15 6.8 15 9C15 10.7 13.7 12 12 12C10.3 12 9 10.7 9 9C9 6.8 12 3 12 3Z"
              fill="#FFF3C4"
              stroke="#E9AE45"
              strokeWidth="1"
              className={prefersReducedMotion ? '' : 'temple-diya-flicker'}
            />
            <path d="M5 13.5H19C18 17 15.3 19 12 19C8.7 19 6 17 5 13.5Z" fill="#E9AE45" />
          </svg>
          <span>{t('hero.scrollCue')}</span>
        </motion.a>
      </section>

      {/* Lazy Story Sections S1–S7 with reserved heights to avoid layout shift */}
      <Suspense fallback={<SectionReserve minHeightClass="min-h-[520px]" />}>
        <S1WhatIsKumbh />
      </Suspense>

      <Suspense fallback={<SectionReserve minHeightClass="min-h-[480px]" dark />}>
        <S2Challenge />
      </Suspense>

      <Suspense fallback={<SectionReserve minHeightClass="min-h-[460px]" />}>
        <S3FiveLamps />
      </Suspense>

      <Suspense fallback={<SectionReserve minHeightClass="min-h-[540px]" dark />}>
        <S4HowItWorks />
      </Suspense>

      <Suspense fallback={<SectionReserve minHeightClass="min-h-[380px]" />}>
        <S5LiveGhatStatus />
      </Suspense>

      <Suspense fallback={<SectionReserve minHeightClass="min-h-[500px]" dark />}>
        <S6ThreeRoles />
      </Suspense>

      <Suspense fallback={<SectionReserve minHeightClass="min-h-[320px]" dark />}>
        <S7FinalCta />
      </Suspense>
    </div>
  );
}
