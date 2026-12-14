import React from 'react';
import { gsap, useGSAP } from '../../lib/gsapSetup';

/**
 * Hero depth layers (lightweight SVG/CSS):
 * 1. Huge faint rotating mandala centered behind the arch (~900px, 120s rotation).
 * 2. Soft sun glow (#E9AE45) behind the arch top.
 * 3. Two-layer maroon ghat + Trimbakeshwar shikhara + Ramkund skyline with GSAP ScrollTrigger scrub.
 * 4. Three flowing saffron waves transitioning seamlessly into the parchment section below.
 */
export default function HeroBackdrop({ heroRef, prefersReducedMotion, disableHeavyMotion = false }) {
  const skipBackdropMotion = prefersReducedMotion || disableHeavyMotion;

  useGSAP(
    () => {
      if (skipBackdropMotion || !heroRef?.current) return;

      gsap.to('.ks-skyline-back', {
        y: 24,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
      });

      gsap.to('.ks-skyline-front', {
        y: 44,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
      });
    },
    { scope: heroRef, dependencies: [skipBackdropMotion] }
  );

  const mandalaRings = [140, 210, 290, 370, 430];
  const mandalaPetals = Array.from({ length: 16 }, (_, i) => i * 22.5);

  return (
    <>
      {/* Deep maroon-black backdrop + soft sun glow (#E9AE45) behind the arch top */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 72% 24%, rgba(233, 174, 69, 0.25) 0%, rgba(198, 95, 35, 0.22) 18%, rgba(92, 15, 27, 0.56) 44%, rgba(26, 10, 13, 0.99) 78%)',
        }}
      />

      {/* Huge faint rotating mandala centered behind the arch (~900px) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 lg:left-[72%] -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] sm:w-[820px] sm:h-[820px] lg:w-[900px] lg:h-[900px] opacity-[0.075]"
      >
        <svg
          viewBox="0 0 900 900"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full h-full ${skipBackdropMotion ? '' : 'temple-mandala-spin'}`}
        >
          {mandalaRings.map((r) => (
            <circle
              key={r}
              cx="450"
              cy="450"
              r={r}
              stroke="#E9AE45"
              strokeWidth="1.4"
              strokeDasharray={r % 2 === 0 ? '8 10' : undefined}
            />
          ))}
          {mandalaPetals.map((deg) => (
            <g key={deg} transform={`rotate(${deg} 450 450)`}>
              <path
                d="M450 65 Q476 165 450 265 Q424 165 450 65 Z"
                stroke="#E9AE45"
                strokeWidth="1.2"
              />
              <path
                d="M450 265 L466 330 L450 380 L434 330 Z"
                stroke="#F3E6CC"
                strokeWidth="1"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Bottom Skyline Parallax Layer 1 (Back: distant Trimbakeshwar shikhara & hills) */}
      <div
        aria-hidden="true"
        className="ks-skyline-back pointer-events-none absolute inset-x-0 bottom-10 sm:bottom-12 z-[2]"
      >
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="w-full h-24 sm:h-36 lg:h-44 block"
        >
          <path
            d="M0 200 V135 Q120 96 240 128 Q370 156 490 112 L525 58 L545 28 L565 58 L600 118 Q740 148 890 118 L920 82 L942 52 L964 82 L995 122 Q1150 96 1300 128 L1440 105 V200 Z"
            fill="#2E0910"
            fillOpacity="0.88"
          />
          {/* Temple flag silhouettes */}
          <line x1="545" y1="28" x2="545" y2="8" stroke="#4D111D" strokeWidth="2.5" />
          <path d="M545 8 L572 15 L545 22 Z" fill="#C65F23" fillOpacity="0.55" />
          <line x1="942" y1="52" x2="942" y2="34" stroke="#4D111D" strokeWidth="2" />
          <path d="M942 34 L964 40 L942 46 Z" fill="#C65F23" fillOpacity="0.45" />
        </svg>
      </div>

      {/* Bottom Skyline Parallax Layer 2 (Front: Ramkund pavilions, ghat steps & temple spire) */}
      <div
        aria-hidden="true"
        className="ks-skyline-front pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-6 z-[3]"
      >
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="w-full h-20 sm:h-28 lg:h-32 block"
        >
          <path
            d="M0 160 V112 H110 V88 L145 58 L180 88 V112 H290 Q340 82 390 112 H520 V94 H650 L680 68 L710 94 V118 H845 Q895 76 945 118 H1080 V88 L1120 40 L1140 16 L1160 40 L1200 88 V116 H1340 V96 L1380 76 L1440 96 V160 Z"
            fill="#140609"
          />
          {/* Foreground saffron pennant */}
          <line x1="1140" y1="16" x2="1140" y2="2" stroke="#5C0F1B" strokeWidth="2" />
          <path d="M1140 2 L1162 8 L1140 13 Z" fill="#C65F23" fillOpacity="0.65" />
        </svg>
      </div>

      {/* Three Flowing Logo-Style Saffron Waves Transitioning into Parchment Below */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 96"
          preserveAspectRatio="none"
          className="w-[106%] -ml-[3%] h-14 sm:h-20 block"
        >
          {/* Three animated saffron wave ribbons */}
          <g
            fill="none"
            stroke="#C65F23"
            strokeLinecap="round"
            className={skipBackdropMotion ? '' : 'temple-wave-flow'}
          >
            <path
              d="M0 32 Q120 6 240 32 T480 32 T720 32 T960 32 T1200 32 T1440 32"
              strokeWidth="3.5"
              strokeOpacity="0.45"
            />
            <path
              d="M0 48 Q120 22 240 48 T480 48 T720 48 T960 48 T1200 48 T1440 48"
              strokeWidth="4"
              strokeOpacity="0.6"
            />
            <path
              d="M0 64 Q120 38 240 64 T480 64 T720 64 T960 64 T1200 64 T1440 64"
              strokeWidth="4.5"
              strokeOpacity="0.72"
            />
          </g>

          {/* Parchment wave transition edge */}
          <path
            d="M0 68 Q120 44 240 68 T480 68 T720 68 T960 68 T1200 68 T1440 68 V96 H0 Z"
            fill="#F3E6CC"
          />
        </svg>
      </div>
    </>
  );
}
