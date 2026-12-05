/** Farm / town obstacles (Godot `_draw_ob` compositions and `_ob_*` flyers). Origin = ground point, animals face right. */

import { TAU } from '../../../core/math';
import { EYE, TIRE, type Pen } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

// --- helpers -----------------------------------------------------------------

function mix(a: number, b: number, k: number): number {
  const ch = (s: number) => {
    const x = (a >> s) & 255;
    const y = (b >> s) & 255;
    return Math.round(x + (y - x) * k);
  };
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}
const lighten = (c: number, k: number) => mix(c, 0xffffff, k);
const darken = (c: number, k: number) => mix(c, 0x000000, k);

/** A pen that moves everything by (dx, dy): lets pieces be composed like the Godot `_sticker(..., pos)` calls. */
class Shift implements Pen {
  constructor(private readonly p: Pen, private readonly dx: number, private readonly dy: number) {}
  get inkPass() { return this.p.inkPass; }
  get ctx() { return this.p.ctx; }
  private pts(a: readonly number[]): number[] {
    const r: number[] = [];
    for (let i = 0; i < a.length; i += 2) r.push(a[i] + this.dx, a[i + 1] + this.dy);
    return r;
  }
  c(x: number, y: number, r: number, col: number, a?: number) { this.p.c(x + this.dx, y + this.dy, r, col, a); }
  ell(x: number, y: number, rx: number, ry: number, col: number, a?: number) { this.p.ell(x + this.dx, y + this.dy, rx, ry, col, a); }
  poly(pts: readonly number[], col: number, a?: number) { this.p.poly(this.pts(pts), col, a); }
  rect(x: number, y: number, w: number, h: number, col: number, a?: number) { this.p.rect(x + this.dx, y + this.dy, w, h, col, a); }
  rrect(x: number, y: number, w: number, h: number, r: number, col: number, a?: number) { this.p.rrect(x + this.dx, y + this.dy, w, h, r, col, a); }
  line(ax: number, ay: number, bx: number, by: number, col: number, w: number, a?: number) { this.p.line(ax + this.dx, ay + this.dy, bx + this.dx, by + this.dy, col, w, a); }
  cap(ax: number, ay: number, bx: number, by: number, r: number, col: number, a?: number) { this.p.cap(ax + this.dx, ay + this.dy, bx + this.dx, by + this.dy, r, col, a); }
  arc(cx: number, cy: number, r: number, a0: number, a1: number, col: number, w: number, a?: number) { this.p.arc(cx + this.dx, cy + this.dy, r, a0, a1, col, w, a); }
  star(x: number, y: number, r: number, inner: number, col: number, a?: number, n?: number) { this.p.star(x + this.dx, y + this.dy, r, inner, col, a, n); }
  dot(x: number, y: number, r: number, col: number, a?: number) { this.p.dot(x + this.dx, y + this.dy, r, col, a); }
  oval(x: number, y: number, rx: number, ry: number, col: number, a?: number) { this.p.oval(x + this.dx, y + this.dy, rx, ry, col, a); }
  fill(pts: readonly number[], col: number, a?: number) { this.p.fill(this.pts(pts), col, a); }
  stroke(pts: readonly number[], col: number, w: number, a?: number, closed?: boolean) { this.p.stroke(this.pts(pts), col, w, a, closed); }
  glow(x: number, y: number, r: number, col: number, a?: number) { this.p.glow(x + this.dx, y + this.dy, r, col, a); }
  eyes(y: number, gap: number, r: number, x = 0) { this.p.eyes(y + this.dy, gap, r, x + this.dx); }
  smile(x: number, y: number, r: number, w: number) { this.p.smile(x + this.dx, y + this.dy, r, w); }
  blush(y: number, gap: number, r: number, x = 0) { this.p.blush(y + this.dy, gap, r, x + this.dx); }
  snowtop(x: number, y: number, r: number) { this.p.snowtop(x + this.dx, y + this.dy, r); }
  win(x: number, y: number, w: number, h: number, rad: number, seed: number) { this.p.win(x + this.dx, y + this.dy, w, h, rad, seed); }
  lit(seed: number) { return this.p.lit(seed); }
}
const at = (p: Pen, dx: number, dy: number): Pen => new Shift(p, dx, dy);

const BLOCK_COLS = [0xff4d5a, 0x3d8bff, 0xffd23f, 0x3cb44a];
const OB_BAL: readonly (readonly [number, number])[] = [[-22, -80], [21, -84], [-1, -104], [5, -64]];

function bpos(j: number, t: number): [number, number] {
  const b = OB_BAL[j];
  return [b[0] + Math.sin(t * 1.4 + j * 1.7) * 4, b[1] + Math.sin(t * 1.9 + j) * 2];
}

// --- pieces ------------------------------------------------------------------

function apples(p: Pen): void {
  p.c(-16, -44, 9, 0xff4d5a);
  p.c(12, -45, 9, 0x8fd14f);
  p.c(25, -42, 8, 0xff4d5a);
  p.c(-2, -49, 10, 0xff4d5a);
  if (p.inkPass) return;
  p.line(-2, -58, 0, -63, 0x7f5434, 2);
  p.oval(4, -62, 4, 2.2, 0x4f9a3c);
  // soft shading + glossy highlights
  p.oval(-12, -40, 6, 3.5, 0x8a1020, 0.16);
  p.oval(16, -41, 6, 3.5, 0x3d6a20, 0.16);
  p.dot(-6, -50, 1.7, EYE);
  p.dot(2, -50, 1.7, EYE);
  p.arc(-2, -47, 2.6, 0.4, Math.PI - 0.4, EYE, 1.5);
  p.dot(-19, -47, 2.4, 0xffffff, 0.5);
  p.dot(9, -48, 2.4, 0xffffff, 0.5);
  p.dot(-6, -54, 1.2, 0xffffff, 0.4);
}

function barrow(p: Pen): void {
  const wood = 0xa8743f;
  p.line(-42, -36, -18, -28, wood, 5);
  p.line(-20, -24, -24, -1, wood, 5);
  p.poly([-28, -42, 34, -42, 22, -18, -14, -18], 0xff6b5a);
  p.rrect(-31, -45, 68, 7, 3.5, 0xe8463f);
  p.c(24, -12, 12, TIRE);
  p.c(24, -12, 4.5, 0xc9c3d6);
  if (p.inkPass) return;
  p.fill([-14, -22, 22, -22, 22, -18, -14, -18], 0x7a1d18, 0.14);
  p.stroke([-16, -34, 22, -34], 0xffffff, 3, 0.35);
  p.dot(4, -26, 4, 0xffd23f);
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5;
    p.dot(4 + Math.cos(a) * 5, -26 + Math.sin(a) * 5, 2.6, 0xfffaf0);
  }
  p.dot(4, -26, 2.2, 0xffd23f);
  p.dot(21, -16, 2.2, 0xffffff, 0.3);
}

function apple(p: Pen, green: boolean): void {
  p.c(0, -9, 9, green ? 0x8fd14f : 0xff4d5a);
  if (p.inkPass) return;
  p.stroke([0, -18, 1, -22], 0x7f5434, 2);
  p.oval(2, -5, 6, 3, green ? 0x3d6a20 : 0x8a1020, 0.16);
  p.dot(-3, -12, 2.4, 0xffffff, 0.5);
}

function hay(p: Pen, c: ArtCtx): void {
  p.rrect(-30, -50, 44, 50, 14, 0xe2b046);
  p.c(12, -25, 25, 0xf2cc62);
  if (p.inkPass) return;
  p.oval(8, -12, 18, 7, 0xb07a1c, 0.16);
  const spiral = 0xd29f36;
  p.arc(12, -25, 7, 0, TAU, spiral, 2.5);
  p.arc(12, -25, 15, 0.6, TAU - 0.4, spiral, 2.5);
  p.stroke([-14, -50, -14, 0], 0xd9534f, 3);
  const straw = 0xc99a34;
  p.stroke([-26, -30, -36, -34], straw, 2);
  p.stroke([-26, -14, -37, -12], straw, 2);
  p.stroke([20, -48, 26, -55], straw, 2);
  p.dot(2, -38, 3, 0xffffff, 0.3);
  if (c.winter) p.oval(-6, -49, 24, 6, 0xfbfdff);
}

function chick(p: Pen, hopped = true): void {
  const hop = 0;
  void hopped;
  const orange = 0xff9f1c;
  p.line(-3, -3, -3, 0, orange, 2);
  p.line(3, -3, 3, 0, orange, 2);
  p.c(-1, -21 + hop, 3, 0xffe14a);
  p.c(0, -11 + hop, 10, 0xffe14a);
  p.poly([8, -13 + hop, 15, -11 + hop, 8, -9 + hop], orange);
  if (p.inkPass) return;
  p.dot(4, -14, 1.8, EYE);
  p.dot(3.5, -14.6, 0.6, 0xffffff);
  p.oval(-3, -10, 5, 3.5, 0xffd23f);
  p.oval(1, -5, 6, 3, 0xd9a000, 0.14);
  p.dot(3, -9, 2, 0xff8080, 0.4);
  p.dot(-3, -15, 1.8, 0xffffff, 0.4);
}

function pumpkin(p: Pen, c: ArtCtx): void {
  p.ell(-16, -22, 16, 21, 0xf08a24);
  p.ell(16, -22, 16, 21, 0xf08a24);
  p.ell(0, -23, 18, 23, 0xff9f3a);
  p.cap(0, -44, 4, -53, 4, 0x5a8a3a);
  p.ell(-12, -46, 10, 5, 0x6fb64a);
  if (p.inkPass) return;
  p.oval(0, -8, 14, 5, 0xb34a00, 0.16);
  const rib = 0xe47b1c;
  p.stroke([-14, -38, -14, -6], rib, 2);
  p.stroke([14, -38, 14, -6], rib, 2);
  p.arc(10, -50, 5, 0, 4.5, 0x5a8a3a, 2);
  p.eyes(-26, 8, 5);
  p.smile(0, -18, 6, 2.5);
  p.blush(-16, 15, 4);
  p.oval(-6, -36, 4, 7, 0xffffff, 0.2);
  if (c.winter) p.oval(0, -42, 18, 5, 0xfbfdff);
}

function mud(p: Pen, c: ArtCtx, ripple: boolean): void {
  const col = c.winter ? 0xeef6ff : 0x9a6b45;
  p.ell(0, -2, 52, 13, col);
  p.ell(-30, -4, 22, 9, col);
  p.ell(32, 0, 22, 9, col);
  if (p.inkPass) return;
  p.oval(-6, -3, 40, 7, lighten(col, 0.15));
  if (c.winter) {
    p.oval(-18, -5, 14, 2.5, 0xffffff, 0.4);
    return;
  }
  p.oval(8, 3, 30, 4, 0x4a2a14, 0.14);
  p.oval(-20, -6, 10, 2, 0xffffff, 0.3);
  if (ripple) {
    const bs = [0.3, 0.8];
    for (let i = 0; i < 2; i++) {
      const b = bs[i];
      p.arc(-34 + 64 * i, -3, 2 + 3.5 * b, 0, TAU, 0x593823, 1.5, 0.6 * (1 - b));
    }
  }
}

function pig(p: Pen, c: ArtCtx): void {
  const pink = 0xffb6c8;
  p.ell(0, -20, 22, 17, pink);
  p.ell(-11, -6, 7, 5, 0xff9fb6);
  p.ell(11, -6, 7, 5, 0xff9fb6);
  p.poly([-16, -50, -24, -66, -5, -57], 0xff9fb6);
  p.poly([16, -50, 24, -66, 5, -57], 0xff9fb6);
  p.c(0, -44, 17, 0xffc4d3);
  p.ell(0, -39, 8.5, 6, 0xff9fb6);
  if (p.inkPass) return;
  const nos = 0xc25c78;
  p.dot(-3, -39, 1.8, nos);
  p.dot(3, -39, 1.8, nos);
  p.arc(-7, -48, 3, Math.PI + 0.5, TAU - 0.5, EYE, 2);
  p.arc(7, -48, 3, Math.PI + 0.5, TAU - 0.5, EYE, 2);
  p.dot(-12, -40, 3, 0xff6680, 0.45);
  p.dot(12, -40, 3, 0xff6680, 0.45);
  const spot = c.winter ? 0xf2f8ff : 0x9a6b45;
  p.oval(-9, -17, 6, 4, spot);
  p.oval(12, -25, 4, 3, spot);
  p.oval(10, -51, 3.5, 2.5, spot);
  p.oval(6, -12, 14, 5, 0xc25c78, 0.16);
  p.dot(-6, -52, 3, 0xffffff, 0.4);
}

function sheep(p: Pen, frame: number): void {
  const ph = frame * 1.6;
  const wk = frame >= 0 ? 1 : 0;
  const bob = -Math.abs(Math.sin(ph)) * 2.5 * wk;
  const lxs = [-17, -7, 8, 17];
  for (let i = 0; i < 4; i++) {
    const sw = Math.sin(ph + (i % 2 === 0 ? 0 : Math.PI)) * 5 * wk;
    p.line(lxs[i], -14 + bob, lxs[i] + sw, -2, 0x4a4058, 4.5);
  }
  const wool = 0xfbf8f2;
  const q = [[-18, -28, 13], [-4, -34, 15], [12, -30, 13], [0, -22, 14], [-15, -19, 11], [14, -19, 11]];
  for (const [x, y, r] of q) p.c(x, y + bob, r, wool);
  const hx = 28;
  const hy = -32 + bob;
  p.ell(hx - 8, hy - 6, 6, 3.5, 0x4a4058);
  p.ell(hx, hy, 9, 11, 0x4a4058);
  p.c(hx - 2, hy - 10, 7, wool);
  p.poly([hx - 3, hy - 15, hx - 11, hy - 21, hx - 10, hy - 11], 0xff6b9a);
  p.poly([hx - 3, hy - 15, hx + 5, hy - 22, hx + 4, hy - 11], 0xff6b9a);
  p.c(19, -20 + bob, 4, 0xffd23f);
  if (p.inkPass) return;
  p.dot(hx - 3, hy - 1, 2.2, 0xffffff);
  p.dot(hx + 4, hy - 1, 2.2, 0xffffff);
  p.dot(hx - 3, hy - 0.5, 1.1, EYE);
  p.dot(hx + 4, hy - 0.5, 1.1, EYE);
  p.dot(hx, hy + 6, 1.6, 0xff8fab);
  p.dot(hx - 3, hy - 15, 2.2, 0xff4d8a);
  p.oval(-6, -14 + bob, 18, 5, 0x8a84a0, 0.16);
  p.dot(-8, -38 + bob, 4, 0xffffff, 0.6);
}

function block(p: Pen, ci: number): void {
  const col = BLOCK_COLS[ci % 4];
  p.rrect(-14, -28, 28, 28, 5, col);
  if (p.inkPass) return;
  p.rrect(-10, -24, 20, 20, 3, lighten(col, 0.3));
  // little emblem instead of the Godot letter
  if (ci % 4 === 0) p.star(0, -14, 6, 0.5, darken(col, 0.35));
  else if (ci % 4 === 1) p.c(0, -14, 5, darken(col, 0.35));
  else if (ci % 4 === 2) p.poly([-5, -10, 5, -10, 0, -19], darken(col, 0.35));
  else p.rect(-4.5, -18.5, 9, 9, darken(col, 0.35));
  p.rrect(-12, -26, 12, 4, 2, 0xffffff, 0.4);
}

function barrier(p: Pen, on: boolean): void {
  const leg = 0x5b5f73;
  p.line(-32, -1, -28, -30, leg, 5);
  p.line(32, -1, 28, -30, leg, 5);
  p.rrect(-40, -4, 16, 5, 2, leg);
  p.rrect(24, -4, 16, 5, 2, leg);
  p.rrect(-44, -44, 88, 18, 5, 0xfffaf0);
  p.rrect(-6, -58, 12, 14, 4, on ? 0xffe14a : 0xd99a1a);
  p.c(0, -35, 10, 0xffd23f);
  if (p.inkPass) return;
  const red = 0xff4d5a;
  for (const x of [-34, -20, 18, 32]) p.fill([x, -43, x + 9, -43, x + 3, -27, x - 6, -27], red);
  p.fill([-44, -30, 44, -30, 44, -27, -44, -27], 0x5b5f73, 0.12);
  p.dot(-3.5, -37, 1.6, EYE);
  p.dot(3.5, -37, 1.6, EYE);
  p.arc(0, -35, 4, 0.4, Math.PI - 0.4, EYE, 1.6);
  if (on) {
    p.dot(0, -51, 22, 0xffd94d, 0.22);
    p.dot(-2, -54, 2.5, 0xffffff, 0.8);
  }
  p.stroke([-40, -41, -22, -41], 0xffffff, 2, 0.45);
}

function giftbox(p: Pen, t: number): void {
  for (let j = 0; j < 4; j++) {
    const [bx, by] = bpos(j, t);
    p.line(0, -21, bx, by, 0x6b5c80, 1.8, 0.8);
  }
  p.rrect(-13, -22, 26, 22, 4, 0xc084fc);
  p.c(-5, -24, 4.5, 0xffd23f);
  p.c(5, -24, 4.5, 0xffd23f);
  if (p.inkPass) return;
  p.rect(-3, -22, 6, 22, 0xffd23f);
  p.rect(-13, -8, 26, 8, 0x5a2a90, 0.12);
  p.dot(-9, -17, 1.8, 0xffffff, 0.4);
}

function balloon(p: Pen, ci: number): void {
  const col = BLOCK_COLS[ci % 4];
  p.poly([-3.5, 0, 3.5, 0, 0, -5], col);
  p.ell(0, -20, 14, 17, col);
  if (p.inkPass) return;
  p.oval(4, -12, 8, 8, darken(col, 0.4), 0.14);
  p.oval(-5, -26, 4, 6.5, 0xffffff, 0.55);
  if (ci % 4 === 2) {
    p.dot(-4, -21, 1.8, EYE);
    p.dot(4, -21, 1.8, EYE);
    p.arc(0, -18, 3.5, 0.4, Math.PI - 0.4, EYE, 1.6);
    p.dot(-8, -16, 2.4, 0xff7388, 0.45);
    p.dot(8, -16, 2.4, 0xff7388, 0.45);
  }
}

function snowman(p: Pen, headOnly: boolean): void {
  let hy = -62;
  const twig = 0x8a5a36;
  if (headOnly) hy = -18;
  else {
    p.line(-18, -34, -40, -50, twig, 3.5);
    p.line(-33, -45, -37, -56, twig, 3);
    p.line(18, -34, 40, -48, twig, 3.5);
    p.c(0, -24, 25, 0xffffff);
  }
  p.c(0, hy, 17, 0xf8fbff);
  p.poly([-11, hy - 12, 11, hy - 12, 8, hy - 28, -8, hy - 28], 0x3d8bff);
  p.rrect(-15, hy - 15, 30, 5, 2, 0x2f6fd6);
  if (!headOnly) {
    p.rrect(-17, -48, 34, 9, 4.5, 0xff4d5a);
    p.rrect(6, -46, 9, 20, 4, 0xff4d5a);
  }
  if (p.inkPass) return;
  if (!headOnly) {
    p.oval(5, -12, 17, 8, 0xe4eef8);
    p.dot(0, -28, 2.6, EYE);
    p.dot(0, -17, 2.6, EYE);
    p.stroke([-8, -48, -8, -39], 0xfffaf0, 2);
    p.stroke([2, -48, 2, -39], 0xfffaf0, 2);
    p.dot(-9, -30, 5, 0xffffff, 0.4);
  }
  p.oval(6, hy + 8, 10, 5, 0xa8c0e0, 0.18);
  p.dot(-6, hy - 3, 2.6, EYE);
  p.dot(6, hy - 3, 2.6, EYE);
  p.dot(-6.8, hy - 3.8, 0.9, 0xffffff);
  p.dot(5.2, hy - 3.8, 0.9, 0xffffff);
  p.fill([0, hy, 0, hy + 5, 15, hy + 3], 0xff8a2a);
  p.arc(0, hy + 5, 5, 0.5, Math.PI - 0.5, EYE, 1.8);
  p.dot(-10, hy + 3, 2.6, 0xff7388, 0.45);
  p.dot(10, hy + 3, 2.6, 0xff7388, 0.45);
}

function cone(p: Pen): void {
  p.rrect(-26, -12, 52, 14, 5, 0xe8641a);
  p.poly([-18, -10, 18, -10, 6, -62, -6, -62], 0xff8a2a);
  p.c(0, -62, 6, 0xff8a2a);
  p.poly([-15, -22, 15, -22, 12, -34, -12, -34], 0xfff8ee);
  p.poly([-10, -44, 10, -44, 8, -52, -8, -52], 0xfff8ee);
  if (p.inkPass) return;
  p.fill([8, -10, 18, -10, 6, -62, 3, -62], 0xa83a00, 0.14);
  p.stroke([-7, -14, -3, -56], 0xffffff, 3, 0.45);
}

// --- registry ----------------------------------------------------------------

const INK_W = 3.6;

export const OBSTACLE_ART_B: ArtRegistry = {
  barrow: {
    ink: INK_W,
    draw: (p) => {
      apples(p);
      barrow(p);
    },
  },
  hay: {
    ink: INK_W,
    seasonal: true,
    draw: (p, c) => {
      hay(p, c);
      chick(at(p, -8, -49));
    },
  },
  pumpkin: { ink: INK_W, seasonal: true, draw: (p, c) => pumpkin(p, c) },
  piglet: {
    ink: INK_W,
    seasonal: true,
    draw: (p, c) => {
      mud(p, c, true);
      pig(at(p, 0, -3), c);
    },
  },
  sheep: { ink: INK_W, frames: 2, fps: 6, draw: (p, c) => sheep(p, c.frame * 2 + 0.5) },
  blocks: {
    ink: INK_W,
    draw: (p) => {
      block(at(p, -15, 0), 0);
      block(at(p, 15, 0), 1);
      block(at(p, 2, -29), 2);
    },
  },
  barrier: { ink: INK_W, frames: 2, fps: 3, draw: (p, c) => barrier(p, c.frame === 0) },
  balloons: {
    ink: INK_W,
    frames: 2,
    fps: 6,
    draw: (p, c) => {
      const t = c.frame * 2.2;
      giftbox(p, t);
      for (const j of [2, 0, 1, 3]) {
        const [bx, by] = bpos(j, t);
        balloon(at(p, bx, by), j);
      }
    },
  },
  cone: { ink: INK_W, draw: (p) => cone(p) },
  snowman: { ink: INK_W, draw: (p) => snowman(p, false) },

  // flyers
  fly_apple: { ink: INK_W, variants: 2, draw: (p, c) => apple(p, c.variant === 1) },
  fly_barrow: { ink: INK_W, draw: (p) => barrow(p) },
  fly_chick: { ink: INK_W, draw: (p) => chick(p) },
  fly_pig: { ink: INK_W, seasonal: true, draw: (p, c) => pig(p, c) },
  fly_block: { ink: INK_W, variants: 3, draw: (p, c) => block(p, c.variant) },
  fly_balloon: { ink: INK_W, variants: 5, draw: (p, c) => balloon(p, c.variant) },
  fly_snowman: { ink: INK_W, draw: (p) => snowman(p, true) },
  fly_sheep: { ink: INK_W, draw: (p) => sheep(p, 0.5) },
  fly_pumpkin: { ink: INK_W, seasonal: true, draw: (p, c) => pumpkin(p, c) },
  fly_barrier: { ink: INK_W, draw: (p) => barrier(p, true) },
  fly_cone: { ink: INK_W, draw: (p) => cone(p) },
};
