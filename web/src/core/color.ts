/** Colours are plain 0xRRGGBB numbers everywhere (Pixi's native format). */

import { clamp01, lerp } from './math';

export const rgb = (c: number): [number, number, number] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

export const fromRgb = (r: number, g: number, b: number): number =>
  (Math.round(clamp01(r) * 255) << 16) | (Math.round(clamp01(g) * 255) << 8) | Math.round(clamp01(b) * 255);

/** Allocation-free: same arithmetic as lerping the 0..1 channels of rgb(a) and rgb(b). */
export function mix(a: number, b: number, t: number): number {
  const ar = ((a >> 16) & 255) / 255;
  const ag = ((a >> 8) & 255) / 255;
  const ab = (a & 255) / 255;
  const br = ((b >> 16) & 255) / 255;
  const bg = ((b >> 8) & 255) / 255;
  const bb = (b & 255) / 255;
  return fromRgb(lerp(ar, br, t), lerp(ag, bg, t), lerp(ab, bb, t));
}

/** Darken / lighten a colour by mixing it with black / white. */
export const darken = (c: number, k: number): number => mix(c, 0x000000, k);
export const lighten = (c: number, k: number): number => mix(c, 0xffffff, k);

export function hsv(h: number, s: number, v: number): number {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  let r: number;
  let g: number;
  let b: number;
  switch (((i % 6) + 6) % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    default: r = v; g = p; b = q; break;
  }
  return fromRgb(r, g, b);
}

export const css = (c: number, a = 1): string => {
  const [r, g, b] = rgb(c);
  return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
};
