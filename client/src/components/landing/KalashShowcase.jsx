import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import kalashImg from '../../assets/kumbh/kalash-cutout.webp';
import useLowEnd from '../../hooks/useLowEnd';

const AMBIENT_PETALS = [
  { left: '16%', top: '26%', size: 6, dur: '9s', delay: '0s', drift: '10px', color: '#E9AE45' },
  { left: '82%', top: '28%', size: 5, dur: '11s', delay: '1.5s', drift: '-12px', color: '#C65F23' },
  { left: '22%', top: '62%', size: 5, dur: '10s', delay: '2.8s', drift: '14px', color: '#FFF7EA' },
  { left: '78%', top: '64%', size: 6, dur: '12s', delay: '0.9s', drift: '-10px', color: '#E9AE45' },
  { left: '50%', top: '14%', size: 4, dur: '10.5s', delay: '3.4s', drift: '8px', color: '#F7DF94' },
  { left: '34%', top: '76%', size: 5, dur: '11.5s', delay: '2.1s', drift: '-8px', color: '#C65F23' },
];

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * Interactive Purna Kalash showcase using the real cutout artwork:
 * - Soft glowing mandala halo behind the kalash
 * - Gentle breathing float & desktop 3D perspective tilt + specular sheen
 * - Tap/click sends a sacred Godavari ripple & marigold petal burst
 */
export default function KalashShowcase({ label = 'Sacred Purna Kalash' }) {
  const isLowEnd = useLowEnd();
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50, py: 45 });
  const [ripples, setRipples] = useState([]);

  const canTilt = useMemo(() => {
    if (isLowEnd || typeof window === 'undefined') return false;
    return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
  }, [isLowEnd]);

  const handlePointerMove = (e) => {
    if (!canTilt || e.pointerType !== 'mouse' || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - ny) * 10,
      ry: (nx - 0.5) * 12,
      px: Math.round(nx * 100),
      py: Math.round(ny * 100),
    });
  };

  const handlePointerLeave = () => {
    if (!canTilt) return;
    setTilt({ rx: 0, ry: 0, px: 50, py: 45 });
  };

  const triggerBlessingRipple = useCallback(() => {
    if (isLowEnd) return;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), id]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item !== id));
    }, 1100);
  }, [isLowEnd]);

  return (
    <div
      ref={stageRef}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={triggerBlessingRipple}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerBlessingRipple();
        }
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group relative w-full h-[340px] sm:h-[400px] lg:h-[430px] rounded-2xl overflow-hidden bg-[#1A0A0D] border-2 border-[#B8862E]/65 shadow-[0_20px_50px_rgba(26,10,13,0.34)] flex items-center justify-center cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]"
      style={{
        perspective: '900px',
        backgroundImage:
          'radial-gradient(circle at 50% 44%, rgba(233, 174, 69, 0.2) 0%, rgba(92, 15, 27, 0.72) 45%, rgba(26, 10, 13, 0.99) 82%)',
      }}
    >
      {/* Interactive cursor sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 opacity-0 group-hover:opacity-100"
        style={{
          background: `radial-gradient(220px circle at ${tilt.px}% ${tilt.py}%, rgba(255, 247, 234, 0.14), transparent 72%)`,
        }}
      />

      {/* Slow rotating sacred mandala halo */}
      <svg
        viewBox="0 0 360 360"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none absolute w-[300px] h-[300px] sm:w-[350px] sm:h-[350px] opacity-20 ${
          isLowEnd ? '' : 'temple-mandala-spin'
        }`}
      >
        <circle cx="180" cy="180" r="165" stroke="#E9AE45" strokeWidth="1" strokeDasharray="6 8" />
        <circle cx="180" cy="180" r="130" stroke="#E9AE45" strokeWidth="1.2" />
        <circle cx="180" cy="180" r="95" stroke="#F7DF94" strokeWidth="0.8" strokeDasharray="3 6" />
        {Array.from({ length: 12 }, (_, i) => i * 30).map((deg) => (
          <path
            key={deg}
            d="M180 22 Q196 90 180 158 Q164 90 180 22 Z"
            stroke="#E9AE45"
            strokeWidth="0.9"
            transform={`rotate(${deg} 180 180)`}
          />
        ))}
      </svg>

      {/* Ambient floating marigold particles */}
      {!isLowEnd && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {AMBIENT_PETALS.map((p, idx) => (
            <span
              key={idx}
              className="temple-ember absolute rounded-full"
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                boxShadow: `0 0 8px ${p.color}`,
                '--ember-dur': p.dur,
                '--ember-delay': p.delay,
                '--ember-drift': p.drift,
                '--ember-opacity': 0.42,
              }}
            />
          ))}
        </div>
      )}

      {/* Sacred water ripples & petal burst on click/tap */}
      <AnimatePresence>
        {ripples.map((id) => (
          <React.Fragment key={id}>
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.25, opacity: 0.85 }}
              animate={{ scale: 2.1, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.95, ease: 'easeOut' }}
              className="pointer-events-none absolute bottom-10 w-44 h-16 rounded-full border-2 border-[#E9AE45]/75 shadow-[0_0_24px_rgba(233,174,69,0.5)]"
            />
            {BURST_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <motion.span
                  key={`${id}-${deg}`}
                  aria-hidden="true"
                  initial={{ x: 0, y: 10, scale: 0.6, opacity: 0.95 }}
                  animate={{
                    x: Math.cos(rad) * 115,
                    y: Math.sin(rad) * 85 - 15,
                    scale: 0,
                    opacity: 0,
                  }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                  className="pointer-events-none absolute w-2.5 h-2.5 rounded-full bg-[#E9AE45]"
                  style={{ boxShadow: '0 0 8px #E9AE45' }}
                />
              );
            })}
          </React.Fragment>
        ))}
      </AnimatePresence>

      {/* Soft pedestal glow beneath flowers */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-7 w-52 sm:w-64 h-10 rounded-full blur-md opacity-70"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(233, 174, 69, 0.48) 0%, rgba(198, 95, 35, 0.2) 55%, transparent 80%)',
        }}
      />

      {/* Real Purna Kalash Cutout with gentle breathing float & 3D perspective tilt */}
      <motion.div
        animate={
          isLowEnd
            ? { rotateX: 0, rotateY: 0, y: 0 }
            : {
                rotateX: tilt.rx,
                rotateY: tilt.ry,
                y: [0, -6, 0],
              }
        }
        transition={
          isLowEnd
            ? { duration: 0 }
            : {
                rotateX: { type: 'spring', stiffness: 160, damping: 18 },
                rotateY: { type: 'spring', stiffness: 160, damping: 18 },
                y: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
              }
        }
        style={{ transformStyle: 'preserve-3d' }}
        className="relative z-10 flex items-center justify-center p-4 sm:p-6"
      >
        <img
          src={kalashImg}
          alt={label}
          width={740}
          height={740}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="w-60 h-60 sm:w-72 sm:h-72 lg:w-[320px] lg:h-[320px] object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,0.65)] transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </motion.div>
    </div>
  );
}
