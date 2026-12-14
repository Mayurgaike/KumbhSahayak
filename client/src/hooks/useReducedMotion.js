import { useReducedMotion as useMotionReducedMotion } from 'motion/react';

/**
 * Synchronous + reactive reduced-motion hook.
 *
 * Usage pattern across temple components (Motion, GSAP, CSS):
 *   const prefersReducedMotion = useReducedMotion();
 *   if (prefersReducedMotion) {
 *     // Skip SplashLoader immediately, omit entrance springs, or set GSAP duration to 0.
 *   }
 */
export function useReducedMotion() {
  const motionPref = useMotionReducedMotion();
  if (typeof motionPref === 'boolean') {
    return motionPref;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export default useReducedMotion;
