#!/usr/bin/env node
// Prepares generated web assets for the Vite app.
//
//   ../assets/heroes/<id>/{back_N,front_N}.png  ->  public/heroes/<id>/{back_N,front_N}.webp
//   ../assets/heroes/<id>/meta.json             ->  public/heroes/<id>/meta.json (copied unchanged)
//   (all heroes)                                ->  public/heroes/index.json
//   (generated star icon)                       ->  public/icon.svg, public/favicon.svg
//                                                   public/icons/{icon-192,icon-512,maskable-512,apple-touch-icon}.png
//
// Usage:
//   node scripts/prepare-assets.mjs              always regenerate everything
//   node scripts/prepare-assets.mjs --if-missing skip when index.json and icon-512.png already exist

import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const WEB_DIR = resolve(SCRIPT_DIR, '..');
const SOURCE_DIR = resolve(WEB_DIR, '..', 'assets', 'heroes');
const PUBLIC_DIR = join(WEB_DIR, 'public');
const HEROES_OUT = join(PUBLIC_DIR, 'heroes');
const ICONS_OUT = join(PUBLIC_DIR, 'icons');
const INDEX_PATH = join(HEROES_OUT, 'index.json');
const ICON_512_PATH = join(ICONS_OUT, 'icon-512.png');

const WEBP_OPTIONS = { quality: 88, alphaQuality: 100, effort: 5 };
const FRAME_RE = /^(back|front)_\d+\.png$/;

// ---------------------------------------------------------------------------
// Star icon geometry and SVG
// ---------------------------------------------------------------------------

const STAR_POINTS = 5;
const STAR_INNER_RATIO = 0.5;
const CANVAS = 512;
const CENTER = CANVAS / 2;

const FILL_STOPS = [
  ['0', '#fff6c2'],
  ['0.45', '#ffd23f'],
  ['1', '#f0a800'],
];
const OUTLINE = '#3a2b4d';
const SKY_TOP = '#46acff';
const SKY_BOTTOM = '#d4f0ff';

// Returns the 10 vertices of a star with the given outer radius, shifted so the
// star's bounding box (not its circumcircle) is centred on the canvas. This keeps
// the visible shape optically centred, since a top-pointed star sits high otherwise.
function starGeometry(outerR) {
  const raw = [];
  for (let i = 0; i < STAR_POINTS * 2; i++) {
    const r = i % 2 === 0 ? outerR : outerR * STAR_INNER_RATIO;
    const a = -Math.PI / 2 + (i * Math.PI) / STAR_POINTS;
    raw.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const xs = raw.map(([x]) => x);
  const ys = raw.map(([, y]) => y);
  const dx = CENTER - (Math.min(...xs) + Math.max(...xs)) / 2;
  const dy = CENTER - (Math.min(...ys) + Math.max(...ys)) / 2;
  return {
    points: raw.map(([x, y]) => [x + dx, y + dy]),
    cx: dx,
    cy: dy,
    r: outerR,
  };
}

// Glossy star: gradient body, a white sheen clipped to the star, then a thick
// rounded outline on top. `id` keeps gradient/clip ids unique within a document.
function starMarkup({ outerR, strokeWidth, id }) {
  const { points, cx, cy, r } = starGeometry(outerR);
  const poly = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  const stops = FILL_STOPS.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  const sheenCx = (cx - 0.2 * r).toFixed(2);
  const sheenCy = (cy - 0.36 * r).toFixed(2);
  return `<defs>
    <linearGradient id="${id}-fill" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>
    <clipPath id="${id}-clip"><polygon points="${poly}" stroke-linejoin="round"/></clipPath>
  </defs>
  <polygon points="${poly}" fill="url(#${id}-fill)"/>
  <g clip-path="url(#${id}-clip)">
    <ellipse cx="${sheenCx}" cy="${sheenCy}" rx="${(0.42 * r).toFixed(2)}" ry="${(0.14 * r).toFixed(2)}"
      transform="rotate(-25 ${sheenCx} ${sheenCy})" fill="#ffffff" fill-opacity="0.6"/>
  </g>
  <polygon points="${poly}" fill="none" stroke="${OUTLINE}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`;
}

// App icon: rounded-square sky gradient with the star centred on it.
// `rounded: false` gives a full-bleed square for maskable / apple-touch icons.
function iconSvg({ rounded, outerR, strokeWidth }) {
  const rx = rounded ? 112 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS}" height="${CANVAS}" viewBox="0 0 ${CANVAS} ${CANVAS}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${SKY_TOP}"/>
      <stop offset="1" stop-color="${SKY_BOTTOM}"/>
    </linearGradient>
  </defs>
  <rect width="${CANVAS}" height="${CANVAS}" rx="${rx}" fill="url(#sky)"/>
  ${starMarkup({ outerR, strokeWidth, id: 'star' })}
</svg>
`;
}

// Standalone favicon: the star only, transparent background.
function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS}" height="${CANVAS}" viewBox="0 0 ${CANVAS} ${CANVAS}">
  ${starMarkup({ outerR: 228, strokeWidth: 36, id: 'star' })}
</svg>
`;
}

async function rasterize(sharp, svg, size, outPath, { opaque = false } = {}) {
  // SVG intrinsic size is 512px at 72 dpi, so density scales it to `size` px.
  let pipeline = sharp(Buffer.from(svg), { density: (72 * size) / CANVAS }).resize(size, size);
  // iOS shows transparent pixels as black, so the apple-touch icon is flattened.
  if (opaque) pipeline = pipeline.flatten({ background: SKY_BOTTOM });
  await pipeline.png({ compressionLevel: 9 }).toFile(outPath);
}

async function writeIcons(sharp) {
  await mkdir(ICONS_OUT, { recursive: true });

  const fullIcon = iconSvg({ rounded: true, outerR: 185, strokeWidth: 30 });
  // Maskable: star inside the ~80% safe zone, background full-bleed.
  const maskable = iconSvg({ rounded: false, outerR: 146, strokeWidth: 30 });
  // Apple: iOS applies its own corner mask, so supply a full-bleed square.
  const apple = iconSvg({ rounded: false, outerR: 185, strokeWidth: 30 });
  const favicon = faviconSvg();

  await writeFile(join(PUBLIC_DIR, 'icon.svg'), fullIcon, 'utf8');
  await writeFile(join(PUBLIC_DIR, 'favicon.svg'), favicon, 'utf8');

  await rasterize(sharp, fullIcon, 192, join(ICONS_OUT, 'icon-192.png'));
  await rasterize(sharp, fullIcon, 512, ICON_512_PATH);
  await rasterize(sharp, maskable, 512, join(ICONS_OUT, 'maskable-512.png'));
  await rasterize(sharp, apple, 180, join(ICONS_OUT, 'apple-touch-icon.png'), { opaque: true });

  return 6; // icon.svg, favicon.svg, and four PNGs
}

// ---------------------------------------------------------------------------
// Hero sprites
// ---------------------------------------------------------------------------

async function listHeroIds() {
  const entries = await readdir(SOURCE_DIR, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

async function convertHero(sharp, id) {
  const srcDir = join(SOURCE_DIR, id);
  const outDir = join(HEROES_OUT, id);
  await mkdir(outDir, { recursive: true });

  // *.import and other stray files are ignored: only back_N.png / front_N.png count.
  const frames = (await readdir(srcDir)).filter((name) => FRAME_RE.test(name)).sort();
  const counts = { back: 0, front: 0 };
  for (const name of frames) counts[FRAME_RE.exec(name)[1]]++;

  const sizes = await Promise.all(
    frames.map(async (name) => {
      const src = join(srcDir, name);
      const webp = await sharp(src).webp(WEBP_OPTIONS).toBuffer();
      await writeFile(join(outDir, name.replace(/\.png$/, '.webp')), webp);
      const pngBytes = (await stat(src)).size;
      return { pngBytes, webpBytes: webp.length };
    }),
  );

  await copyFile(join(srcDir, 'meta.json'), join(outDir, 'meta.json'));

  return {
    counts,
    files: sizes.length + 1, // + meta.json
    pngBytes: sizes.reduce((sum, s) => sum + s.pngBytes, 0),
    webpBytes: sizes.reduce((sum, s) => sum + s.webpBytes, 0),
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

async function main() {
  const ifMissing = process.argv.slice(2).includes('--if-missing');
  if (ifMissing && existsSync(INDEX_PATH) && existsSync(ICON_512_PATH)) {
    console.log('assets up to date');
    return;
  }

  const started = Date.now();
  const { default: sharp } = await import('sharp');

  const ids = await listHeroIds();
  if (ids.length === 0) throw new Error(`No hero folders found in ${SOURCE_DIR}`);

  await mkdir(HEROES_OUT, { recursive: true });
  const index = {};
  let files = 0;
  let pngBytes = 0;
  let webpBytes = 0;
  let frameCount = 0;

  for (const id of ids) {
    const result = await convertHero(sharp, id);
    index[id] = result.counts;
    files += result.files;
    pngBytes += result.pngBytes;
    webpBytes += result.webpBytes;
    frameCount += result.counts.back + result.counts.front;
  }

  await writeFile(INDEX_PATH, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
  files += 1; // index.json

  const iconFiles = await writeIcons(sharp);
  files += iconFiles;

  const saved = pngBytes > 0 ? (((pngBytes - webpBytes) / pngBytes) * 100).toFixed(1) : '0.0';
  console.log(`Heroes: ${ids.length} folders, ${frameCount} frames converted to WebP`);
  console.log(`Files written: ${files} (including index.json, icons, meta.json copies)`);
  console.log(`PNG total:  ${formatBytes(pngBytes)} (${pngBytes} bytes)`);
  console.log(`WebP total: ${formatBytes(webpBytes)} (${webpBytes} bytes), ${saved}% smaller`);
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error('prepare-assets failed:', err);
  process.exitCode = 1;
});
