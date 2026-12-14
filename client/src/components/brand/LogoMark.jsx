import React from 'react';

/**
 * KumbhSahayak brand mark: sun disc, temple shikhara + ghat pillars,
 * arched doorway, saffron flag, and three Godavari waves.
 */
export default function LogoMark({ size = 40, className = '' }) {
  const height = Math.round(size * (214 / 200));

  return (
    <svg
      viewBox="0 0 200 214"
      fill="none"
      width={size}
      height={height}
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="100" cy="72" r="42" fill="#E9AE45" />
      <rect x="26" y="96" width="32" height="56" fill="#1B3B3A" />
      <rect x="142" y="96" width="32" height="56" fill="#1B3B3A" />
      <path d="M100 38 L140 100 V152 H60 V100 Z" fill="#1B3B3A" />
      <path d="M92 152 V128 a8 8 0 0 1 16 0 V152 Z" fill="#FFF7EA" />
      <path d="M100 38 V12" stroke="#C65F23" strokeWidth="2.5" />
      <path d="M100 12 L132 22 L100 31 Z" fill="#C65F23" />
      <g stroke="#C65F23" strokeWidth="9" strokeLinecap="round">
        <path d="M16 172 q21 -14 42 0 t42 0 t42 0 t40 -4" />
        <path d="M30 190 q18 -12 36 0 t36 0 t36 0 t30 -3" />
        <path d="M56 207 q16 -10 32 0 t32 0 t24 -2" />
      </g>
    </svg>
  );
}
