import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import slides from '../../assets/kumbh';
import useLangStore from '../../store/useLangStore';
import useT from '../../i18n/useT';
import useReducedMotion from '../../hooks/useReducedMotion';
import { KalashIcon, RangoliBorder } from './TempleMotifs';

const SLIDE_DURATION_MS = 6000;
const RING_CIRCUMFERENCE = 63; // ~ 2 * PI * 10

function BrassDiya({ className = '', animateFlame = true }) {
  return (
    <svg
      viewBox="0 0 44 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Warm outer aura */}
      <circle cx="22" cy="18" r="13" fill="#E8A317" fillOpacity="0.16" />
      {/* Flickering flame */}
      <g className={animateFlame ? 'temple-diya-flicker' : ''}>
        <path
          d="M22 5C22 5 28 13 28 17.5C28 21 25.3 23.5 22 23.5C18.7 23.5 16 21 16 17.5C16 13 22 5 22 5Z"
          fill="#E8A317"
        />
        <path
          d="M22 10.5C22 10.5 25 15 25 18C25 20 23.6 21.5 22 21.5C20.4 21.5 19 20 19 18C19 15 22 10.5 22 10.5Z"
          fill="#FFF3C4"
        />
      </g>
      {/* Brass oil bowl */}
      <path
        d="M7 26H37C35.5 32.5 29.8 36 22 36C14.2 36 8.5 32.5 7 26Z"
        fill="#B8862E"
        stroke="#F7DF94"
        strokeWidth="1.3"
      />
      <path d="M14 36H30L32 41H12L14 36Z" fill="#8C621B" stroke="#E8A317" strokeWidth="1" />
    </svg>
  );
}

function ToranGarland({ animate = true }) {
  const scallops = [
    { cx: 55, cy: 20 },
    { cx: 90, cy: 27 },
    { cx: 125, cy: 20 },
    { cx: 165, cy: 24 },
    { cx: 210, cy: 31 },
    { cx: 255, cy: 24 },
    { cx: 295, cy: 20 },
    { cx: 330, cy: 27 },
    { cx: 365, cy: 20 },
  ];
  const leaves = [38, 72, 108, 146, 186, 234, 274, 312, 348, 382];

  return (
    <svg
      viewBox="0 0 420 60"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto drop-shadow-[0_6px_12px_rgba(26,10,13,0.7)] ${
        animate ? 'temple-toran-sway' : ''
      }`}
      aria-hidden="true"
    >
      {/* Hanging mango leaves */}
      {leaves.map((x, idx) => (
        <path
          key={x}
          d={`M${x} ${idx % 2 === 0 ? 12 : 16} C${x - 6} ${idx % 2 === 0 ? 28 : 34}, ${x - 2} ${
            idx % 2 === 0 ? 40 : 44
          }, ${x} ${idx % 2 === 0 ? 46 : 50} C${x + 4} ${idx % 2 === 0 ? 38 : 42}, ${x + 6} ${
            idx % 2 === 0 ? 26 : 30
          }, ${x} ${idx % 2 === 0 ? 12 : 16} Z`}
          fill="#2A6246"
          stroke="#468966"
          strokeWidth="0.9"
        />
      ))}

      {/* Catenary garland cord */}
      <path
        d="M16 10 Q90 36 146 14 Q210 42 274 14 Q330 36 404 10"
        stroke="#B8862E"
        strokeWidth="2.4"
        fill="none"
      />

      {/* Marigold clusters */}
      {scallops.map((m, i) => (
        <g key={`${m.cx}-${i}`}>
          <circle
            cx={m.cx}
            cy={m.cy}
            r={i === 4 ? 8.5 : 6.8}
            fill={i % 2 === 0 ? '#E8A317' : '#E2711D'}
            stroke="#F7DF94"
            strokeWidth="1"
          />
          <circle cx={m.cx} cy={m.cy} r={i === 4 ? 3.2 : 2.3} fill="#9E1B2E" />
        </g>
      ))}

      {/* Central kumkum + gold latkan */}
      <line x1="210" y1="39" x2="210" y2="54" stroke="#F7DF94" strokeWidth="1.6" />
      <circle cx="210" cy="54" r="4" fill="#9E1B2E" stroke="#E8A317" strokeWidth="1.2" />
    </svg>
  );
}

export default function ArchSlider() {
  const lang = useLangStore((state) => state.lang);
  const t = useT();
  const prefersReducedMotion = useReducedMotion();

  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const clipId = `arch-clip-${safeId}`;
  const goldGradId = `arch-gold-${safeId}`;
  const glowFilterId = `arch-glow-${safeId}`;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const elapsedRef = useRef(0);
  const lastTickRef = useRef(null);
  const frameRef = useRef(null);

  const totalSlides = slides.length;
  const activeSlide = slides[activeIndex];
  const isPaused = prefersReducedMotion || isHovered || isFocused || isTouching || isTabHidden;

  const goTo = useCallback(
    (index) => {
      elapsedRef.current = 0;
      lastTickRef.current = performance.now();
      setActiveIndex(((index % totalSlides) + totalSlides) % totalSlides);
    },
    [totalSlides]
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  // Pause autoplay when tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      setIsTabHidden(document.hidden);
      lastTickRef.current = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Autoplay interval that tracks active unpaused time accurately
  useEffect(() => {
    if (isPaused) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (lastTickRef.current !== null) {
        elapsedRef.current += now - lastTickRef.current;
      }
      lastTickRef.current = now;

      if (elapsedRef.current >= SLIDE_DURATION_MS) {
        elapsedRef.current = 0;
        setActiveIndex((prev) => (prev + 1) % totalSlides);
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [isPaused, totalSlides]);

  // Preload adjacent slides just before they are needed
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const useLarge = window.innerWidth >= 768;
    const nextIdx = (activeIndex + 1) % totalSlides;
    const prevIdx = (activeIndex - 1 + totalSlides) % totalSlides;

    [nextIdx, prevIdx].forEach((idx) => {
      const item = slides[idx];
      if (!item) return;
      const img = new window.Image();
      img.src = useLarge ? item.src1600 : item.src800;
    });
  }, [activeIndex, totalSlides]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  const handlePointerMove = (e) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse' || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({
      x: Math.max(-7, Math.min(7, relX * 14)),
      y: Math.max(-7, Math.min(7, relY * 14)),
    });
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    setParallax({ x: 0, y: 0 });
  };

  return (
    <div
      ref={frameRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={t('slider.regionLabel')}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handlePointerLeave}
      onPointerMove={handlePointerMove}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsFocused(false);
        }
      }}
      className="relative w-full max-w-[330px] sm:max-w-[410px] lg:max-w-[490px] xl:max-w-[520px] mx-auto select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] rounded-2xl"
    >
      {/* Hanging Marigold + Mango-leaf Toran above arch */}
      <div className="relative z-20 -mb-6 sm:-mb-7 px-2 pointer-events-none">
        <ToranGarland animate={!prefersReducedMotion} />
        <div className="absolute left-1/2 -translate-x-1/2 bottom-0.5">
          <KalashIcon className="w-5 h-5 drop-shadow" strokeColor="#E9AE45" />
        </div>
      </div>

      {/* Arch Stage (capped on mobile so text fits comfortably below) */}
      <div className="relative w-full aspect-[4/5] max-h-[54vh] sm:max-h-[60vh] lg:max-h-none mx-auto">
        {/* Inline SVG clipPath definition (objectBoundingBox scales cleanly to any viewport) */}
        <svg className="absolute w-0 h-0 overflow-hidden" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d="M0.045 0.984 L0.045 0.396 Q0.03 0.324, 0.105 0.292 Q0.09 0.224, 0.185 0.192 Q0.205 0.124, 0.32 0.116 Q0.4 0.064, 0.5 0.052 Q0.6 0.064, 0.68 0.116 Q0.795 0.124, 0.815 0.192 Q0.91 0.224, 0.9 0.292 Q0.97 0.324, 0.955 0.396 L0.955 0.984 Z" />
            </clipPath>
          </defs>
        </svg>

        {/* Clipped Photo Viewport with Touch Swipe */}
        <motion.div
          className="relative w-full h-full overflow-hidden bg-[#260C12]"
          style={{ clipPath: `url(#${clipId})` }}
          drag={prefersReducedMotion ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.12}
          onDragStart={() => setIsTouching(true)}
          onDragEnd={(_, info) => {
            setIsTouching(false);
            if (info.offset.x < -45 || info.velocity.x < -300) {
              goNext();
            } else if (info.offset.x > 45 || info.velocity.x > 300) {
              goPrev();
            }
          }}
        >
          <AnimatePresence initial={false} mode="sync">
            <motion.div
              key={activeSlide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${activeIndex + 1} ${t('slider.of')} ${totalSlides}: ${activeSlide.title[lang]}`}
              className="absolute inset-0"
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { clipPath: 'circle(0% at 50% 100%)', opacity: 0.96 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { clipPath: 'circle(150% at 50% 100%)', opacity: 1 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { scale: 0.94, opacity: 0 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      clipPath: { duration: 0.82, ease: [0.22, 1, 0.36, 1] },
                      opacity: { duration: 0.55, ease: 'easeOut' },
                      scale: { duration: 0.72, ease: 'easeInOut' },
                    }
              }
            >
              {/* Ken Burns + subtle desktop pointer parallax wrapper */}
              <motion.div
                className="w-full h-full"
                animate={
                  prefersReducedMotion
                    ? { scale: 1, x: 0, y: 0 }
                    : {
                        scale: [1, 1.08],
                        x: parallax.x,
                        y: parallax.y,
                      }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        scale: { duration: 6, ease: 'linear' },
                        x: { type: 'spring', stiffness: 120, damping: 20 },
                        y: { type: 'spring', stiffness: 120, damping: 20 },
                      }
                }
              >
                <img
                  src={activeSlide.src1600}
                  srcSet={`${activeSlide.src800} 800w, ${activeSlide.src1600} 1600w`}
                  sizes="(max-width: 768px) 90vw, 440px"
                  width={activeSlide.width}
                  height={activeSlide.height}
                  alt={activeSlide.alt}
                  loading={activeIndex === 0 ? 'eager' : 'lazy'}
                  fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
                  decoding="async"
                  draggable={false}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: activeSlide.focal }}
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>

          {/* Warm lower vignette + caption plate inside arch */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(26,10,13,0.18) 0%, transparent 32%, rgba(26,10,13,0.22) 58%, rgba(26,10,13,0.92) 96%)',
            }}
          />

          <div className="pointer-events-none absolute inset-x-6 bottom-4 sm:bottom-6 z-10 text-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeSlide.id}-${lang}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
              >
                <p className="font-temple-display text-lg sm:text-xl text-[#F7DF94] drop-shadow">
                  {activeSlide.title[lang]}
                </p>
                <p className="font-temple-text text-xs sm:text-sm text-[#F3E6CC]/90 mt-0.5 leading-snug">
                  {activeSlide.sub[lang]}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Gold Double-Line Cusped Temple Arch Border Overlay */}
        <svg
          viewBox="0 0 400 500"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="pointer-events-none absolute inset-0 w-full h-full z-10"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={goldGradId} x1="200" y1="20" x2="200" y2="495" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF1B8" />
              <stop offset="35%" stopColor="#E8A317" />
              <stop offset="75%" stopColor="#B8862E" />
              <stop offset="100%" stopColor="#E8A317" />
            </linearGradient>
            <filter id={glowFilterId} x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#E8A317" floodOpacity="0.38" />
            </filter>
          </defs>

          {/* Outer gold border with subtle inner/outer glow */}
          <path
            d="M18 492 L18 198 Q12 162, 42 146 Q36 112, 74 96 Q82 62, 128 58 Q160 32, 200 26 Q240 32, 272 58 Q318 62, 326 96 Q364 112, 358 146 Q388 162, 382 198 L382 492 Z"
            stroke={`url(#${goldGradId})`}
            strokeWidth="3.4"
            filter={`url(#${glowFilterId})`}
          />

          {/* Inner delicate gold line */}
          <path
            d="M27 484 L27 201 Q23 169, 50 154 Q46 121, 82 106 Q90 73, 133 69 Q164 44, 200 38 Q236 44, 267 69 Q310 73, 318 106 Q354 121, 350 154 Q377 169, 373 201 L373 484 Z"
            stroke="#F7DF94"
            strokeOpacity="0.68"
            strokeWidth="1.2"
          />

          {/* Apex pinnacle jewel */}
          <circle cx="200" cy="18" r="4" fill="#E8A317" stroke="#FFF1B8" strokeWidth="1" />
        </svg>

        {/* Left & Right Brass Navigation Buttons */}
        <button
          type="button"
          onClick={goPrev}
          aria-label={t('slider.prev')}
          className="absolute left-0 sm:-left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#1A0A0D]/85 border border-[#E8A317]/75 text-[#E8A317] hover:bg-[#5C0F1B] hover:text-[#FFF1B8] transition-colors flex items-center justify-center shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={goNext}
          aria-label={t('slider.next')}
          className="absolute right-0 sm:-right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#1A0A0D]/85 border border-[#E8A317]/75 text-[#E8A317] hover:bg-[#5C0F1B] hover:text-[#FFF1B8] transition-colors flex items-center justify-center shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Left & Right Brass Diyas at the Arch Base */}
        <BrassDiya
          animateFlame={!prefersReducedMotion}
          className="pointer-events-none absolute -bottom-2 -left-2 sm:-left-4 z-20 w-9 h-10 sm:w-11 sm:h-12"
        />
        <BrassDiya
          animateFlame={!prefersReducedMotion}
          className="pointer-events-none absolute -bottom-2 -right-2 sm:-right-4 z-20 w-9 h-10 sm:w-11 sm:h-12"
        />
      </div>

      {/* Rangoli Floor Strip Directly Under the Arch */}
      <div className="px-4 -mt-1 relative z-10">
        <RangoliBorder className="block w-full h-3 rounded-full" />
      </div>

      {/* 5 Tiny Diya Indicators with Active Progress Ring */}
      <div className="mt-3.5 flex items-center justify-center gap-2.5">
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => goTo(idx)}
              aria-label={`${t('slider.goTo')} ${idx + 1} ${t('slider.of')} ${totalSlides}: ${
                slide.title[lang]
              }`}
              aria-current={isActive ? 'true' : undefined}
              className="relative w-11 h-11 rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] transition-transform hover:scale-110"
            >
              {/* Thin gold progress ring around the active diya */}
              <svg
                viewBox="0 0 24 24"
                className="w-8 h-8 -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  fill="none"
                  stroke="#B8862E"
                  strokeOpacity={isActive ? '0.28' : '0.15'}
                  strokeWidth="1.2"
                />
                {isActive && (
                  <circle
                    key={`ring-${activeIndex}`}
                    cx="12"
                    cy="12"
                    r="10"
                    fill="none"
                    stroke="#E8A317"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={prefersReducedMotion ? 0 : RING_CIRCUMFERENCE}
                    className={!prefersReducedMotion ? 'temple-diya-ring' : ''}
                    style={
                      !prefersReducedMotion
                        ? { animationPlayState: isPaused ? 'paused' : 'running' }
                        : undefined
                    }
                  />
                )}
              </svg>

              {/* Tiny Diya Indicator Icon */}
              <svg viewBox="0 0 20 20" className="w-4 h-4 absolute z-10" aria-hidden="true">
                {isActive && (
                  <path
                    d="M10 2.5C10 2.5 12.6 5.8 12.6 7.8C12.6 9.3 11.4 10.4 10 10.4C8.6 10.4 7.4 9.3 7.4 7.8C7.4 5.8 10 2.5 10 2.5Z"
                    fill="#FFF0A8"
                    stroke="#E8A317"
                    strokeWidth="0.8"
                  />
                )}
                <path
                  d="M4 11.5H16C15.2 14.5 12.9 16 10 16C7.1 16 4.8 14.5 4 11.5Z"
                  fill={isActive ? '#E8A317' : '#8A6732'}
                  fillOpacity={isActive ? 1 : 0.65}
                />
              </svg>
            </button>
          );
        })}
      </div>

      {/* Polite screen-reader announcement of active slide */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {`${activeIndex + 1} ${t('slider.of')} ${totalSlides}: ${activeSlide.title[lang]} — ${
          activeSlide.sub[lang]
        }`}
      </div>
    </div>
  );
}
