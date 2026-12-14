import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, '..');
const publicDir = path.join(clientRoot, 'public');
const heroPhoto = path.join(clientRoot, 'src', 'assets', 'kumbh', 'goda-ghat-1600.webp');
const faviconSvg = path.join(publicDir, 'favicon.svg');

const ARCH_CLIP_SVG = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="440" height="530" viewBox="0 0 400 500">
  <path d="M18 492 L18 198 Q12 162, 42 146 Q36 112, 74 96 Q82 62, 128 58 Q160 32, 200 26 Q240 32, 272 58 Q318 62, 326 96 Q364 112, 358 146 Q388 162, 382 198 L382 492 Z" fill="white"/>
</svg>
`);

const OG_OVERLAY_SVG = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <defs>
    <radialGradient id="bgGlow" cx="72%" cy="42%" r="60%">
      <stop offset="0%" stop-color="#9E1B2E" stop-opacity="0.52"/>
      <stop offset="52%" stop-color="#5C0F1B" stop-opacity="0.78"/>
      <stop offset="100%" stop-color="#1A0A0D" stop-opacity="0.98"/>
    </radialGradient>
    <linearGradient id="goldBorder" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFF1B8"/>
      <stop offset="45%" stop-color="#E8A317"/>
      <stop offset="100%" stop-color="#B8862E"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bgGlow)"/>
  <rect x="20" y="20" width="1160" height="590" rx="18" stroke="#B8862E" stroke-opacity="0.45" stroke-width="2"/>

  <!-- Left Cream Arch Logo Plaque -->
  <rect x="76" y="106" width="118" height="128" rx="59" fill="#FFF7EA" stroke="#B8862E" stroke-width="3"/>
  <g transform="translate(94 123) scale(0.41)">
    <circle cx="100" cy="72" r="42" fill="#E9AE45"/>
    <rect x="26" y="96" width="32" height="56" fill="#1B3B3A"/>
    <rect x="142" y="96" width="32" height="56" fill="#1B3B3A"/>
    <path d="M100 38 L140 100 V152 H60 V100 Z" fill="#1B3B3A"/>
    <path d="M92 152 V128 a8 8 0 0 1 16 0 V152 Z" fill="#FFF7EA"/>
    <path d="M100 38 V12" stroke="#C65F23" stroke-width="2.5"/>
    <path d="M100 12 L132 22 L100 31 Z" fill="#C65F23"/>
    <g stroke="#C65F23" stroke-width="9" stroke-linecap="round">
      <path d="M16 172 q21 -14 42 0 t42 0 t42 0 t40 -4"/>
      <path d="M30 190 q18 -12 36 0 t36 0 t36 0 t30 -3"/>
      <path d="M56 207 q16 -10 32 0 t32 0 t24 -2"/>
    </g>
  </g>

  <!-- Title & Tagline -->
  <text x="76" y="308" fill="#FFF7EA" font-family="sans-serif" font-weight="700" font-size="60">KumbhSahayak</text>
  <text x="76" y="354" fill="#E9AE45" font-family="sans-serif" font-weight="600" font-size="24" letter-spacing="4">NASHIK SIMHASTHA 2027-28</text>
  <text x="76" y="418" fill="#F3E6CC" font-family="sans-serif" font-size="25">Experience the divine. Travel with confidence.</text>
  <rect x="76" y="468" width="280" height="44" rx="22" fill="#5C0F1B" stroke="#B8862E" stroke-width="1.5"/>
  <text x="216" y="497" text-anchor="middle" fill="#FFF7EA" font-family="sans-serif" font-weight="600" font-size="18">Faith  •  Safety  •  Service</text>

  <!-- Right Arch Border Outline -->
  <g transform="translate(700 48) scale(1.1 1.06)">
    <path d="M18 492 L18 198 Q12 162, 42 146 Q36 112, 74 96 Q82 62, 128 58 Q160 32, 200 26 Q240 32, 272 58 Q318 62, 326 96 Q364 112, 358 146 Q388 162, 382 198 L382 492 Z"
      stroke="url(#goldBorder)" stroke-width="4" fill="none"/>
  </g>
</svg>
`);

async function run() {
  // 1. Generate PWA icons from favicon.svg
  const iconTargets = [
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'icon-192.png', size: 192 },
    { name: 'icon-512.png', size: 512 },
  ];

  for (const target of iconTargets) {
    await sharp(faviconSvg)
      .resize(target.size, target.size)
      .png({ compressionLevel: 9 })
      .toFile(path.join(publicDir, target.name));
  }

  // 2. Prepare arch-clipped hero photo (440x530)
  const archMask = await sharp(ARCH_CLIP_SVG).resize(440, 530).png().toBuffer();
  const clippedArchPhoto = await sharp(heroPhoto)
    .resize(440, 530, { fit: 'cover', position: 'centre' })
    .composite([{ input: archMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  // 3. Composite 1200x630 OG image
  const ogBase = sharp({
    create: {
      width: 1200,
      height: 630,
      channels: 4,
      background: { r: 26, g: 10, b: 13, alpha: 1 },
    },
  }).composite([
    { input: OG_OVERLAY_SVG, top: 0, left: 0 },
    { input: clippedArchPhoto, top: 48, left: 700 },
    { input: OG_OVERLAY_SVG, top: 0, left: 0, blend: 'over' },
  ]);

  // Note: put arch photo BEHIND the gold border outline by rendering backdrop -> photo -> border
  const backdrop = await sharp({
    create: {
      width: 1200,
      height: 630,
      channels: 4,
      background: { r: 26, g: 10, b: 13, alpha: 1 },
    },
  })
    .composite([
      { input: OG_OVERLAY_SVG, top: 0, left: 0 },
      { input: clippedArchPhoto, top: 48, left: 700 },
    ])
    .png()
    .toBuffer();

  await sharp(backdrop)
    .composite([
      {
        input: Buffer.from(`
          <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
            <g transform="translate(700 48) scale(1.1 1.06)">
              <path d="M18 492 L18 198 Q12 162, 42 146 Q36 112, 74 96 Q82 62, 128 58 Q160 32, 200 26 Q240 32, 272 58 Q318 62, 326 96 Q364 112, 358 146 Q388 162, 382 198 L382 492 Z"
                stroke="#E8A317" stroke-width="4" fill="none"/>
            </g>
          </svg>
        `),
        top: 0,
        left: 0,
      },
    ])
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'og-image.png'));

  await sharp(path.join(publicDir, 'og-image.png'))
    .webp({ quality: 82 })
    .toFile(path.join(publicDir, 'og-image.webp'));

  // Avoid unused warning if ogBase wasn't saved
  void ogBase;
  console.log('Generated OG images and PWA icons in client/public/');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
