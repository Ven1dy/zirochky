/**
 * Panorama tier: big far-view scenery (hills, church, balloon, flock, pond, turbine, tractor, big oak,
 * forest edge, far village, orchard). Seen small and far away, so silhouettes are bold.
 * Origin = ground contact point (balloon / birds float high above it).
 */

import { TAU } from '../../../core/math';
import { arcPts, EYE, SNOW, type Pen } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const PI = Math.PI;
const SHADE = 0x2a2140;
const WHITE = 0xffffff;

function mix(a: number, b: number, t: number): number {
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return (r << 16) | (g << 8) | bl;
}
const lighten = (c: number, t: number): number => mix(c, 0xffffff, t);
const darken = (c: number, t: number): number => mix(c, 0x000000, t);

/** Deterministic pseudo random 0..1. */
function rnd(i: number): number {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// --- knoll ---------------------------------------------------------------------------------
const KW = 320;
const KH = 170;
const surf = (x: number): number => -KH * Math.sqrt(Math.max(0, 1 - (x / KW) * (x / KW)));

function miniTree(p: Pen, c: ArtCtx, x: number, by: number, s: number): void {
  p.rect(x - 4 * s, by - 22 * s, 8 * s, 24 * s, 0x8a5a36);
  p.c(x, by - 32 * s, 21 * s, c.leaf[1]);
  p.c(x - 6 * s, by - 28 * s, 14 * s, c.leaf[1]);
  p.c(x + 7 * s, by - 40 * s, 12 * s, c.leaf[2]);
  if (p.inkPass) return;
  p.oval(x - 8 * s, by - 40 * s, 8 * s, 4 * s, WHITE, 0.3);
  p.oval(x + 8 * s, by - 24 * s, 9 * s, 6 * s, SHADE, 0.1);
  if (c.winter) p.snowtop(x, by - 34 * s, 21 * s);
}

function knoll(p: Pen, c: ArtCtx): void {
  const base = c.winter ? 0xf1f7fd : c.theme.hill_near;
  p.poly(arcPts(0, 0, KW, KH, PI, TAU, 30), base);
  if (!p.inkPass) {
    // darker lower band
    const band = darken(c.winter ? 0xdfeaf6 : c.theme.ground, c.winter ? 0 : 0.1);
    const pts: number[] = [];
    const ys = [-46, -36, -24, -12, 0];
    for (const y of ys) pts.push(-KW * Math.sqrt(1 - (y / KH) ** 2) + 1, y);
    for (let i = ys.length - 1; i >= 0; i--) pts.push(KW * Math.sqrt(1 - (ys[i] / KH) ** 2) - 1, ys[i]);
    p.fill(pts, band, 0.85);
    // light rim along the top
    const rim: number[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = PI + 0.22 + ((TAU - PI - 0.44) * i) / 20;
      rim.push(Math.cos(a) * (KW - 14), Math.sin(a) * (KH - 10));
    }
    p.stroke(rim, lighten(base, c.winter ? 0.8 : 0.4), 9, 0.7);
    // shade on the right side
    p.oval(190, -60, 90, 70, SHADE, 0.07);
  }
  if (c.tint === 0) {
    const cols = [0xff6b9a, 0xffd23f, 0xffffff, 0xff8a3d, 0xb58cff];
    for (let i = 0; i < 16; i++) {
      const x = -250 + rnd(i * 3 + 1) * 500;
      const y = surf(x) * (0.35 + rnd(i * 3 + 2) * 0.55) + 8;
      if (p.inkPass) continue;
      if (c.winter) {
        p.oval(x, y, 10, 4, WHITE, 0.9);
      } else {
        p.dot(x, y, 4.5, cols[i % 5]);
        p.dot(x, y, 1.6, 0xfff3a0);
      }
    }
  } else if (c.tint === 1) {
    miniTree(p, c, -130, surf(-130) + 10, 1.2);
    miniTree(p, c, -40, surf(-40) + 8, 0.85);
    miniTree(p, c, 85, surf(85) + 10, 1.05);
  } else {
    const hx = -55;
    const hy = surf(hx) + 6;
    p.rect(hx + 8, hy - 52, 8, 18, 0xa0705a);
    p.rect(hx - 24, hy - 30, 48, 30, 0xfff1d6);
    p.poly([hx - 32, hy - 28, hx + 32, hy - 28, hx, hy - 58], 0xff5d5d);
    p.rrect(hx - 5, hy - 17, 10, 17, 4, 0xb67a4f);
    p.rect(hx - 20, hy - 24, 10, 10, 0xa9e4ff);
    p.rect(hx + 10, hy - 24, 10, 10, 0xa9e4ff);
    if (!p.inkPass) {
      p.rect(hx + 12, hy - 30, 12, 30, SHADE, 0.1);
      p.fill([hx, hy - 58, hx + 32, hy - 28, hx + 6, hy - 28], SHADE, 0.12);
      if (c.winter) p.fill([hx - 22, hy - 32, hx + 22, hy - 32, hx, hy - 54], SNOW);
    }
    miniTree(p, c, 95, surf(95) + 10, 1.1);
  }
}

// --- church --------------------------------------------------------------------------------
const GOLD = 0xffc93a;
const GOLD_D = 0xd9a21b;

function onion(p: Pen, c: ArtCtx, cx: number, by: number, r: number, h: number): void {
  p.rrect(cx - r * 0.55, by - 6, r * 1.1, 8, 2, 0xffe9a8);
  p.poly([cx - r * 0.7, by - r * 1.15, cx, by - h, cx + r * 0.7, by - r * 1.15], GOLD);
  p.c(cx, by - r * 0.95, r * 1.08, GOLD);
  p.line(cx, by - h, cx, by - h - r * 0.9, GOLD_D, 3);
  p.line(cx - r * 0.3, by - h - r * 0.5, cx + r * 0.3, by - h - r * 0.5, GOLD_D, 3);
  if (p.inkPass) return;
  p.oval(cx - r * 0.35, by - r * 1.1, r * 0.25, r * 0.5, WHITE, 0.45);
  p.oval(cx + r * 0.5, by - r * 0.7, r * 0.4, r * 0.7, SHADE, 0.12);
  if (c.winter) p.oval(cx, by - h + r * 0.9, r * 0.45, r * 0.22, SNOW);
}

function church(p: Pen, c: ArtCtx): void {
  const wall = 0xfff8ec;
  const n = c.tint % 3; // 0: one dome, 1: two, 2: three
  // side chapels
  const sides: number[] = n === 0 ? [] : n === 1 ? [42] : [-42, 42];
  for (const sx of sides) {
    p.rect(sx - 16, -118, 32, 60, wall);
    onion(p, c, sx, -118, 17, 52);
  }
  p.rect(-56, -80, 112, 80, wall);
  p.rect(-26, -150, 52, 80, wall);
  onion(p, c, 0, -150, 27, 82);
  p.rect(-60, -86, 120, 8, 0x6fa8e8);
  p.rrect(-11, -38, 22, 38, 11, 0xa0623a);
  p.win(-46, -64, 14, 24, 7, 3 + n);
  p.win(32, -64, 14, 24, 7, 5 + n);
  p.win(-9, -138, 18, 30, 9, 8);
  for (const sx of sides) p.win(sx - 5, -104, 10, 20, 5, 11 + sx);
  if (p.inkPass) return;
  p.dot(0, -42, 2.5, GOLD);
  p.rect(-56, -84, 3, 82, WHITE, 0.5);
  p.rect(36, -80, 20, 80, SHADE, 0.1);
  p.rect(14, -148, 12, 78, SHADE, 0.1);
  for (const sx of sides) p.rect(sx + 5, -116, 11, 56, SHADE, 0.1);
  if (c.winter) {
    p.rect(-58, -90, 116, 7, SNOW);
    p.rect(-28, -154, 56, 6, SNOW);
  }
}

// --- balloon -------------------------------------------------------------------------------
const BALLOON_COLS: readonly (readonly [number, number])[] = [
  [0xff5a5f, 0xfff4e0],
  [0x3d8bff, 0xffd23f],
  [0xa66bff, 0xff9ec7],
  [0xff9a2e, 0x2cc7b8],
  [0x44c36a, 0xfff4e0],
];

function balloon(p: Pen, c: ArtCtx): void {
  const [ca, cb] = BALLOON_COLS[c.tint % 5];
  const top = -440;
  const bot = -312;
  const R = 64;
  const prof = (t: number): number => Math.max(9, R * Math.pow(Math.sin(PI * Math.pow(t, 0.72)), 0.85));
  const N = 24;
  const outline: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    outline.push(-prof(t), top + t * (bot - top));
  }
  for (let i = N; i >= 0; i--) {
    const t = i / N;
    outline.push(prof(t), top + t * (bot - top));
  }
  // ropes + basket first
  p.line(-9, bot, -13, -288, 0x7a5236, 2.5);
  p.line(9, bot, 13, -288, 0x7a5236, 2.5);
  p.rrect(-17, -290, 34, 22, 5, 0xb97a4a);
  p.poly(outline, ca);
  if (p.inkPass) return;
  const G = 5;
  for (let k = 0; k < G; k++) {
    if (k % 2 === 0) continue;
    const pts: number[] = [];
    const f0 = -1 + (2 * k) / G;
    const f1 = -1 + (2 * (k + 1)) / G;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      pts.push(prof(t) * f0, top + t * (bot - top));
    }
    for (let i = N; i >= 0; i--) {
      const t = i / N;
      pts.push(prof(t) * f1, top + t * (bot - top));
    }
    p.fill(pts, cb);
  }
  // basket weave, shading and shine
  for (const y of [-284, -277]) p.stroke([-16, y, 16, y], 0x8a5a36, 1.6);
  p.fill([-17, -290, 17, -290, 17, -286, -17, -286], 0x8a5a36, 0.6);
  p.oval(28, -378, 30, 52, SHADE, 0.12);
  p.oval(-26, -400, 12, 26, WHITE, 0.45);
  p.stroke([-prof(0.5) * 0.9, top + (bot - top) * 0.5, prof(0.5) * 0.9, top + (bot - top) * 0.5], WHITE, 3, 0.35);
}

// --- birds ---------------------------------------------------------------------------------
const FLOCK: readonly (readonly [number, number, number])[] = [
  [-80, -4, 1],
  [-30, -34, 0.85],
  [14, 6, 1.1],
  [62, -26, 0.9],
  [94, 14, 0.75],
];

function bird(p: Pen, x: number, y: number, s: number, up: boolean, col: number): void {
  // wings (behind and in front share one polygon shape each side)
  for (const sx of [-1, 1]) {
    const tipY = up ? -22 : 14;
    const midY = up ? -16 : 6;
    p.poly(
      [x, y - 2 * s, x + sx * 12 * s, y + midY * s * 0.7 - 4 * s, x + sx * 28 * s, y + tipY * s, x + sx * 20 * s, y + (midY + 4) * s * 0.55, x + sx * 6 * s, y + 5 * s],
      col,
    );
  }
  p.ell(x, y, 9 * s, 7 * s, col);
  p.c(x + 9 * s, y - 3 * s, 5.5 * s, col);
  p.poly([x + 13 * s, y - 4 * s, x + 20 * s, y - 2 * s, x + 13 * s, y - 1 * s], 0xff9f1c);
  p.poly([x - 8 * s, y, x - 20 * s, y + 3 * s, x - 8 * s, y + 5 * s], darken(col, 0.15));
  if (p.inkPass) return;
  p.dot(x + 10.5 * s, y - 4 * s, 1.5 * s, WHITE);
  p.dot(x + 11 * s, y - 4 * s, 0.8 * s, EYE);
  p.oval(x - 1 * s, y + 2.5 * s, 6 * s, 3 * s, WHITE, 0.45);
}

function birds(p: Pen, c: ArtCtx): void {
  const cols = [0x4a5aa8, 0x2f3d78, 0x5b6cc0, 0x3a4890, 0x6a78c8];
  FLOCK.forEach(([x, y, s], i) => {
    const up = (c.frame + i) % 2 === 0;
    bird(p, x, -320 + y, s * 1.1, up, cols[i]);
  });
}

// --- pond ----------------------------------------------------------------------------------
function reed(p: Pen, x: number, by: number, h: number, lean: number, winter: boolean): void {
  const col = winter ? 0xb59a6c : 0x5fae3e;
  p.line(x, by, x + lean, by - h, col, 3.5);
  p.cap(x + lean, by - h + 2, x + lean, by - h - 14, 4.5, 0x8a5a36);
}

function pond(p: Pen, c: ArtCtx): void {
  const cy = -22;
  const w = c.winter;
  const rimCol = w ? 0xffffff : mix(c.theme.sand, c.theme.ground, 0.25);
  p.ell(0, cy, 140, 25, rimCol);
  const water = w ? 0xd5ecf8 : c.theme.water;
  p.ell(0, cy + 1, 126, 19, water);
  if (!p.inkPass) {
    p.oval(-14, cy - 7, 94, 7, lighten(water, 0.35), 0.8);
    p.oval(40, cy + 8, 70, 7, darken(water, 0.25), 0.2);
    if (w) {
      p.stroke([-60, cy - 4, -30, cy + 2, -10, cy - 2], WHITE, 2, 0.9);
      p.stroke([30, cy + 6, 55, cy + 1, 78, cy + 5], WHITE, 2, 0.9);
      p.oval(-70, cy - 5, 16, 3, WHITE, 0.8);
    } else {
      p.oval(-80, cy - 6, 20, 2.5, WHITE, 0.6);
      p.stroke([20, cy + 10, 40, cy + 11], WHITE, 2, 0.5);
    }
  }
  if (!w) {
    const lilies: readonly (readonly [number, number, number])[] = [
      [-48, cy + 2, 17],
      [8, cy - 4, 14],
      [-6, cy + 9, 12],
    ];
    for (const [x, y, r] of lilies) {
      p.ell(x, y, r, r * 0.4, 0x4cae4a);
      if (p.inkPass) continue;
      p.fill([x, y, x + r * 0.9, y - r * 0.15, x + r, y + r * 0.05], water);
      p.oval(x - r * 0.25, y - r * 0.12, r * 0.5, r * 0.12, lighten(0x4cae4a, 0.35), 0.8);
    }
    p.ell(-48, cy - 4, 5.5, 4, 0xff7fb0);
    p.ell(8, cy - 9, 4.5, 3.4, 0xffffff);
  }
  reed(p, 96, cy + 4, 46, -4, w);
  reed(p, 108, cy + 8, 58, 3, w);
  reed(p, 120, cy + 2, 40, 6, w);
  reed(p, 128, cy + 10, 30, 2, w);
  if (p.inkPass) return;
  if (w) p.oval(110, cy - 24, 24, 4, SNOW);
}

// --- wind turbine ----------------------------------------------------------------------------
const HUB_Y = -350;

function windTurbine(p: Pen): void {
  p.poly([-9, 0, 9, 0, 3.5, HUB_Y + 6, -3.5, HUB_Y + 6], 0xf6f9fc);
  p.rrect(-13, -8, 26, 8, 3, 0xdfe6ee);
  p.ell(5, HUB_Y, 20, 9.5, 0xffffff);
  p.rrect(-14, HUB_Y - 5, 20, 10, 4, 0xffffff);
  if (p.inkPass) return;
  p.fill([2, 0, 9, 0, 3.5, HUB_Y + 6, 0.5, HUB_Y + 6], SHADE, 0.12);
  p.rect(-8, -100, 16, 6, 0xff5a5f, 0.0);
  p.oval(6, HUB_Y + 3, 16, 4, SHADE, 0.1);
  p.oval(8, HUB_Y - 4, 9, 2, WHITE, 0.6);
}

function turbineBlades(p: Pen): void {
  for (let i = 0; i < 3; i++) {
    const a = -PI / 2 + (i * TAU) / 3;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const px = -dy;
    const py = dx;
    p.poly(
      [
        dx * 6 + px * 5,
        dy * 6 + py * 5,
        dx * 70 + px * 6,
        dy * 70 + py * 6,
        dx * 150 + px * 1.5,
        dy * 150 + py * 1.5,
        dx * 150 - px * 0.5,
        dy * 150 - py * 0.5,
        dx * 70 - px * 2.5,
        dy * 70 - py * 2.5,
        dx * 6 - px * 4,
        dy * 6 - py * 4,
      ],
      0xffffff,
    );
  }
  p.c(0, 0, 9, 0xe9eef4);
  if (p.inkPass) return;
  for (let i = 0; i < 3; i++) {
    const a = -PI / 2 + (i * TAU) / 3;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    p.stroke([dx * 14 - dy * 2, dy * 14 + dx * 2, dx * 130 - dy * 1, dy * 130 + dx * 1], 0xcfd8e2, 2.5, 0.8);
  }
  p.dot(-2.5, -2.5, 3, WHITE, 0.7);
}

// --- tractor ---------------------------------------------------------------------------------
function tractor(p: Pen, c: ArtCtx): void {
  const col = c.tint % 2 === 0 ? 0xe84a3a : 0x4fb04a;
  const dark = darken(col, 0.25);
  // exhaust pipe
  p.rrect(40, -92, 6, 38, 2, 0x6b6477);
  // hood + chassis
  p.rrect(0, -64, 66, 34, 8, col);
  p.rect(-6, -34, 70, 12, dark);
  // cabin
  p.rrect(-52, -106, 50, 60, 8, col);
  p.rrect(-58, -112, 62, 10, 5, dark);
  p.rrect(-44, -98, 34, 32, 6, 0xa9e4ff);
  // wheels
  p.c(-34, -34, 34, TIRE_C);
  p.c(-34, -34, 15, 0xffd23f);
  p.c(46, -20, 20, TIRE_C);
  p.c(46, -20, 9, 0xffd23f);
  p.c(64, -50, 5, 0xfff3a0);
  if (p.inkPass) return;
  // window glint, driver bobble head
  p.fill([-42, -96, -30, -96, -40, -68, -42, -68], WHITE, 0.55);
  p.dot(-27, -82, 9, 0xf7cfa6);
  p.dot(-30, -84, 1.5, EYE);
  p.dot(-23, -84, 1.5, EYE);
  p.arc(-26.5, -80, 3, 0.4, PI - 0.4, EYE, 1.3, 0.9);
  p.rrect(-46, -92, 38, 8, 3, 0xffd23f, 0.0);
  // tyre treads
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    p.dot(-34 + Math.cos(a) * 29, -34 + Math.sin(a) * 29, 3, 0x57506a);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    p.dot(46 + Math.cos(a) * 16, -20 + Math.sin(a) * 16, 2.2, 0x57506a);
  }
  p.dot(-34, -34, 4.5, dark);
  p.dot(46, -20, 3, dark);
  // shading + shine
  p.oval(34, -40, 30, 6, SHADE, 0.14);
  p.oval(24, -60, 22, 3, WHITE, 0.4);
  p.rect(-6, -104, 4, 54, WHITE, 0.25);
  // grille
  for (const y of [-56, -48, -40]) p.stroke([60, y, 65, y], dark, 2);
}
const TIRE_C = 0x3b3548;

// --- big oak ---------------------------------------------------------------------------------
function bigTree(p: Pen, c: ArtCtx): void {
  const trunk = 0x8a5a36;
  const t1 = c.tint === 1;
  // trunk with root flare
  p.poly([-22, 0, -14, -50, -12, -130, 12, -130, 14, -50, 24, 0], trunk);
  if (c.winter) {
    const br: readonly (readonly [number, number, number, number])[] = [
      [-8, -120, -80, -190],
      [8, -120, 82, -196],
      [0, -130, 0, -250],
      [-4, -150, -46, -236],
      [4, -150, 50, -240],
    ];
    for (const [x0, y0, x1, y1] of br) p.line(x0, y0, x1, y1, trunk, 11);
    const tw: readonly (readonly [number, number, number, number])[] = [
      [-80, -190, -120, -216],
      [-60, -170, -112, -166],
      [82, -196, 124, -222],
      [66, -176, 118, -170],
      [-46, -236, -78, -262],
      [50, -240, 84, -264],
      [0, -250, 14, -276],
    ];
    for (const [x0, y0, x1, y1] of tw) p.line(x0, y0, x1, y1, trunk, 6);
    if (p.inkPass) return;
    p.rect(-12, -134, 24, 6, SNOW);
    for (const [x, y] of [
      [-80, -192],
      [82, -198],
      [0, -252],
      [-46, -238],
      [50, -242],
    ])
      p.oval(x, y, 16, 4.5, SNOW);
    p.oval(-120, -218, 9, 3, SNOW);
    p.oval(124, -224, 9, 3, SNOW);
    p.oval(8, -278, 8, 3, SNOW);
    return;
  }
  const l = c.leaf;
  const dk = t1 ? l[1] : l[0];
  const md = t1 ? l[2] : l[1];
  const lt = t1 ? l[3] : l[2];
  // layered crown: back, mid, front lumps
  const lumps: readonly (readonly [number, number, number, number])[] = [
    [-84, -150, 52, 0],
    [84, -150, 52, 0],
    [0, -220, 62, 0],
    [-60, -204, 48, 1],
    [62, -200, 50, 1],
    [-30, -150, 54, 1],
    [32, -156, 54, 1],
    [-96, -162, 34, 2],
    [96, -164, 34, 2],
    [-8, -234, 40, 2],
    [-46, -190, 36, 2],
    [48, -186, 38, 2],
  ];
  const cols = [dk, md, lt];
  for (const [x, y, r, k] of lumps) p.c(x, y, r, cols[k]);
  if (t1) {
    // rope swing
    p.line(-60, -118, -60, -60, 0xc9a77a, 2.5);
    p.line(-76, -60, -44, -60, 0x8a5a36, 5);
  }
  if (p.inkPass) return;
  for (const [x, y, r, k] of lumps) {
    p.oval(x - r * 0.3, y - r * 0.4, r * 0.5, r * 0.28, WHITE, 0.2 + 0.05 * k);
    p.oval(x + r * 0.3, y + r * 0.45, r * 0.6, r * 0.3, SHADE, 0.08);
  }
  p.stroke([-8, -120, -26, -80], darken(trunk, 0.2), 3, 0.6);
  p.rect(6, -128, 8, 126, SHADE, 0.12);
  p.oval(-6, -6, 26, 4, WHITE, 0.0);
}

// --- forest wall -----------------------------------------------------------------------------
function crown(p: Pen, c: ArtCtx, x: number, y: number, r: number, col: number): void {
  p.c(x, y, r, col);
  if (p.inkPass) return;
  p.oval(x - r * 0.3, y - r * 0.42, r * 0.5, r * 0.26, WHITE, 0.22);
  p.oval(x + r * 0.25, y + r * 0.42, r * 0.62, r * 0.3, SHADE, 0.1);
  if (c.winter) p.snowtop(x, y, r);
}

function pineTree(p: Pen, c: ArtCtx, x: number, base: number, w: number, h: number, col: number): void {
  p.rect(x - w * 0.07, base - h * 0.12, w * 0.14, h * 0.14, 0x7a5236);
  for (let k = 0; k < 3; k++) {
    const bot = base - h * 0.1 - 0.27 * h * k;
    const apex = bot - 0.46 * h;
    const hw = (w * (1 - 0.22 * k)) / 2;
    p.poly([x - hw, bot, x + hw, bot, x, apex], k % 2 === 0 ? col : lighten(col, 0.08));
    if (!p.inkPass) {
      p.fill([x + hw * 0.1, apex + (bot - apex) * 0.1, x + hw, bot, x + hw * 0.1, bot], SHADE, 0.12);
      if (c.winter) p.fill([x, apex, x + hw * 0.55, apex + (bot - apex) * 0.55, x - hw * 0.55, apex + (bot - apex) * 0.55], SNOW);
    }
  }
}

function forestWall(p: Pen, c: ArtCtx): void {
  const l = c.leaf;
  if (c.tint % 2 === 0) {
    for (let i = 0; i < 8; i++) {
      const r = 52 + rnd(i + 1) * 14;
      const top = -(150 + rnd(i + 20) * 58);
      crown(p, c, -290 + i * 83 + (rnd(i + 40) - 0.5) * 20, top + r, r, l[0]);
    }
    for (let i = 0; i < 9; i++) {
      const r = 44 + rnd(i + 60) * 12;
      const top = -(96 + rnd(i + 80) * 44);
      crown(p, c, -296 + i * 74 + (rnd(i + 100) - 0.5) * 18, top + r, r, l[1]);
    }
    for (let i = 0; i < 10; i++) {
      const r = 34 + rnd(i + 120) * 10;
      crown(p, c, -300 + i * 66 + (rnd(i + 140) - 0.5) * 16, -r + 4, r, i % 3 === 0 ? l[3] : l[2]);
    }
  } else {
    const dk = darken(l[0], 0.1);
    for (let i = 0; i < 9; i++) pineTree(p, c, -290 + i * 72 + (rnd(i + 3) - 0.5) * 14, -8, 96, 170 + rnd(i + 9) * 40, dk);
    for (let i = 0; i < 10; i++) pineTree(p, c, -300 + i * 66 + (rnd(i + 30) - 0.5) * 14, -2, 84, 120 + rnd(i + 50) * 36, l[1]);
    for (let i = 0; i < 9; i++) pineTree(p, c, -280 + i * 72 + (rnd(i + 70) - 0.5) * 18, 4, 64, 70 + rnd(i + 90) * 24, l[2]);
  }
  if (p.inkPass) return;
  p.oval(0, -4, 330, 7, darken(l[0], 0.25), 0.25);
}

// --- far village -----------------------------------------------------------------------------
const VW = [0xfff1d6, 0xffe0e6, 0xe2f1ff, 0xfff6b8, 0xe8ffe0];
const VR = [0xff5d5d, 0x4a90e2, 0xff8a3d, 0x8e6bd8, 0xe84a7f];

function smallHouse(p: Pen, c: ArtCtx, x: number, by: number, s: number, i: number): void {
  p.rect(x + 12 * s, by - 74 * s, 9 * s, 24 * s, 0xa0705a);
  p.rect(x - 30 * s, by - 40 * s, 60 * s, 40 * s, VW[i % 5]);
  p.poly([x - 38 * s, by - 36 * s, x + 38 * s, by - 36 * s, x, by - 74 * s], VR[(i * 2 + 1) % 5]);
  p.rrect(x - 7 * s, by - 24 * s, 14 * s, 24 * s, 5 * s, 0xb67a4f);
  p.win(x - 25 * s, by - 32 * s, 12 * s, 12 * s, 2, i * 3 + 1);
  p.win(x + 13 * s, by - 32 * s, 12 * s, 12 * s, 2, i * 3 + 2);
  if (p.inkPass) return;
  p.rect(x + 18 * s, by - 40 * s, 12 * s, 40 * s, SHADE, 0.1);
  p.fill([x, by - 74 * s, x + 38 * s, by - 36 * s, x + 8 * s, by - 36 * s], SHADE, 0.12);
  p.rect(x - 29 * s, by - 39 * s, 3, 36 * s, WHITE, 0.3);
  if (c.winter) p.fill([x - 28 * s, by - 40 * s, x + 28 * s, by - 40 * s, x, by - 71 * s], SNOW);
}

function villageFar(p: Pen, c: ArtCtx): void {
  miniTree(p, c, -158, -12, 1.5);
  miniTree(p, c, 156, -10, 1.7);
  smallHouse(p, c, -100, -12, 1.05, 1);
  smallHouse(p, c, 100, -12, 1.1, 3);
  smallHouse(p, c, -205, 0, 1.25, 0);
  smallHouse(p, c, 0, 0, 1.35, 2);
  smallHouse(p, c, 205, 0, 1.2, 4);
}

// --- orchard rows ----------------------------------------------------------------------------
function orchTree(p: Pen, c: ArtCtx, x: number, by: number, s: number, i: number): void {
  p.rect(x - 3.5 * s, by - 16 * s, 7 * s, 17 * s, 0x8a5a36);
  p.c(x, by - 30 * s, 19 * s, c.leaf[1]);
  p.c(x - 8 * s, by - 26 * s, 12 * s, c.leaf[1]);
  p.c(x + 9 * s, by - 28 * s, 12 * s, c.leaf[1]);
  if (p.inkPass) return;
  p.oval(x - 7 * s, by - 38 * s, 8 * s, 4 * s, WHITE, 0.25);
  p.oval(x + 6 * s, by - 20 * s, 14 * s, 6 * s, SHADE, 0.09);
  if (c.winter) {
    p.snowtop(x, by - 32 * s, 19 * s);
    return;
  }
  const fruit = [0xff4d4d, 0xffb03a, 0xff6b6b][i % 3];
  p.dot(x - 8 * s, by - 24 * s, 3 * s, fruit);
  p.dot(x + 6 * s, by - 34 * s, 3 * s, fruit);
  p.dot(x + 11 * s, by - 24 * s, 3 * s, fruit);
  p.dot(x - 2 * s, by - 30 * s, 3 * s, fruit);
}

function orchardRows(p: Pen, c: ArtCtx): void {
  const rows: readonly (readonly [number, number, number])[] = [
    [-78, 0.74, 7],
    [-40, 0.88, 6],
    [0, 1.0, 7],
  ];
  const strip = c.winter ? 0xe8f1fa : mix(c.theme.verge, c.theme.ground, 0.5);
  rows.forEach(([by, s, n], ri) => {
    if (!p.inkPass) p.oval(0, by - 1, 252, 10 * s, strip, c.winter ? 0.9 : 0.8);
    for (let k = 0; k < n; k++) {
      const x = -225 + k * 75 + (ri % 2) * 37;
      orchTree(p, c, x, by, s, k + ri);
    }
  });
}

export const PANORAMA_ART: ArtRegistry = {
  knoll: { draw: knoll, tints: 3, seasonal: true, shadow: 0 },
  church: { draw: church, tints: 3, seasonal: true, night: true },
  balloon: { draw: balloon, tints: 5, anim: 'bob', shadow: 0 },
  birds: { draw: birds, frames: 2, fps: 5, shadow: 0, ink: 2 },
  pond: { draw: pond, seasonal: true, shadow: 0 },
  wind_turbine: { draw: (p) => windTurbine(p), parts: [{ key: 'turbine_blades', x: 0, y: HUB_Y, spin: 1.2 }] },
  turbine_blades: { draw: (p) => turbineBlades(p), shadow: 0 },
  tractor: { draw: tractor, tints: 2, shadow: 80 },
  big_tree: { draw: bigTree, tints: 2, seasonal: true, shadow: 110 },
  forest_wall: { draw: forestWall, tints: 2, seasonal: true, shadow: 0 },
  village_far: { draw: villageFar, seasonal: true, night: true, shadow: 0 },
  orchard_rows: { draw: orchardRows, seasonal: true, shadow: 0 },
};
