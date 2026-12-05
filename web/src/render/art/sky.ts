/** Sky stickers and collectible stars. Origin = CENTRE of the sticker. */

import { STAR_R } from '../../config/constants';
import { TAU } from '../../core/math';
import { EYE, type Pen } from './Pen';
import type { ArtRegistry } from './types';

function hsv(h: number, s: number, v: number): number {
  const i = Math.floor(h * 6) % 6;
  const f = h * 6 - Math.floor(h * 6);
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
  return (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255);
}

function rrectPts(x: number, y: number, w: number, h: number, r: number): number[] {
  const pts: number[] = [];
  const corners: [number, number, number][] = [
    [x + w - r, y + r, -Math.PI / 2],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, Math.PI / 2],
    [x + r, y + r, Math.PI],
  ];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= 5; i++) {
      const a = a0 + (Math.PI / 2) * (i / 5);
      pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
  }
  return pts;
}

function sun(p: Pen): void {
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const sx = -dy * 9;
    const sy = dx * 9;
    p.poly([dx * 44 + sx, dy * 44 + sy, dx * 62, dy * 62, dx * 44 - sx, dy * 44 - sy], 0xffc93a);
  }
  p.c(0, 0, 42, 0xffd84a);
  p.c(0, 4, 36, 0xffe470);
  p.c(-16, -18, 9, 0xffffff, 0.55);
  if (p.inkPass) return;
  p.oval(8, 22, 26, 8, 0xe89a10, 0.16);
  p.dot(-24, -8, 3, 0xffffff, 0.4);
  p.arc(-13, -2, 6, Math.PI + 0.4, TAU - 0.4, EYE, 3.5);
  p.arc(13, -2, 6, Math.PI + 0.4, TAU - 0.4, EYE, 3.5);
  p.smile(0, 6, 12, 3.5);
  p.blush(10, 24, 6);
}

function moon(p: Pen): void {
  p.c(0, 0, 36, 0xffe9a6);
  p.c(2, 3, 31, 0xfff4cc);
  p.poly([-35, -10, -25, -32, -4, -45, 20, -47, 40, -39, 55, -20, 60, 0, 50, -8, 36, -23, 30, -14], 0x7b83f2);
  p.cap(-34, -11, 31, -16, 6, 0xfffaf0);
  p.c(60, 4, 8, 0xfffaf0);
  if (p.inkPass) return;
  p.dot(-6, -28, 3, 0xffffff, 0.8);
  p.dot(18, -36, 2.6, 0xffffff, 0.8);
  p.dot(40, -26, 2.2, 0xffffff, 0.8);
  p.dot(18, 16, 5, 0xf3dd96);
  p.dot(-20, 14, 3.5, 0xf3dd96);
  p.dot(24, 2, 2.5, 0xf3dd96);
  p.oval(10, 24, 22, 6, 0xc9a640, 0.14);
  p.arc(-12, 0, 6, 0.35, Math.PI - 0.35, EYE, 3.2);
  p.arc(12, 0, 6, 0.35, Math.PI - 0.35, EYE, 3.2);
  p.arc(0, 10, 7, 0.45, Math.PI - 0.45, EYE, 3);
  p.dot(-22, 10, 5, 0xff8099, 0.4);
  p.dot(22, 10, 5, 0xff8099, 0.4);
  p.dot(-22, -22, 4, 0xffffff, 0.4);
}

function cloud(p: Pen): void {
  p.c(-38, 8, 22, 0xffffff);
  p.c(-12, -6, 30, 0xffffff);
  p.c(22, -2, 26, 0xffffff);
  p.c(46, 10, 18, 0xffffff);
  p.rrect(-58, 4, 120, 26, 13, 0xffffff);
  if (p.inkPass) return;
  p.fill(rrectPts(-54, 18, 112, 12, 6), 0xe2efff);
  p.dot(-20, -18, 8, 0xffffff, 0.9);
  p.oval(-24, -22, 10, 5, 0xffffff, 0.5);
}

function starFace(p: Pen, r: number): void {
  const e = r * 0.1;
  for (const sx of [-1, 1]) {
    const x = r * 0.19 * sx;
    const y = -r * 0.02;
    p.dot(x, y, e, EYE);
    p.dot(x - e * 0.35, y - e * 0.35, e * 0.4, 0xffffff);
  }
  p.arc(0, r * 0.1, r * 0.12, 0.3, Math.PI - 0.3, EYE, Math.max(1, r * 0.055));
  p.dot(-r * 0.36, r * 0.12, r * 0.08, 0xff7388, 0.5);
  p.dot(r * 0.36, r * 0.12, r * 0.08, 0xff7388, 0.5);
}

function star(p: Pen, r: number, face: boolean): void {
  p.star(0, 0, r, 0.56, 0xffb21f);
  p.star(0, -r * 0.06, r * 0.8, 0.56, 0xffde45);
  if (p.inkPass) return;
  // soft lower shade, glossy highlight
  p.oval(r * 0.18, r * 0.42, r * 0.38, r * 0.14, 0xe07a00, 0.16);
  p.star(-r * 0.22, -r * 0.3 - r * 0.06, r * 0.3, 0.56, 0xffffff, 0.55);
  p.oval(-r * 0.36, -r * 0.1, r * 0.1, r * 0.2, 0xffffff, 0.4);
  p.dot(-r * 0.05, -r * 0.5, r * 0.05, 0xffffff, 0.5);
  if (face) starFace(p, r);
}

function rainbow(p: Pen, r: number): void {
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    p.c(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3, r * 0.12, hsv(i / 6, 0.6, 1));
  }
  p.star(0, 0, r, 0.56, hsv(0, 0.72, 1));
  p.star(0, 0, r * 0.74, 0.56, hsv(0.33, 0.6, 1));
  p.star(0, 0, r * 0.46, 0.56, hsv(0.66, 0.45, 1));
  if (p.inkPass) return;
  p.star(-r * 0.22, -r * 0.34, r * 0.22, 0.56, 0xffffff, 0.45);
  p.oval(-r * 0.4, -r * 0.1, r * 0.07, r * 0.16, 0xffffff, 0.35);
  starFace(p, r);
}

export const SKY_ART: ArtRegistry = {
  sun: { ink: 3.5, draw: (p) => sun(p) },
  moon: { ink: 3.5, draw: (p) => moon(p) },
  cloud: { ink: 3, draw: (p) => cloud(p) },
  star: { ink: 4.2, draw: (p) => star(p, STAR_R, true) },
  star_small: { ink: 4.2, draw: (p) => star(p, 26, true) },
  rainbow: { ink: 4.2, draw: (p) => rainbow(p, STAR_R * 1.18) },
};
