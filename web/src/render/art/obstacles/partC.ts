/**
 * Road obstacles, part C: crab, tumbleweed, treasure chest, wrapped candy, plus their flyer twins.
 * Origin = ground contact point.
 */

import { TAU } from '../../../core/math';
import { arcPts, EYE, type Pen } from '../Pen';
import type { ArtCtx, ArtEntry, ArtFn, ArtRegistry } from '../types';

const PI = Math.PI;
const INK_W = 3.6;
const WHITE = 0xffffff;

function darken(c: number, a: number): number {
  const k = 1 - a;
  return (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
}

// --- crab ----------------------------------------------------------------------------------
function claw(p: Pen, x: number, y: number, s: number): void {
  const red = 0xf0483e;
  p.c(x, y, 11 * s, red);
  p.c(x - 6 * s, y - 10 * s, 5.5 * s, red);
  p.c(x + 6 * s, y - 10 * s, 5.5 * s, red);
  if (p.inkPass) return;
  p.fill([x - 1.5 * s, y - 16 * s, x + 1.5 * s, y - 16 * s, x, y - 6 * s], 0x7a1e24);
  p.oval(x - 4 * s, y - 3 * s, 4 * s, 2.4 * s, WHITE, 0.5);
}

function crab(p: Pen, frame: number): void {
  const red = 0xf0483e;
  const f = frame === 0 ? 1 : -1;
  // legs (alternate lift)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const lift = (i + (sx > 0 ? 1 : 0)) % 2 === (f > 0 ? 0 : 1) ? 4 : 0;
      const bx = sx * (14 + i * 9);
      p.line(bx * 0.7, -16, bx + sx * 6, -4 - lift, 0xd23a32, 4.5);
    }
  }
  // arms to claws; claws alternate high / low
  const lY = f > 0 ? -50 : -42;
  const rY = f > 0 ? -42 : -50;
  p.line(-24, -26, -35, lY + 8, red, 6);
  p.line(24, -26, 35, rY + 8, red, 6);
  claw(p, -35, lY, 1);
  claw(p, 35, rY, 1);
  // eye stalks
  p.line(-9, -38, -10, -50, 0xf0483e, 5);
  p.line(9, -38, 10, -50, 0xf0483e, 5);
  p.ell(0, -24, 31, 19, red);
  p.c(-10, -53, 7, WHITE);
  p.c(10, -53, 7, WHITE);
  if (p.inkPass) return;
  for (const sx of [-1, 1]) {
    p.dot(sx * 10 + 0.8, -52.5, 3.6, EYE);
    p.dot(sx * 10 - 0.4, -54.2, 1.3, WHITE);
  }
  p.oval(-8, -34, 14, 4.5, WHITE, 0.4);
  p.oval(8, -13, 24, 4.5, 0x7a1e24, 0.2);
  p.arc(0, -26, 8, 0.35, PI - 0.35, EYE, 2.2, 0.9);
  p.dot(-18, -23, 4, 0xff9aa8, 0.6);
  p.dot(18, -23, 4, 0xff9aa8, 0.6);
}

// --- tumbleweed ------------------------------------------------------------------------------
const TUMBLE = arcPts(0, -26, 27.5, 27.5, 0, TAU, 28, 0.88);

function tumbleweed(p: Pen): void {
  p.poly(TUMBLE, 0xcfa65e);
  if (p.inkPass) return;
  const twig = 0x8a6430;
  const cx = 0;
  const cy = -26;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3;
    const r = 8 + (i % 4) * 5;
    const pts: number[] = [];
    for (let j = 0; j <= 10; j++) {
      const t = a + (j / 10) * (PI * 1.1);
      pts.push(cx + Math.cos(t) * r * 1.1, cy + Math.sin(t) * r * 0.95);
    }
    p.stroke(pts, i % 2 ? twig : 0xb08040, 2.2, 0.85);
  }
  p.stroke([-22, -20, -4, -36, 14, -14, 24, -30], twig, 1.8, 0.8);
  p.stroke([-18, -36, 4, -20, 22, -40], 0xe9cf8a, 2, 0.8);
  p.oval(-8, -40, 11, 4.5, WHITE, 0.35);
  // friendly little face
  p.dot(-6, -28, 3.6, WHITE);
  p.dot(8, -28, 3.6, WHITE);
  p.dot(-5.6, -27.6, 2, EYE);
  p.dot(8.4, -27.6, 2, EYE);
  p.arc(1, -22, 5, 0.4, PI - 0.4, EYE, 2, 0.9);
  p.dot(-12, -22, 2.6, 0xff8090, 0.45);
  p.dot(14, -22, 2.6, 0xff8090, 0.45);
}

// --- chest ---------------------------------------------------------------------------------
function coin(p: Pen, x: number, y: number, r: number): void {
  p.c(x, y, r, 0xffd23f);
  if (p.inkPass) return;
  p.dot(x, y, r * 0.55, 0xffe98a);
  p.dot(x - r * 0.3, y - r * 0.3, r * 0.2, WHITE, 0.8);
}

function chest(p: Pen): void {
  const wood = 0xa8703f;
  const gold = 0xffc93a;
  // spilled coins on the ground
  coin(p, 44, -5, 6);
  coin(p, 53, -4, 5.5);
  p.rrect(-38, -32, 76, 32, 5, wood);
  // dark gap with coin pile
  p.rrect(-34, -38, 68, 9, 3, 0x3a2418);
  for (const [x, y, r] of [
    [-22, -35, 6],
    [-10, -38, 6.5],
    [4, -36, 6],
    [18, -38, 6.5],
    [26, -34, 5.5],
  ] as const)
    coin(p, x, y, r);
  // lid
  p.poly([...arcPts(0, -40, 38, 20, PI, TAU, 14), 38, -38, -38, -38], wood);
  p.rect(-26, -58, 10, 28, gold);
  p.rect(16, -58, 10, 28, gold);
  p.rrect(-9, -47, 18, 17, 4, gold);
  if (p.inkPass) return;
  p.dot(0, -41, 2.6, 0x7a4a14);
  p.rect(-1, -41, 2, 6, 0x7a4a14);
  for (const x of [-26, 16]) {
    p.dot(x + 5, -53, 1.5, 0xfff3a0);
    p.dot(x + 5, -36, 1.5, 0xfff3a0);
  }
  p.stroke([-30, -26, 30, -26], 0x7f5030, 2, 0.8);
  p.stroke([-30, -14, 30, -14], 0x7f5030, 2, 0.8);
  p.rect(-26, -30, 10, 3, 0xfff3a0, 0.0);
  p.oval(-14, -52, 10, 3.5, WHITE, 0.4);
  p.rect(26, -32, 12, 32, 0x2a2140, 0.14);
  p.oval(0, -3, 34, 3, 0x2a2140, 0.12);
  p.rect(-36, -30, 3, 26, WHITE, 0.3);
}

// --- candy ---------------------------------------------------------------------------------
const CANDY_COLS: readonly (readonly [number, number])[] = [
  [0xff5fa2, 0xffd2e6],
  [0x3da5ff, 0xcaeaff],
  [0x4cc25a, 0xffe14a],
];

function candy(p: Pen, c: ArtCtx): void {
  const [col, lt] = CANDY_COLS[c.variant % 3];
  const cy = -24;
  for (const sx of [-1, 1]) {
    p.poly([sx * 28, cy - 4, sx * 56, cy - 24, sx * 50, cy - 8, sx * 50, cy + 8, sx * 56, cy + 24, sx * 28, cy + 4], col);
  }
  p.ell(0, cy, 32, 22, col);
  p.c(0, cy, 15, lt);
  if (p.inkPass) return;
  const dk = darken(col, 0.25);
  // twist lines at the ends
  for (const sx of [-1, 1]) {
    p.stroke([sx * 38, cy - 5, sx * 52, cy - 14], dk, 1.8, 0.5);
    p.stroke([sx * 38, cy, sx * 54, cy], dk, 1.8, 0.5);
    p.stroke([sx * 38, cy + 5, sx * 52, cy + 14], dk, 1.8, 0.5);
  }
  p.star(0, cy, 11, 0.5, col);
  p.oval(-12, cy - 14, 14, 4.5, WHITE, 0.5);
  p.oval(10, cy + 12, 20, 5, SHADE_C, 0.14);
  p.dot(-22, cy + 4, 2, WHITE, 0.5);
}
const SHADE_C = 0x2a2140;

// --- registry ------------------------------------------------------------------------------
function entry(draw: ArtFn, extra: Partial<ArtEntry> = {}): ArtEntry {
  return { draw, ink: INK_W, ...extra };
}

export const OBSTACLE_ART_C: ArtRegistry = {
  crab: entry((p, c) => crab(p, c.frame), { frames: 2, fps: 6 }),
  tumbleweed: entry((p) => tumbleweed(p)),
  chest: entry((p) => chest(p)),
  candy: entry((p, c) => candy(p, c), { variants: 3 }),

  fly_crab: entry((p) => crab(p, 0)),
  fly_tumbleweed: entry((p) => tumbleweed(p)),
  fly_chest: entry((p) => chest(p)),
  fly_candy: entry((p, c) => candy(p, c), { variants: 3 }),
};
