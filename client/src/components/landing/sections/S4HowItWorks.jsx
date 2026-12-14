import React, { useRef, useState } from 'react';
import { Camera, Cpu, Gauge, Navigation, UserCheck } from 'lucide-react';
import { ScrollTrigger, useGSAP } from '../../../lib/gsapSetup';
import useT from '../../../i18n/useT';
import useReducedMotion from '../../../hooks/useReducedMotion';

const RIVER_PATH =
  'M 40 60 C 210 10, 320 110, 500 60 C 680 10, 790 110, 960 60';

export default function S4HowItWorks() {
  const t = useT();
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const pathRef = useRef(null);
  const [diyaPoint, setDiyaPoint] = useState({ x: 40, y: 60 });
  const [dashOffset, setDashOffset] = useState(0);
  const [pathLen, setPathLen] = useState(980);

  useGSAP(
    () => {
      if (!sectionRef.current || !pathRef.current) return undefined;
      const total = pathRef.current.getTotalLength();
      setPathLen(total);

      if (prefersReducedMotion) {
        setDashOffset(0);
        const endPt = pathRef.current.getPointAtLength(total * 0.5);
        setDiyaPoint({ x: endPt.x, y: endPt.y });
        return undefined;
      }

      setDashOffset(total);

      const st = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 78%',
        end: 'bottom 45%',
        scrub: 0.4,
        onUpdate: (self) => {
          if (!pathRef.current) return;
          const p = self.progress;
          setDashOffset(total * (1 - p));
          const pt = pathRef.current.getPointAtLength(total * p);
          setDiyaPoint({ x: pt.x, y: pt.y });
        },
      });

      return () => st.kill();
    },
    { scope: sectionRef, dependencies: [prefersReducedMotion] }
  );

  const nodes = [
    { icon: Camera, title: t('s4.n1Title'), desc: t('s4.n1Desc') },
    { icon: Cpu, title: t('s4.n2Title'), desc: t('s4.n2Desc') },
    { icon: Gauge, title: t('s4.n3Title'), desc: t('s4.n3Desc') },
    { icon: Navigation, title: t('s4.n4Title'), desc: t('s4.n4Desc') },
    { icon: UserCheck, title: t('s4.n5Title'), desc: t('s4.n5Desc') },
  ];

  const thresholds = [
    { label: t('s4.lvl1'), range: t('s4.lvl1Range'), color: '#3E8E5B' },
    { label: t('s4.lvl2'), range: t('s4.lvl2Range'), color: '#E8A317' },
    { label: t('s4.lvl3'), range: t('s4.lvl3Range'), color: '#E2711D' },
    { label: t('s4.lvl4'), range: t('s4.lvl4Range'), color: '#E11D48' },
  ];

  return (
    <section
      ref={sectionRef}
      className="bg-[#1A0A0D] text-[#FFF7EA] py-16 sm:py-24 px-4 sm:px-6 border-y border-[#B8862E]/25 overflow-x-hidden"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9AE45]">
            {t('s4.eyebrow')}
          </p>
          <h2 className="font-temple-display text-3xl sm:text-4xl text-[#FFF7EA] mt-1.5">
            {t('s4.title')}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#F3E6CC]/80 leading-relaxed">
            {t('s4.subtitle')}
          </p>
        </div>

        {/* Winding SVG Godavari river + riding diya */}
        <div className="mb-8">
          <svg
            viewBox="0 0 1000 120"
            className="w-full h-20 sm:h-28 overflow-visible"
            aria-hidden="true"
          >
            {/* Base river bed */}
            <path
              d={RIVER_PATH}
              fill="none"
              stroke="#1F4E5F"
              strokeOpacity="0.35"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {/* Self-drawing golden stream */}
            <path
              ref={pathRef}
              d={RIVER_PATH}
              fill="none"
              stroke="#E9AE45"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={pathLen}
              strokeDashoffset={dashOffset}
            />
            {/* Floating Diya riding along the river */}
            <g transform={`translate(${diyaPoint.x}, ${diyaPoint.y})`}>
              <circle r="16" fill="#E9AE45" fillOpacity="0.22" />
              <path d="M-9 2 H9 C7.5 7 4 9 0 9 C-4 9 -7.5 7 -9 2 Z" fill="#E9AE45" />
              <path d="M0 -11 C0 -11 4.5 -5 4.5 -1.5 C4.5 1 2.5 2.5 0 2.5 C-2.5 2.5 -4.5 1 -4.5 -1.5 C-4.5 -5 0 -11 0 -11 Z" fill="#FFF7EA" />
            </g>
          </svg>
        </div>

        {/* 5 Process Nodes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {nodes.map(({ icon: Icon, title, desc }, idx) => (
            <div
              key={title}
              className="rounded-xl p-4 bg-[#5C0F1B]/35 border border-[#B8862E]/35"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-[#1A0A0D] border border-[#E9AE45]/45 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-[#E9AE45]" />
                </div>
                <span className="text-xs font-mono text-[#E9AE45]/80">0{idx + 1}</span>
              </div>
              <h3 className="font-temple-display text-base text-[#FFF7EA]">{title}</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#F3E6CC]/75 leading-relaxed">
                {desc}
              </p>
            </div>
          ))}
        </div>

        {/* Four Alert-Level Lamps */}
        <div className="mt-12 rounded-2xl p-6 bg-[#120608] border border-[#B8862E]/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <h3 className="font-temple-display text-xl text-[#FFF7EA]">{t('s4.threshTitle')}</h3>
            <p className="text-xs text-[#F3E6CC]/70">{t('s4.threshNote')}</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {thresholds.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-[#1A0A0D] border border-[#B8862E]/25"
              >
                <span
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{
                    backgroundColor: item.color,
                    boxShadow: `0 0 12px ${item.color}`,
                  }}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-[#FFF7EA]">{item.label}</p>
                  <p className="text-xs font-mono text-[#F3E6CC]/75">{item.range}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
