import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, '..');
const sourceDir = path.join(clientRoot, 'art-source');
const outDir = path.join(clientRoot, 'src', 'assets', 'kumbh');

const SIZES = [
  { suffix: '1600', width: 1600, quality: 72 },
  { suffix: '800', width: 800, quality: 70 },
];

async function run() {
  await fs.mkdir(outDir, { recursive: true });
  const files = (await fs.readdir(sourceDir))
    .filter((file) => /\.(jpe?g|png)$/i.test(file))
    .sort();

  for (const file of files) {
    const inputPath = path.join(sourceDir, file);
    const baseName = file.replace(/\.[^.]+$/, '');
    const srcStat = await fs.stat(inputPath);
    const meta = await sharp(inputPath).metadata();

    const outputs = [];
    for (const target of SIZES) {
      const outPath = path.join(outDir, `${baseName}-${target.suffix}.webp`);
      let quality = target.quality;
      let info;
      while (true) {
        info = await sharp(inputPath)
          .rotate()
          .resize({ width: target.width, withoutEnlargement: true })
          .webp({ quality, effort: 6 })
          .toFile(outPath);

        if (target.suffix !== '1600' || info.size <= 240 * 1024 || quality <= 50) {
          break;
        }
        quality -= 4;
      }

      outputs.push(
        `${target.suffix} (q${quality}): ${info.width}x${info.height} (${(info.size / 1024).toFixed(1)} KB)`
      );
    }

    console.log(
      `${file} | ${meta.width}x${meta.height} | ${(srcStat.size / 1024).toFixed(1)} KB -> ${outputs.join(' | ')}`
    );
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
