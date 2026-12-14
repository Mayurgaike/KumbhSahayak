import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Compass, LifeBuoy, Users } from 'lucide-react';
import { ScrollTrigger, useGSAP } from '../../../lib/gsapSetup';
import useT from '../../../i18n/useT';
import useLowEnd from '../../../hooks/useLowEnd';

const DOT_COUNT = 260;

function createParticles() {
  return Array.from({ length: DOT_COUNT }, (_, i) => {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const radius = Math.sqrt((i + 0.5) / DOT_COUNT);
    return {
      baseX: 0.5 + Math.cos(angle) * radius * 0.44,
      baseY: 0.5 + Math.sin(angle) * radius * 0.42,
      x: 0.5 + Math.cos(angle) * radius * 0.44,
      y: 0.5 + Math.sin(angle) * radius * 0.42,
      vx: 0,
      vy: 0,
      size: 2.1 + (i % 3) * 0.65,
      phase: (i % 17) * 0.4,
    };
  });
}

export default function S2Challenge() {
  const t = useT();
  const isLowEnd = useLowEnd();

  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const densityRef = useRef(0.15);
  const pointerRef = useRef({ x: -1, y: -1, active: false });
  const particlesRef = useRef(createParticles());
  const [isVisible, setIsVisible] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (!sectionRef.current || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => setIsVisible(entries[0]?.isIntersecting ?? false),
      { threshold: 0.05 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      if (!sectionRef.current) return undefined;

      if (isLowEnd) {
        densityRef.current = 0.72;
        return undefined;
      }

      const st = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 80%',
        end: 'bottom 25%',
        scrub: true,
        onUpdate: (self) => {
          densityRef.current = 0.12 + self.progress * 0.88;
        },
      });

      return () => st.kill();
    },
    { scope: sectionRef, dependencies: [isLowEnd] }
  );

  // Crowd density simulation canvas (up to 260 dots, pointer-reactive repel, gold -> red)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (timeSec) => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);

      const d = densityRef.current;
      const spread = 1.15 - d * 0.62;
      const r = Math.round(233 + (225 - 233) * d);
      const g = Math.round(174 + (29 - 174) * d);
      const b = Math.round(69 + (72 - 69) * d);
      const fill = `rgba(${r}, ${g}, ${b}, 0.88)`;

      const pts = particlesRef.current;
      const ptr = pointerRef.current;

      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const targetX = (0.5 + (p.baseX - 0.5) * spread) * width;
        const targetY = (0.5 + (p.baseY - 0.5) * spread) * height;

        if (!isLowEnd) {
          const jitterX = Math.sin(timeSec * 1.4 + p.phase) * 3;
          const jitterY = Math.cos(timeSec * 1.2 + p.phase) * 3;

          if (ptr.active) {
            const dx = p.x * width - ptr.x;
            const dy = p.y * height - ptr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 1 && distSq < 6400) {
              const dist = Math.sqrt(distSq);
              const force = ((80 - dist) / 80) * 0.015;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          p.vx += ((targetX + jitterX) / width - p.x) * 0.06;
          p.vy += ((targetY + jitterY) / height - p.y) * 0.06;
          p.vx *= 0.82;
          p.vy *= 0.82;
          p.x += p.vx;
          p.y += p.vy;
        } else {
          p.x = targetX / width;
          p.y = targetY / height;
        }

        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, p.size, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      }
    };

    if (isLowEnd || !isVisible || isTabHidden) {
      drawFrame(0);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = 0;
    const loop = (now) => {
      drawFrame(now * 0.001);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isVisible, isTabHidden, isLowEnd]);

  const handlePointerMove = (e) => {
    if (isLowEnd || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  const challenges = [
    { icon: Users, title: t('s2.c1Title'), desc: t('s2.c1Desc') },
    { icon: Compass, title: t('s2.c2Title'), desc: t('s2.c2Desc') },
    { icon: LifeBuoy, title: t('s2.c3Title'), desc: t('s2.c3Desc') },
  ];

  return (
    <section
      ref={sectionRef}
      className="relative bg-[#1A0A0D] text-[#FFF7EA] py-16 sm:py-24 px-4 sm:px-6 border-y border-[#B8862E]/25 overflow-x-hidden"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left: Three factual challenge statements */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9AE45]">
              {t('s2.eyebrow')}
            </p>
            <h2 className="font-temple-display text-3xl sm:text-4xl text-[#FFF7EA] mt-1.5">
              {t('s2.title')}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#F3E6CC]/80 leading-relaxed max-w-xl">
              {t('s2.subtitle')}
            </p>
          </div>

          <div className="space-y-4">
            {challenges.map(({ icon: Icon, title, desc }, idx) => (
              <motion.div
                key={title}
                initial={isLowEnd ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: isLowEnd ? 0 : 0.45,
                  delay: isLowEnd ? 0 : idx * 0.08,
                  ease: 'easeOut',
                }}
                className="flex items-start gap-4 p-4 rounded-xl bg-[#5C0F1B]/35 border border-[#B8862E]/35"
              >
                <div className="w-10 h-10 rounded-lg bg-[#1A0A0D] border border-[#E9AE45]/45 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[#E9AE45]" />
                </div>
                <div>
                  <h3 className="font-temple-display text-lg text-[#FFF7EA]">{title}</h3>
                  <p className="text-sm text-[#F3E6CC]/80 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Right: Pointer-reactive density canvas */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-[#B8862E]/45 bg-[#120608] p-4 shadow-xl">
            <div className="flex items-center justify-between text-xs font-semibold mb-3">
              <span className="inline-flex items-center gap-1.5 text-[#E9AE45]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E9AE45]" />
                {t('s2.densityLow')}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#E11D48]">
                {t('s2.densityHigh')}
                <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
              </span>
            </div>

            <canvas
              ref={canvasRef}
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
              className="w-full h-[260px] sm:h-[320px] rounded-xl bg-[#1A0A0D]/90 touch-pan-y cursor-crosshair"
              aria-label={t('s2.densityHint')}
            />

            <p className="mt-3 text-center text-xs text-[#F3E6CC]/75">{t('s2.densityHint')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
