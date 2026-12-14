# KumbhSahayak Landing & Entry Architecture (`client/`)

## 1. Structure Overview

- **Theme & Typography (`src/index.css`, `src/main.jsx`)**
  - Scoped `.theme-temple` tokens (`--t-night`, `--t-maroon`, `--t-kumkum`, `--t-marigold`, `--t-gold`, `--t-saffron`, `--t-parchment`, `--t-ink`, `--t-river`, `--t-teal`, `--t-logo-saffron`, `--t-sun`, `--t-cream`).
  - Self-hosted `@fontsource` fonts: `Mukta` (400/600/700), `Tiro Devanagari Marathi` (400), and `Yatra One` (400).
  - Under `html[lang="mr"] .theme-temple`, unlayered overrides switch display headings to `Tiro Devanagari Marathi` (`font-weight: 400`, `font-synthesis: none`, `line-height: 1.45`) and force `letter-spacing: normal` and `text-transform: none` so Devanagari conjuncts render cleanly.
- **Public Shell & Brand (`src/components/layout/PublicLayout.jsx`, `src/components/brand/`)**
  - `LogoMark.jsx` + `Logo.jsx` (`badge` and `plain` variants).
  - `LanguageToggle.jsx` (`मराठी | EN`) synced via `src/store/useLangStore.js` (`ks-lang` in `localStorage`) and `src/i18n/useT.js`.
  - Skip-to-content link (`#main-content`), sticky maroon/transparent navbar, mobile temple-scroll sheet, and project + optional image credits footer.
- **Splash & Hero (`src/components/landing/`)**
  - `SplashLoader.jsx`: ~5.85s brand logo draw + circular ripple reveal on first visit to `/` (`sessionStorage` key `ks-splash-seen`); exposes `useSplashDone()` (`src/hooks/useSplashDone.js`) so hero text waits until splash ends.
  - `ArchSlider.jsx`: Cusped Maratha/Hemadpanthi SVG `<clipPath>` photo slider with swaying toran, flickering base diyas, bottom-center circular reveal, touch drag, keyboard arrows, and 5 diya progress-ring indicators.
  - `HeroBackdrop.jsx`: Rotating 900px mandala, sun glow, 2-layer GSAP `ScrollTrigger` skyline parallax, and animated saffron wave transition.
- **Lazy Story Sections (`src/components/landing/sections/`)**
  - `S1WhatIsKumbh.jsx` (`#explore`): Heritage story, 4 tirtha chips, `12 years` ring counter, and `KalashShowcase.jsx` (cutout WebP with perspective tilt and blessing ripple).
  - `S2Challenge.jsx`: 3 challenge cards + pointer-reactive crowd-density canvas (`260` dots, gold → red on scroll).
  - `S3FiveLamps.jsx` (`#services`): 5 module diyas (desktop `ScrollTrigger` pin; mobile `IntersectionObserver` reveal).
  - `S4HowItWorks.jsx`: Self-drawing Godavari river SVG with riding diya + 4 density threshold lamps (`<2`, `2–3.5`, `3.5–5`, `>5 / m²`).
  - `S5LiveGhatStatus.jsx` (`#safety`): Polls `GET /api/zones/public/status` every 30s with loading skeleton and offline fallback.
  - `S6ThreeRoles.jsx`: 3 arch cards (`Pilgrim`, `Volunteer`, `Admin`) with role-aware CTAs.
  - `S7FinalCta.jsx`: Closing greeting and Login/Register/Live Status CTAs.
- **Pravesh Entry (`src/components/auth/PraveshShell.jsx`, `src/pages/auth/Login.jsx`, `Register.jsx`)**
  - Split-screen temple-door + gold double-bordered parchment card (dark command variant for `/admin/login`), `0.7s` non-blocking carved door-opening transition (`state.fromLanding`), password visibility toggle, inline validation, and focus management.
- **Performance Guards (`src/hooks/useLowEnd.js`, `src/App.jsx`, `vite.config.js`)**
  - `useLowEnd()` disables embers, lamp-light cursor, mandala rotation, and continuous canvas loops when `hardwareConcurrency <= 4`, `deviceMemory <= 4`, `saveData` is on, or `prefers-reduced-motion` is set.
  - `html.ks-tab-hidden` pauses CSS animations when the tab is hidden.
  - `vite.config.js` splits vendor chunks (`vendor-react`, `vendor-map`, `vendor-qr`, `vendor-motion`, `vendor-gsap`) and injects a preload link for the first hero image only (`goda-ghat`).

---

## 2. How to Add a Slide

1. Place the source image in `client/art-source/<name>.jpeg`.
2. Run the WebP optimizer:
   ```bash
   cd client && node scripts/optimize-images.mjs
   ```
   This creates `src/assets/kumbh/<name>-1600.webp` (capped under ~240 KB) and `<name>-800.webp`.
3. Import both WebP files in `src/assets/kumbh/index.js` and append an entry to `slides`:
   ```js
   {
     id: 'my-slide',
     src1600: mySlide1600,
     src800: mySlide800,
     width: 1600,
     height: 1067,
     focal: '50% 45%',
     credit: 'Photographer / Source (optional; renders in footer only when non-empty)',
     alt: 'Descriptive English alt text',
     title: { en: 'Title', mr: 'शीर्षक' },
     sub: { en: 'Subtitle', mr: 'उपशीर्षक' },
   }
   ```

---

## 3. How to Add a Language String

1. Add the flat key to **both** `client/src/i18n/en.js` and `client/src/i18n/mr.js`.
2. Use Marathi numerals (`०१२३४५६७८९`) in `mr.js` for dates/counts, avoid artificial letter-spacing (`html[lang="mr"]` resets tracking automatically), and keep headings in `Tiro Devanagari Marathi` / `Mukta`.
3. Consume with `const t = useT(); t('your.key')`. Any key missing in `mr.js` falls back to `en.js` with a dev console warning.

---

## 4. Regenerating Image & Brand Assets

```bash
cd client
node scripts/optimize-images.mjs       # Rebuilds src/assets/kumbh/*-800.webp & -1600.webp
node scripts/generate-brand-assets.mjs # Rebuilds public/og-image.{png,webp} and PWA PNG icons
```

---

## 5. Manual QA Checklist

- **Viewports**: Test `360px` (mobile), `768px` (tablet), and `1440px` (desktop) — confirm zero horizontal scroll and crisp arch framing.
- **Languages (`EN` / `MR`)**: Toggle `मराठी | EN` in navbar, mobile drawer, `Login`/`Register`, and dashboard headers; confirm `document.documentElement.lang`, `document.title`, and clean Devanagari conjuncts (`दिव्यत्वाचा`, `निश्चिंत`, `त्र्यंबकेश्वर`).
- **Auth States**:
  - Logged out at `/`: navbar shows `Login`, hero/S6/S7 point to `/login` & `/register` with the `0.7s` door transition.
  - Logged in at `/`: navbar & S6/S7 show `Open my dashboard` (`/visitor`, `/volunteer`, or `/admin`); visiting `/login` or `/register` redirects to the user's dashboard; visiting a wrong-role route goes to `/unauthorized` with `Open my dashboard`.
- **Splash & Reload**: First visit to `/` plays the ~5.8s `SplashLoader` (`Skip / वगळा` appears at 1s); reloading `/` skips it (`ks-splash-seen` in `sessionStorage`); refreshing `/login` does **not** replay the door transition.
- **Reduced Motion**: Enable `prefers-reduced-motion: reduce` — splash is skipped, hero reveals immediately, `ArchSlider` stops autoplay, and `S2`/`KalashShowcase`/mandala stay static.
- **Slow 3G Throttle**: First hero image (`goda-ghat`) preloads eagerly with self-hosted fonts; verify lazy sections reserve height without layout shift and `S5` handles offline/timeout cleanly.
- **Keyboard Only**: `Tab` from top hits `Skip to main content`, then logo, nav links, `LanguageToggle`, `Login`, `ArchSlider` (`ArrowLeft`/`ArrowRight` + diya indicators), and `S1`–`S7` actions with visible gold focus rings.
