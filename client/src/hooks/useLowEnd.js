import { useMemo } from 'react';
import useReducedMotion from './useReducedMotion';

/**
 * Unified low-end / constrained-network / reduced-motion check.
 * Disables heavy particles, pointer lamp-light, mandala rotation, and continuous canvas loops.
 */
export function useLowEnd() {
  const prefersReducedMotion = useReducedMotion();

  return useMemo(() => {
    if (prefersReducedMotion) return true;
    if (typeof navigator === 'undefined') return false;

    const lowCores =
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4;
    const lowRam =
      typeof navigator.deviceMemory === 'number' &&
      navigator.deviceMemory <= 4;
    const saveData = Boolean(navigator.connection?.saveData);

    return lowCores || lowRam || saveData;
  }, [prefersReducedMotion]);
}

export default useLowEnd;
