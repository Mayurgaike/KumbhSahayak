import React, { useId } from 'react';

/**
 * Sacred Kalash (pot with mango leaves and coconut) SVG icon.
 * Used in the navbar wordmark, footer, and unauthorized page.
 */
export function KalashIcon({ className = 'w-7 h-7', strokeColor = '#E8A317' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Mango leaves */}
      <path
        d="M22 25C16 20 12 14 14 10C19 11 24 16 27 23"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M42 25C48 20 52 14 50 10C45 11 40 16 37 23"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19 27C12 25 8 21 9 17C14 17 19 20 23 25"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M45 27C52 25 56 21 55 17C50 17 45 20 41 25"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Coconut */}
      <path
        d="M25 24C25 17.5 28 13 32 13C36 13 39 17.5 39 24"
        stroke={strokeColor}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M32 13V9"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Kalash rim and neck */}
      <path
        d="M21 25H43C44.5 25 45 27.5 42 29H22C19 27.5 19.5 25 21 25Z"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Kalash pot body */}
      <path
        d="M23 29C17 34 15 41 18 48C20.5 53.5 26 56 32 56C38 56 43.5 53.5 46 48C49 41 47 34 41 29"
        stroke={strokeColor}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Pot base */}
      <path
        d="M24 56H40"
        stroke={strokeColor}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Sacred bindi / tilak detail */}
      <circle cx="32" cy="41" r="2.2" fill={strokeColor} />
    </svg>
  );
}

/**
 * Small reusable Warli / rangoli geometric repeating border drawn as inline SVG.
 */
export function RangoliBorder({ className = 'w-full h-3', accent = '#E8A317', fill = '#9E1B2E' }) {
  const rawId = useId();
  const patternId = `rangoli-${rawId.replace(/:/g, '')}`;

  return (
    <svg
      className={className}
      width="100%"
      height="12"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id={patternId} width="36" height="12" patternUnits="userSpaceOnUse">
          <path
            d="M0 6L6 1.5L12 6L6 10.5Z"
            stroke={accent}
            strokeWidth="1.1"
            fill={fill}
            fillOpacity="0.8"
          />
          <circle cx="6" cy="6" r="1.1" fill="#F3E6CC" />
          <path d="M12 6H24" stroke="#B8862E" strokeWidth="0.9" strokeDasharray="2 2" />
          <path d="M18 2.2L21.8 6L18 9.8L14.2 6Z" fill={accent} fillOpacity="0.9" />
          <path
            d="M24 6L30 1.5L36 6L30 10.5Z"
            stroke={accent}
            strokeWidth="1.1"
            fill={fill}
            fillOpacity="0.8"
          />
          <circle cx="30" cy="6" r="1.1" fill="#F3E6CC" />
        </pattern>
      </defs>
      <rect width="100%" height="12" fill={`url(#${patternId})`} />
    </svg>
  );
}
