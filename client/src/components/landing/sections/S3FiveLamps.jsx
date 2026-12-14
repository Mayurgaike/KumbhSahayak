import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Map, QrCode, ShieldAlert, Users } from 'lucide-react';
import { gsap, ScrollTrigger, useGSAP } from '../../../lib/gsapSetup';
import useT from '../../../i18n/useT';
import useReducedMotion from '../../../hooks/useReducedMotion';

function DiyaLampIcon({ lit }) {
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" fill="none" aria-hidden="true">
      <path
        d="M18 4C18 4 23 10.5 23 14C23 16.8 20.8 19 18 19C15.2 19 13 16.8 13 14C13 10.5 18 4 18 4Z"
        fill={lit ? '#E9AE45' : '#6F5840'}
        fillOpacity={lit ? 1 : 0.35}
      />
      {lit && (
        <path
          d="M18 8.5C18 8.5 20.5 12 20.5 14.3C20.5 15.8 19.4 17 18 17C16.6 17 15.5 15.8 15.5 14.3C15.5 12 18 8.5 18 8.5Z"
          fill="#FFF7EA"
        />
      )}
      <path
        d="M6 21.5H30C28.4 26.8 24 29.5 18 29.5C12 29.5 7.6 26.8 6 21.5Z"
        fill={lit ? '#B8862E' : '#8C755C'}
      />
    </svg>
  );
}

export default function S3FiveLamps() {
  const t = useT();
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const [litCount, setLitCount] = useState(5);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useGSAP(
    () => {
      if (prefersReducedMotion || !sectionRef.current) {
        setLitCount(5);
        return undefined;
      }

      const mm = gsap.matchMedia();

      // Desktop (>=1024px): pinned section lighting the 5 diyas sequentially on scroll
      mm.add('(min-width: 1024px)', () => {
        setIsDesktop(true);
        setLitCount(1);
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: 'top top',
          end: '+=1100',
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => {
            const count = Math.min(5, Math.max(1, Math.ceil(self.progress * 5)));
            setLitCount(count);
          },
        });
      });

      // Mobile / tablet (<1024px): all 5 lamps lit cleanly; card motion uses native IntersectionObserver below
      mm.add('(max-width: 1023px)', () => {
        setIsDesktop(false);
        setLitCount(5);
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [prefersReducedMotion] }
  );

  const modules = [
    { icon: Camera, title: t('s3.m1Title'), desc: t('s3.m1Desc'), live: true },
    { icon: QrCode, title: t('s3.m2Title'), desc: t('s3.m2Desc'), live: true },
    { icon: ShieldAlert, title: t('s3.m3Title'), desc: t('s3.m3Desc'), live: true },
    { icon: Map, title: t('s3.m4Title'), desc: t('s3.m4Desc'), live: true },
    { icon: Users, title: t('s3.m5Title'), desc: t('s3.m5Desc'), live: true },
  ];

  return (
    <section
      id="services"
      ref={sectionRef}
      className="temple-parchment py-16 sm:py-24 px-4 sm:px-6 overflow-x-hidden"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9E1B2E]">
            {t('s3.eyebrow')}
          </p>
          <h2 className="font-temple-display text-3xl sm:text-4xl text-[#5C0F1B] mt-1.5">
            {t('s3.title')}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#2A1810]/85 leading-relaxed">
            {t('s3.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {modules.map(({ icon: Icon, title, desc, live }, idx) => {
            const isLit = idx < litCount;
            const animateMobileCard = !prefersReducedMotion && !isDesktop;

            return (
              <motion.article
                key={title}
                initial={animateMobileCard ? { opacity: 0, y: 18 } : false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: animateMobileCard ? 0.4 : 0,
                  delay: animateMobileCard ? Math.min(idx * 0.06, 0.24) : 0,
                  ease: 'easeOut',
                }}
                className={`rounded-2xl p-5 border-2 transition-all duration-300 flex flex-col justify-between ${
                  isLit
                    ? 'bg-[#FFF7EA] border-[#E8A317] shadow-[0_12px_28px_rgba(232,163,23,0.18)]'
                    : 'bg-white/45 border-[#B8862E]/30 opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <DiyaLampIcon lit={isLit} />
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        live
                          ? 'bg-[#3E8E5B]/15 text-[#225C39] border-[#3E8E5B]/35'
                          : 'bg-[#E8A317]/15 text-[#7A530D] border-[#E8A317]/40'
                      }`}
                    >
                      {live ? t('s3.statusLive') : t('s3.statusSoon')}
                    </span>
                  </div>

                  <div className="w-10 h-10 rounded-lg bg-[#5C0F1B]/10 text-[#5C0F1B] flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>

                  <h3 className="font-temple-display text-lg text-[#5C0F1B] leading-snug">
                    {title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#2A1810]/85 leading-relaxed">
                    {desc}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
