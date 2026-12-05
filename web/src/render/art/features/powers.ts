/**
 * Power-up items on the road, served as 'pk:<kind>' (pk:shield, pk:grow, pk:turbo, pk:ramp).
 * Drawn with Pen, Y down. shield / grow float like stars: origin = CENTRE of the sticker.
 * turbo / ramp lie flat on the road: origin = the middle of the thing on the ground.
 */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

function hsv(h: number, s: number, v: number): number {
  const i = Math.floor(h * 6) % 6;
  const f = h * 6 - Math.floor(h * 6);
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
  return (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255);
}

/** Soap bubble with a rainbow rim and a golden star inside. */
function shield(p: Pen): void {
  p.c(0, 0, 40, 0xcdeeff, 0.8);
  if (!p.inkPass) {
    p.c(0, 0, 36, 0xeaf8ff, 0.35);
    for (let i = 0; i < 8; i++) {
      const a0 = (i * TAU) / 8 - 0.4;
      p.arc(0, 0, 36, a0, a0 + TAU / 8 + 0.04, hsv(i / 8, 0.5, 1), 4.5, 0.9);
    }
    p.glow(0, 0, 40, 0x9fe8ff, 0.18);
  }
  p.star(0, 2, 19, 8.5, 0xffd84a, 1);
  if (p.inkPass) return;
  p.star(0, 0, 11, 5, 0xfff3a8, 0.8);
  p.ell(-17, -19, 9, 5, 0xffffff, 0.8);
  p.dot(-26, -8, 2.6, 0xffffff, 0.8);
  p.dot(20, 22, 3, 0xffffff, 0.55);
}

/** Cute red-white mushroom with a smiling stem. */
function grow(p: Pen): void {
  p.rrect(-16, -2, 32, 38, 12, 0xfff1da);
  p.ell(0, -12, 42, 30, 0xf24a4a);
  if (p.inkPass) return;
  p.ell(-8, -26, 18, 7, 0xff8a8a, 0.55);
  p.c(-20, -10, 8, 0xffffff);
  p.c(10, -28, 7, 0xffffff);
  p.c(26, -8, 7, 0xffffff);
  p.c(-2, -14, 4.5, 0xffffff);
  p.ell(0, 14, 15, 5, 0xe6c9a0, 0.35);
  p.eyes(16, 18, 3.3);
  p.smile(0, 22, 7, 3);
  p.blush(21, 32, 4);
  p.star(34, -34, 8, 3.5, 0xffe14a);
}

/** Flat turbo pad: a dark plate with three chevrons lighting up one after another (frames 0..2). */
function turbo(p: Pen, c: ArtCtx): void {
  p.ell(0, 0, 64, 32, 0x2d2a4a);
  if (!p.inkPass) {
    p.glow(0, 0, 70, 0xffb030, 0.3);
    p.ell(0, 0, 57, 27, 0x403a68);
  }
  for (let i = 0; i < 3; i++) {
    const y = 14 - i * 14;
    const on = i === c.frame;
    const col = on ? 0xfff24a : 0xff9a2a;
    p.poly([-34, y + 5, 0, y - 9, 34, y + 5, 34, y + 13, 0, y - 1, -34, y + 13], col);
  }
}

/** Small wooden ramp seen from behind: striped slope with side rails and a hazard lip. */
function ramp(p: Pen): void {
  // Slope: near edge low (y = 18), far edge high (y = -44).
  p.poly([-52, 18, 52, 18, 44, -44, -44, -44], 0xe3a05a);
  p.poly([-52, 18, -44, -44, -38, -42, -42, 18], 0x8a5a36);
  p.poly([52, 18, 44, -44, 38, -42, 42, 18], 0x8a5a36);
  p.poly([-44, -44, 44, -44, 45, -54, -45, -54], 0xffd23f);
  if (p.inkPass) return;
  // Planks.
  for (let i = 1; i < 5; i++) {
    const y = 18 - i * 12.4;
    const k = i / 5;
    const hw = 52 - 8 * k - 5;
    p.line(-hw, y, hw, y, 0xb97a3e, 2.4, 0.9);
  }
  // Hazard stripes on the lip.
  for (let i = 0; i < 6; i++) p.poly([-43 + i * 14.5, -44, -36 + i * 14.5, -44, -37 + i * 14.5, -53, -44 + i * 14.5, -53], 0x3a2b4d, 0.9);
  p.ell(-8, -10, 20, 6, 0xffffff, 0.2);
}

export const POWERS_ART: ArtRegistry = {
  'pk:shield': { draw: shield },
  'pk:grow': { draw: grow },
  'pk:turbo': { draw: turbo, frames: 3, fps: 6 },
  'pk:ramp': { draw: ramp },
};
