import React from 'react';
import LogoMark from './LogoMark';
import useLangStore from '../../store/useLangStore';

/**
 * Full brand lockup: LogoMark + wordmark + Nashik Simhastha subline.
 * - variant="badge": cream (#FFF7EA) rounded-arch plaque with thin gold ring (for dark surfaces)
 * - variant="plain": mark directly on light backgrounds
 */
export default function Logo({
  variant = 'plain',
  size = 'md',
  tone = 'auto',
  showSub = true,
  className = '',
  wordmarkClassName = '',
  subClassName = '',
}) {
  const lang = useLangStore((state) => state.lang);
  const isMarathi = lang === 'mr';

  const markSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 32;

  const resolvedTone =
    tone === 'auto' ? (variant === 'badge' ? 'light' : 'dark') : tone;

  const defaultWordmarkColor =
    resolvedTone === 'light'
      ? 'text-[#FFF7EA]'
      : resolvedTone === 'gold'
      ? 'text-accent-gold'
      : 'text-brand-maroon';

  const defaultSubColor =
    resolvedTone === 'light'
      ? 'text-[#F3E6CC]/75'
      : resolvedTone === 'gold'
      ? 'text-text-muted'
      : 'text-[#5C0F1B]/75';

  const textSize =
    size === 'sm'
      ? 'text-base sm:text-lg'
      : size === 'lg'
      ? 'text-xl sm:text-2xl'
      : 'text-lg sm:text-xl';

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {variant === 'badge' ? (
        <span
          className="inline-flex items-center justify-center rounded-t-full rounded-b-lg bg-[#FFF7EA] border border-[#B8862E] ring-1 ring-[#E9AE45]/45 shadow-sm shrink-0"
          style={{
            padding: size === 'sm' ? '4px 5px 3px' : '5px 7px 4px',
          }}
        >
          <LogoMark size={markSize} />
        </span>
      ) : (
        <LogoMark size={markSize} className="shrink-0" />
      )}

      <span className="flex flex-col leading-none">
        <span
          lang="en"
          className={`font-semibold tracking-normal ${textSize} ${defaultWordmarkColor} ${wordmarkClassName}`}
          style={{ fontFamily: '"Mukta", sans-serif' }}
        >
          KumbhSahayak
        </span>
        {showSub && (
          <span
            lang={isMarathi ? 'mr' : 'en'}
            className={`text-[10px] sm:text-[11px] mt-0.5 ${
              isMarathi ? 'tracking-normal' : 'uppercase tracking-[0.16em]'
            } ${defaultSubColor} ${subClassName}`}
            style={
              isMarathi
                ? {
                    fontFamily: '"Mukta", "Tiro Devanagari Marathi", sans-serif',
                    letterSpacing: 'normal',
                    textTransform: 'none',
                  }
                : undefined
            }
          >
            {isMarathi ? 'नाशिक सिंहस्थ २०२७–२८' : 'NASHIK SIMHASTHA 2027–28'}
          </span>
        )}
      </span>
    </span>
  );
}
