import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import useReducedMotion from '../../hooks/useReducedMotion';
import { SPLASH_SEEN_KEY, markSplashDone } from '../../hooks/useSplashDone';

gsap.registerPlugin(useGSAP);

export { SPLASH_SEEN_KEY };

/**
 * Full-screen temple splash loader (~5.8s):
 * - 0.0–1.2s: Sun disc rises & fades in inside cream circular backdrop
 * - 0.6–2.6s: Temple shikhara + pillars stroke-draw in teal-on-cream then fill
 * - 2.0–2.7s: Arched doorway opens
 * - 2.2–3.6s: Three Godavari saffron waves flow in one by one
 * - 3.2–3.8s: Flag pole draws & saffron banner unfurls
 * - 3.4–4.2s: Wordmark + Marathi line fade in
 * - 4.2–4.8s: Hold 0.6s
 * - 4.8–5.85s: Circular water-ripple reveal
 *
 * "Skip / वगळा" button appears after 1s; click, Escape, or Enter skips immediately.
 */
export default function SplashLoader({ onComplete }) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef(null);
  const completedRef = useRef(false);
  const [rippleProgress, setRippleProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [showSkip, setShowSkip] = useState(false);

  const finishSplash = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      // Ignore storage failures in restricted contexts
    }
    markSplashDone();
    onComplete?.();
  }, [onComplete]);

  useEffect(() => {
    if (prefersReducedMotion) {
      finishSplash();
    }
  }, [prefersReducedMotion, finishSplash]);

  // Show Skip button after 1s and support Esc / Enter to skip
  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const skipTimer = window.setTimeout(() => setShowSkip(true), 1000);
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        finishSplash();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(skipTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [prefersReducedMotion, finishSplash]);

  useGSAP(
    () => {
      if (prefersReducedMotion || !containerRef.current) return;

      const templePaths = containerRef.current.querySelectorAll('.ks-splash-temple-stroke');
      templePaths.forEach((path) => {
        const len = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 240;
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
          fillOpacity: 0,
        });
      });

      const wavePaths = containerRef.current.querySelectorAll('.ks-splash-wave');
      wavePaths.forEach((path) => {
        const len = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 200;
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
      });

      const pole = containerRef.current.querySelector('.ks-splash-flag-pole');
      if (pole) {
        const len = typeof pole.getTotalLength === 'function' ? pole.getTotalLength() : 32;
        gsap.set(pole, { strokeDasharray: len, strokeDashoffset: len });
      }

      const rippleState = { r: 0 };

      const tl = gsap.timeline({
        onComplete: finishSplash,
      });

      // 0.0–1.2s: Sun disc rises / fades in
      tl.fromTo(
        '.ks-splash-sun',
        { opacity: 0, y: 24, scale: 0.85, transformOrigin: '50% 50%' },
        { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: 'power2.out' },
        0
      );

      // 0.6–2.6s: Temple + pillars stroke-draw in teal on cream, then fill solid
      tl.to(
        templePaths,
        {
          strokeDashoffset: 0,
          duration: 1.45,
          stagger: 0.14,
          ease: 'power2.inOut',
        },
        0.6
      );
      tl.to(
        templePaths,
        {
          fillOpacity: 1,
          duration: 0.55,
          ease: 'power1.out',
        },
        2.05
      );

      // 2.0–2.7s: Arched doorway opens
      tl.fromTo(
        '.ks-splash-door',
        { opacity: 0, scaleY: 0, transformOrigin: '50% 100%' },
        { opacity: 1, scaleY: 1, duration: 0.7, ease: 'power2.out' },
        2.0
      );

      // 2.2–3.6s: Three saffron waves flow in one by one
      tl.to(
        wavePaths,
        {
          strokeDashoffset: 0,
          duration: 0.7,
          stagger: 0.32,
          ease: 'power2.out',
        },
        2.2
      );

      // 3.2–3.8s: Flag pole draws and saffron banner unfurls
      if (pole) {
        tl.to(
          pole,
          { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' },
          3.2
        );
      }
      tl.fromTo(
        '.ks-splash-flag-banner',
        { opacity: 0, scaleX: 0, transformOrigin: '0% 50%' },
        { opacity: 1, scaleX: 1, duration: 0.45, ease: 'back.out(1.4)' },
        3.35
      );

      // 3.4–4.2s: Wordmark + Marathi line fade in + progress bar completes
      tl.fromTo(
        '.ks-splash-title',
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' },
        3.4
      );

      tl.to(
        '.ks-progress-fill',
        { scaleX: 1, duration: 4.5, ease: 'sine.inOut' },
        0.2
      );

      // 4.2–4.8s hold (0.6s), then 4.8–5.85s (~1.05s) circular ripple reveal
      tl.add(() => {
        setIsExiting(true);
        try {
          sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
        } catch {
          // Ignore storage failures
        }
      }, 4.8);

      tl.to(
        rippleState,
        {
          r: 150,
          duration: 1.05,
          ease: 'power2.inOut',
          onUpdate: () => {
            setRippleProgress(rippleState.r);
          },
        },
        4.8
      );
    },
    { scope: containerRef, dependencies: [prefersReducedMotion] }
  );

  if (prefersReducedMotion) {
    return null;
  }

  const maskValue = isExiting
    ? `radial-gradient(circle at 50% 50%, transparent ${rippleProgress}%, black ${rippleProgress + 2}%)`
    : undefined;

  return (
    <div
      ref={containerRef}
      role="status"
      aria-label="Loading KumbhSahayak"
      className="theme-temple fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 select-none overflow-hidden"
      style={{
        backgroundColor: 'var(--t-night)',
        backgroundImage:
          'radial-gradient(circle at 50% 44%, rgba(92, 15, 27, 0.78) 0%, rgba(26, 10, 13, 0.99) 72%)',
        WebkitMaskImage: maskValue,
        maskImage: maskValue,
      }}
    >
      {/* Expanding water-ripple wave edge during exit */}
      {isExiting && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0.9, scale: 0.05 }}
          animate={{ opacity: 0, scale: 1.85 }}
          transition={{ duration: 1.05, ease: 'easeOut' }}
          className="pointer-events-none absolute w-[120vmax] h-[120vmax] rounded-full border-2 border-[#E9AE45]/65 shadow-[0_0_45px_rgba(27,59,58,0.65)]"
          style={{
            clipPath: `circle(${Math.min(rippleProgress, 100)}% at 50% 50%)`,
          }}
        />
      )}

      <div className="relative flex flex-col items-center text-center max-w-sm w-full">
        {/* Cream Circular Backdrop for Teal-on-Cream LogoMark */}
        <div className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-full bg-[#FFF7EA] border-2 border-[#B8862E] ring-4 ring-[#E9AE45]/25 shadow-[0_0_55px_rgba(233,174,69,0.28)] flex items-center justify-center p-5">
          <svg
            viewBox="0 0 200 214"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
          >
            {/* Sun disc */}
            <circle cx="100" cy="72" r="42" fill="#E9AE45" className="ks-splash-sun opacity-0" />

            {/* Left & Right Pillars + Central Temple */}
            <rect
              x="26"
              y="96"
              width="32"
              height="56"
              fill="#1B3B3A"
              stroke="#1B3B3A"
              strokeWidth="2.5"
              className="ks-splash-temple-stroke"
            />
            <rect
              x="142"
              y="96"
              width="32"
              height="56"
              fill="#1B3B3A"
              stroke="#1B3B3A"
              strokeWidth="2.5"
              className="ks-splash-temple-stroke"
            />
            <path
              d="M100 38 L140 100 V152 H60 V100 Z"
              fill="#1B3B3A"
              stroke="#1B3B3A"
              strokeWidth="2.5"
              strokeLinejoin="round"
              className="ks-splash-temple-stroke"
            />

            {/* Cream arched doorway */}
            <path
              d="M92 152 V128 a8 8 0 0 1 16 0 V152 Z"
              fill="#FFF7EA"
              className="ks-splash-door opacity-0"
            />

            {/* Saffron Flag */}
            <path
              d="M100 38 V12"
              stroke="#C65F23"
              strokeWidth="2.5"
              className="ks-splash-flag-pole"
            />
            <path
              d="M100 12 L132 22 L100 31 Z"
              fill="#C65F23"
              className="ks-splash-flag-banner opacity-0"
            />

            {/* Three Godavari Waves */}
            <g stroke="#C65F23" strokeWidth="9" strokeLinecap="round" fill="none">
              <path
                d="M16 172 q21 -14 42 0 t42 0 t42 0 t40 -4"
                className="ks-splash-wave"
              />
              <path
                d="M30 190 q18 -12 36 0 t36 0 t36 0 t30 -3"
                className="ks-splash-wave"
              />
              <path
                d="M56 207 q16 -10 32 0 t32 0 t24 -2"
                className="ks-splash-wave"
              />
            </g>
          </svg>
        </div>

        {/* Wordmark + Marathi line */}
        <div className="ks-splash-title opacity-0 mt-5 space-y-1.5">
          <h1
            className="text-3xl sm:text-4xl font-semibold text-[#FFF7EA]"
            style={{ fontFamily: '"Mukta", sans-serif' }}
          >
            KumbhSahayak
          </h1>
          <p
            className="text-lg sm:text-xl text-[#E9AE45]"
            style={{ fontFamily: '"Tiro Devanagari Marathi", "Mukta", serif' }}
          >
            कुंभ सहायक • नाशिक सिंहस्थ २०२७–२८
          </p>
        </div>

        {/* Thin Marigold Progress Line */}
        <div className="mt-6 w-52 h-[2px] rounded-full bg-[#5C0F1B]/75 overflow-hidden">
          <div
            className="ks-progress-fill h-full w-full origin-left scale-x-0 rounded-full"
            style={{
              background: 'linear-gradient(90deg, #C65F23 0%, #E9AE45 65%, #FFF7EA 100%)',
            }}
          />
        </div>
      </div>

      {/* Skip / वगळा button appears after 1s */}
      <button
        type="button"
        onClick={finishSplash}
        className={`absolute bottom-6 right-6 min-h-[44px] min-w-[44px] text-xs sm:text-sm font-medium text-[#FFF7EA]/80 hover:text-[#E9AE45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9AE45] rounded px-3 py-2 transition-opacity duration-300 ${
          showSkip ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <span lang="en">Skip</span> / <span lang="mr">वगळा</span>
      </button>
    </div>
  );
}
