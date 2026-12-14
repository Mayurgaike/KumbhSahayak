import { create } from 'zustand';

export const SPLASH_SEEN_KEY = 'ks-splash-seen';

export function shouldPlaySplashOnBoot() {
  if (typeof window === 'undefined') return false;
  const isInitialHome = window.location.pathname === '/';
  let alreadySeen = false;
  try {
    alreadySeen = sessionStorage.getItem(SPLASH_SEEN_KEY) === '1';
  } catch {
    alreadySeen = false;
  }
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return isInitialHome && !alreadySeen && !reducedMotion;
}

const useSplashStore = create((set) => ({
  splashDone: !shouldPlaySplashOnBoot(),
  markSplashDone: () => set({ splashDone: true }),
}));

/**
 * Tiny flag hook indicating whether the intro splash has finished (or been skipped).
 * Hero masked line reveals wait on this flag so entrance animations start right after the splash.
 */
export function useSplashDone() {
  return useSplashStore((state) => state.splashDone);
}

export function markSplashDone() {
  useSplashStore.getState().markSplashDone();
}

export default useSplashDone;
