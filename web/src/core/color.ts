/** Colours are plain 0xRRGGBB numbers everywhere (Pixi's native format). */

import { clamp01, lerp } from './math';

export const rgb = (c: number): [number, number, number] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

export const fromRgb = (r: number, g: number, b: number): number =>
  (Math.round(clamp01(r) * 255) << 16) | (Math.round(clamp01(g) * 255) << 8) | Math.round(clamp01(b) * 255);

export function mix(a: number, b: number, t: number): number {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  return fromRgb(lerp(ar, br, t), lerp(ag, bg, t), lerp(ab, bb, t));
}

/** Godot's Color.darkened / lightened. */
export const darken = (c: number, k: number): number => mix(c, 0x000000, k);
export const lighten = (c: number, k: number): number => mix(c, 0xffffff, k);

export function hsv(h: number, s: number, v: number): number {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  const m = ((i % 6) + 6) % 6;
  const [r, g, b] = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q],
  ][m];
  return fromRgb(r, g, b);
}

export const css = (c: number, a = 1): string => {
  const [r, g, b] = rgb(c);
  return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
};
