/**
 * Road obstacles, part A: puddle, ball, molehill, log, hedgehog, hedgeball, leaves, rock, goat, ducks,
 * ring, geese, plus the flyer pieces knocked into the air. Ported from Godot `_ob_*` in game.gd.
 * Origin = ground contact point; animals face right (+x).
 */

import { TAU } from '../../../core/math';
import { arcPts, EYE, type Pen } from '../Pen';
import type { ArtCtx, ArtEntry, ArtFn, ArtRegistry } from '../types';

const PI = Math.PI;
const INK_W = 3.6;
const WHITE = 0xffffff;

/** Godot Color.darkened(amount). */
function darken(c: number, a: number): number {
  const k = 1 - a;
  const r = Math.round(((c >> 16) & 255) * k);
  const g = Math.round(((c >> 8) & 255) * k);
  const b = Math.round((c & 255) * k);
  return (r << 16) | (g << 8) | b;
}

function lerpCol(a: number, b: number, t: number): number {
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return (r << 16) | (g << 8) | bl;
}

function shift(pts: readonly number[], dx: number, dy: number): number[] {
  return pts.map((v, i) => v + (i % 2 === 0 ? dx : dy));
}

/** Pen wrapper that offsets and uniformly scales everything (for composed sub-stickers). */
class TPen implements Pen {
  constructor(
    private readonly b: Pen,
    private readonly ox: number,
    private readonly oy: number,
    private readonly s = 1,
  ) {}
  get inkPass(): boolean {
    return this.b.inkPass;
  }
  get ctx(): ArtCtx {
    return this.b.ctx;
  }
  private x(v: number): number {
    return this.ox + v * this.s;
  }
  private y(v: number): number {
    return this.oy + v * this.s;
  }
  private pts(a: readonly number[]): number[] {
    return a.map((v, i) => (i % 2 === 0 ? this.x(v) : this.y(v)));
  }
  c(x: number, y: number, r: number, color: number, alpha?: number): void {
    this.b.c(this.x(x), this.y(y), r * this.s, color, alpha);
  }
  ell(x: number, y: number, rx: number, ry: number, color: number, alpha?: number): void {
    this.b.ell(this.x(x), this.y(y), rx * this.s, ry * this.s, color, alpha);
  }
  poly(pts: readonly number[], color: number, alpha?: number): void {
    this.b.poly(this.pts(pts), color, alpha);
  }
  rect(x: number, y: number, w: number, h: number, color: number, alpha?: number): void {
    this.b.rect(this.x(x), this.y(y), w * this.s, h * this.s, color, alpha);
  }
  rrect(x: number, y: number, w: number, h: number, rad: number, color: number, alpha?: number): void {
    this.b.rrect(this.x(x), this.y(y), w * this.s, h * this.s, rad * this.s, color, alpha);
  }
  line(ax: number, ay: number, bx: number, by: number, color: number, w: number, alpha?: number): void {
    this.b.line(this.x(ax), this.y(ay), this.x(bx), this.y(by), color, w * this.s, alpha);
  }
  cap(ax: number, ay: number, bx: number, by: number, r: number, color: number, alpha?: number): void {
    this.b.cap(this.x(ax), this.y(ay), this.x(bx), this.y(by), r * this.s, color, alpha);
  }
  arc(cx: number, cy: number, r: number, a0: number, a1: number, color: number, w: number, alpha?: number): void {
    this.b.arc(this.x(cx), this.y(cy), r * this.s, a0, a1, color, w * this.s, alpha);
  }
  star(x: number, y: number, r: number, inner: number, color: number, alpha?: number, points?: number): void {
    this.b.star(this.x(x), this.y(y), r * this.s, inner, color, alpha, points);
  }
  dot(x: number, y: number, r: number, color: number, alpha?: number): void {
    this.b.dot(this.x(x), this.y(y), r * this.s, color, alpha);
  }
  oval(x: number, y: number, rx: number, ry: number, color: number, alpha?: number): void {
    this.b.oval(this.x(x), this.y(y), rx * this.s, ry * this.s, color, alpha);
  }
  fill(pts: readonly number[], color: number, alpha?: number): void {
    this.b.fill(this.pts(pts), color, alpha);
  }
  stroke(pts: readonly number[], color: number, w: number, alpha?: number, closed?: boolean): void {
    this.b.stroke(this.pts(pts), color, w * this.s, alpha, closed);
  }
  glow(x: number, y: number, r: number, color: number, alpha?: number): void {
    this.b.glow(this.x(x), this.y(y), r * this.s, color, alpha);
  }
  eyes(y: number, gap: number, r: number, x = 0): void {
    this.b.eyes(this.y(y), gap * this.s, r * this.s, this.x(x));
  }
  smile(x: number, y: number, r: number, w: number): void {
    this.b.smile(this.x(x), this.y(y), r * this.s, w * this.s);
  }
  blush(y: number, gap: number, r: number, x = 0): void {
    this.b.blush(this.y(y), gap * this.s, r * this.s, this.x(x));
  }
  snowtop(x: number, y: number, r: number): void {
    this.b.snowtop(this.x(x), this.y(y), r * this.s);
  }
  win(x: number, y: number, w: number, h: number, rad: number, seed: number): void {
    this.b.win(this.x(x), this.y(y), w * this.s, h * this.s, rad * this.s, seed);
  }
  lit(seed: number): number {
    return this.b.lit(seed);
  }
}

// --- shared shapes (Godot _ob_build_shapes) -------------------------------------------------
const MOUND = arcPts(0, 2, 46, 34, PI, TAU, 13);
const PILE = arcPts(0, 2, 46, 32, PI, TAU, 13);
const SPIKES = arcPts(0, -2, 41.4, 36, PI, TAU, 19, 28 / 36);
const SPIKEBALL = arcPts(0, -26, 30, 30, 0, TAU, 20, 23 / 30);
const HELMET = arcPts(0, -6, 13, 10, PI, TAU, 9);

const RING_PTS: number[] = [];
for (let i = 0; i < 25; i++) {
  const a = (TAU * i) / 24;
  RING_PTS.push(-6 + Math.cos(a) * 34, -15 + Math.sin(a) * 12);
}

const LEAF_SPOTS: readonly (readonly [number, number, number, number])[] = [
  [-31, -9, 9, 0.4], [-15, -23, 10, -0.6], [10, -26, 10, 0.9], [28, -13, 9, -0.3],
  [16, -5, 8, 0.2], [-23, -3, 8, -1.1], [37, -4, 7, 0.7], [-3, -33, 8, -0.2],
  [0, -6, 9, 1.3],
];

function leafShape(p: Pen, cx: number, cy: number, r: number, rot: number, col: number): void {
  const ax = Math.cos(rot);
  const ay = Math.sin(rot);
  const outer: number[] = [];
  const inner: number[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12;
    const u = Math.cos(a) * r;
    const v = Math.sin(a) * r * 0.5;
    const dx = ax * u - ay * v;
    const dy = ay * u + ax * v;
    outer.push(cx + dx, cy + dy);
    inner.push(cx + dx * 0.72, cy + dy * 0.72);
  }
  p.fill(outer, darken(col, 0.25));
  p.fill(inner, col);
  // midrib
  p.stroke([cx - ax * r * 0.62, cy - ay * r * 0.62, cx + ax * r * 0.62, cy + ay * r * 0.62], darken(col, 0.3), 1, 0.35);
}

// --- pieces -------------------------------------------------------------------------------
function ellLine(p: Pen, cx: number, cy: number, rx: number, ry: number, col: number, w: number, a: number): void {
  const pts: number[] = [];
  for (let i = 0; i < 17; i++) {
    const t = (TAU * i) / 16;
    pts.push(cx + Math.cos(t) * rx, cy + Math.sin(t) * ry);
  }
  p.stroke(pts, col, w, a);
}

function rduck(p: Pen): void {
  const y = 0xffd23f;
  p.poly([-10, -9, -16, -17, -6, -12], y);
  p.ell(0, -7, 12, 7.5, y);
  p.c(6, -17, 7, y);
  p.ell(13, -16, 5, 2.6, 0xff8a2a);
  if (p.inkPass) return;
  p.dot(7.5, -19, 1.7, EYE);
  p.dot(7, -19.6, 0.6, WHITE);
  p.oval(-3, -8, 6, 3.5, 0xffe57a);
  p.dot(4, -14, 2, 0xff7380, 0.45);
}

function puddle(p: Pen): void {
  const water = 0x5ec8ff;
  p.ell(0, -2, 58, 14, water);
  p.ell(-30, -5, 26, 10, water);
  p.ell(30, 1, 28, 10, water);
  if (!p.inkPass) {
    p.oval(-6, -3, 46, 9, 0x8adcff);
    p.oval(14, 3, 30, 4, 0x2f8fd0, 0.14);
    for (let i = 0; i < 2; i++) {
      const r = i === 0 ? 0.3 : 0.75;
      ellLine(p, -22 + 30 * i, -3, 8 + r * 22, 2.5 + r * 6, WHITE, 2, 0.6 * (1 - r));
    }
    p.oval(-32, -8, 11, 3, WHITE, 0.75);
    p.oval(-14, -10, 5, 1.8, WHITE, 0.6);
  }
  rduck(new TPen(p, 24, -3));
}

function ball(p: Pen): void {
  const r = 26;
  const cx = 0;
  const cy = -r;
  p.c(cx, cy, r, WHITE);
  if (p.inkPass) return;
  const cols = [0xff4d5a, 0xffd23f, 0x3d8bff];
  for (let i = 0; i < 3; i++) {
    const a0 = (i * TAU) / 3;
    const pts = [cx, cy];
    for (let j = 0; j < 6; j++) {
      const a = a0 + (j / 5) * (TAU / 6);
      pts.push(cx + Math.cos(a) * (r - 0.5), cy + Math.sin(a) * (r - 0.5));
    }
    p.fill(pts, cols[i]);
  }
  p.dot(cx, cy, 6, 0xfffaf0);
  p.oval(cx + 6, cy + 14, 14, 6, 0x1b2a6a, 0.12);
  p.oval(cx - 9, cy - 11, 7, 4.5, WHITE, 0.65);
}

function molehill(p: Pen): void {
  p.poly(MOUND, 0x8a5a36);
  if (p.inkPass) return;
  p.oval(-18, -14, 13, 6, 0xa06d43);
  p.oval(0, -28, 13, 4, 0x4a3020);
  p.oval(14, -6, 26, 8, 0x3a2012, 0.12);
  p.dot(-30, -6, 3, 0x6e4529);
  p.dot(24, -10, 3.5, 0x6e4529);
  p.dot(33, -3, 2.5, 0x6e4529);
}

function mole(p: Pen, up: number): void {
  const hy = -38 - 10 * up;
  const fur = 0x7a6680;
  p.ell(0, hy + 12, 13, 12, fur);
  p.c(0, hy, 14, fur);
  p.poly(shift(HELMET, 0, hy), 0xffd23f);
  p.rrect(-15, hy - 8, 30, 4, 2, 0xffb000);
  p.c(0, hy - 12, 3.5, 0xfff6c8);
  p.ell(0, hy + 5, 6.5, 4.5, 0xff8fab);
  if (p.inkPass) return;
  for (const sx of [-1, 1]) {
    p.dot(5.5 * sx, hy - 1, 2.6, EYE);
    p.dot(5.5 * sx - 0.9, hy - 2, 0.9, WHITE);
  }
  p.dot(-1.5, hy + 3.5, 1.6, WHITE, 0.7);
  for (const sx of [-1, 1]) {
    p.stroke([7 * sx, hy + 5, 18 * sx, hy + 3], EYE, 1.2, 0.55);
    p.stroke([7 * sx, hy + 7, 17 * sx, hy + 8], EYE, 1.2, 0.55);
  }
  p.dot(-9, hy + 3, 2.6, 0xff8099, 0.45);
  p.dot(9, hy + 3, 2.6, 0xff8099, 0.45);
  p.oval(-5, hy - 6, 6, 2.4, WHITE, 0.3);
}

function collar(p: Pen, paws: boolean): void {
  p.ell(0, -22, 19, 7.5, 0x9a6840);
  if (paws) {
    p.ell(-11, -27, 6, 4, 0xffb3c6);
    p.ell(11, -27, 6, 4, 0xffb3c6);
  }
  if (p.inkPass) return;
  p.dot(-9, -20, 2, 0x6e4529);
  p.dot(8, -19, 2.4, 0x6e4529);
  p.oval(0, -25, 14, 2, WHITE, 0.2);
}

function moleOnHill(p: Pen): void {
  molehill(p);
  mole(p, 0.5);
  collar(p, true);
}

function log(p: Pen): void {
  p.cap(-28, -17, 26, -17, 17, 0x9b6a43);
  p.rrect(-16, -46, 6, 14, 2, 0xfff4e6);
  p.ell(-13, -46, 11, 7, 0xff4d5a);
  p.rrect(-1, -40, 5, 9, 2, 0xfff4e6);
  p.ell(1.5, -40, 7, 4.5, 0xff6b5a);
  p.ell(15, -37, 6, 3.2, 0x5fae3e);
  p.ell(28, -17, 11, 16, 0xe9be8a);
  if (p.inkPass) return;
  const bark = 0x7f5434;
  p.stroke([-36, -22, -6, -22], bark, 2);
  p.stroke([-22, -10, 10, -10], bark, 2);
  p.stroke([-4, -27, 14, -27], bark, 2);
  p.oval(-6, -6, 30, 5, 0x3a2010, 0.15);
  p.oval(-8, -28, 24, 2.4, WHITE, 0.3);
  p.oval(28, -17, 7, 11, 0xf2cf9e);
  p.dot(25, -20, 1.9, EYE);
  p.dot(31, -20, 1.9, EYE);
  p.arc(28, -16, 3, 0.4, PI - 0.4, EYE, 1.6);
  p.dot(23.5, -14, 1.8, 0xff7380, 0.5);
  p.dot(32.5, -14, 1.8, 0xff7380, 0.5);
  p.dot(-17, -48, 1.9, WHITE);
  p.dot(-10, -49, 1.6, WHITE);
  p.dot(-13, -44, 1.4, WHITE);
  p.dot(0, -41.5, 1.3, WHITE);
}

function zed(p: Pen, x: number, y: number, h: number): void {
  const col = 0xe3f4ff;
  p.line(x - h * 0.5, y - h * 0.5, x + h * 0.5, y - h * 0.5, col, 3.2);
  p.line(x + h * 0.5, y - h * 0.5, x - h * 0.5, y + h * 0.5, col, 3.2);
  p.line(x - h * 0.5, y + h * 0.5, x + h * 0.5, y + h * 0.5, col, 3.2);
}

function hedgehog(p: Pen): void {
  p.poly(SPIKES, 0x7a5236);
  p.c(13, -36, 6, 0xff4d5a);
  p.ell(0, -20, 34, 19, 0x9b6c47);
  p.c(-17, -24, 5.5, 0xe8b98a);
  p.c(17, -24, 5.5, 0xe8b98a);
  p.ell(0, -13, 21, 13, 0xf2cf9e);
  p.c(0, -10, 4.5, 0x3b3548);
  p.ell(-13, -1, 7, 4, 0x5a3d2a);
  p.ell(13, -1, 7, 4, 0x5a3d2a);
  zed(p, 32, -56, 14);
  zed(p, 50, -76, 10);
  if (p.inkPass) return;
  p.arc(-8, -17, 4, 0.3, PI - 0.3, EYE, 2);
  p.arc(8, -17, 4, 0.3, PI - 0.3, EYE, 2);
  p.dot(-1.4, -11.5, 1.4, WHITE, 0.7);
  p.dot(-14, -10, 3.5, 0xff8090, 0.45);
  p.dot(14, -10, 3.5, 0xff8090, 0.45);
  p.stroke([13, -42, 15, -46], 0x5a3d2a, 2);
  p.dot(11, -38, 1.6, WHITE, 0.6);
  p.oval(-8, -30, 16, 4, WHITE, 0.3);
  p.oval(0, -6, 30, 5, 0x3a2010, 0.14);
}

function hedgeball(p: Pen): void {
  const cx = 0;
  const cy = -26;
  p.poly(SPIKEBALL, 0x7a5236);
  p.c(cx, cy, 22, 0x9b6c47);
  p.c(cx + 11, cy + 5, 9, 0xf2cf9e);
  p.c(cx + 18, cy + 6, 3, 0x3b3548);
  if (p.inkPass) return;
  p.arc(cx + 10, cy + 2, 2.6, PI + 0.4, TAU - 0.4, EYE, 1.6);
  p.oval(cx - 7, cy - 11, 9, 4, WHITE, 0.3);
}

function leaves(p: Pen, c: ArtCtx): void {
  const cols = c.season === 'autumn' ? [0xe0561f, 0xec842b, 0xf5ad3c, 0xffd166] : [0x4f9a3c, 0x7cc25a, 0xb5a04a, 0xc9803a];
  p.poly(PILE, darken(cols[0], 0.12));
  p.ell(16, -36, 6, 9, 0xa8742f);
  if (p.inkPass) return;
  for (let i = 0; i < LEAF_SPOTS.length; i++) {
    const q = LEAF_SPOTS[i];
    leafShape(p, q[0], q[1], q[2], q[3], cols[i % 4]);
  }
  const sc = 0x7f5434;
  p.stroke([12, -40, 20, -36], sc, 1.6);
  p.stroke([11, -34, 21, -31], sc, 1.6);
  // Somebody is hiding in there...
  p.oval(-6, -17, 15, 7.5, 0x3a2618);
  for (const ex of [-11, -1]) {
    p.dot(ex, -17, 4.2, WHITE);
    p.dot(ex, -16.5, 2.4, EYE);
    p.dot(ex - 0.8, -17.5, 0.8, WHITE);
  }
  p.oval(-10, -34, 18, 3, WHITE, 0.3);
}

function rock(p: Pen, c: ArtCtx, snow: boolean): void {
  if (snow) {
    const twig = 0x8a5a36;
    p.line(-26, -36, -46, -50, twig, 3.5);
    p.line(-40, -46, -44, -56, twig, 3);
    p.line(26, -36, 46, -52, twig, 3.5);
    p.c(-24, -8, 9, 0xeef5ff);
    p.c(23, -6, 8, 0xeef5ff);
    p.c(0, -30, 30, 0xf8fbff);
    if (p.inkPass) return;
    p.oval(4, -13, 24, 9, 0xdfeaf7);
    p.eyes(-35, 10, 6);
    p.fill([0, -29, 0, -23, 15, -26], 0xff8a2a);
    p.smile(-2, -21, 6, 2.4);
    p.blush(-25, 17, 4.5);
    p.oval(-10, -48, 12, 4, WHITE, 0.45);
    return;
  }
  p.c(-12, -26, 26, 0x97a3b6);
  p.c(15, -20, 20, 0xadb8c8);
  p.rrect(-40, -18, 74, 18, 9, 0x97a3b6);
  p.line(-18, -50, -20, -58, 0x4f9a3c, 2.5);
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5;
    p.c(-20 + Math.cos(a) * 4.5, -62 + Math.sin(a) * 4.5, 3.6, 0xff8fab);
  }
  p.c(-20, -62, 2.8, 0xffd23f);
  if (p.inkPass) return;
  p.dot(-24, -38, 7, WHITE, 0.3);
  p.eyes(-28, 10, 6);
  p.smile(0, -22, 7, 2.5);
  p.blush(-21, 18, 4.5);
  const grass = lerpCol(c.theme.verge, 0x3d9a4c, 0.4);
  p.oval(20, -5, 14, 4, grass);
  p.oval(8, -8, 40, 6, 0x303a4c, 0.12);
}

/** sv = sin of the walk phase (-1..1), bob = vertical body lift. */
function goat(p: Pen, sv: number, bobAmt: number): void {
  const bob = -bobAmt;
  const leg = 0xefe4d2;
  const lxs = [-18, -8, 10, 20];
  const sws = lxs.map((_, i) => (i % 2 === 0 ? sv : -sv) * 5);
  for (let i = 0; i < 4; i++) p.line(lxs[i], -16 + bob, lxs[i] + sws[i], -3, leg, 5);
  const body = 0xfffaf3;
  p.ell(-27, -40 + bob, 5, 4, body);
  p.rrect(-27, -42 + bob, 52, 27, 13, body);
  const hx = 30;
  const hy = -50 + bob;
  p.arc(hx - 3, hy - 6, 9, PI * 1.05, PI * 1.6, 0xc9ad86, 4);
  p.ell(hx - 11, hy - 2, 8, 3.5, 0xf4e3c0);
  p.poly([hx - 3, hy + 8, hx + 5, hy + 8, hx + 1, hy + 20], 0xe6dccb);
  p.ell(hx, hy, 11, 12, body);
  p.ell(hx + 5, hy + 6, 7.5, 6, 0xffd9cf);
  p.c(21, -27 + bob, 4.5, 0xffd23f);
  if (p.inkPass) return;
  for (let i = 0; i < 4; i++) p.rect(lxs[i] + sws[i] - 3, -5, 6, 4, 0x7a6a7e);
  p.stroke([15, -33 + bob, 25, -31 + bob], 0xff4d5a, 2.5);
  p.dot(21, -26 + bob, 1.2, EYE);
  p.oval(-10, -31 + bob, 8, 5, 0xefe2cc);
  p.dot(hx + 1, hy - 3, 2.3, EYE);
  p.dot(hx + 0.3, hy - 3.8, 0.8, WHITE);
  p.dot(hx + 9, hy + 5, 1.3, 0xc9707a);
  p.dot(hx - 3, hy + 4, 2.6, 0xff8090, 0.45);
  p.oval(-4, -21 + bob, 22, 3, 0x8a7a68, 0.16);
  p.oval(-10, -37 + bob, 14, 2.6, WHITE, 0.4);
}

/** st = foot stride (-1..1) times the Godot amplitude is applied inside. */
function duck(p: Pen, st: number): void {
  const s = st * 4;
  const orange = 0xff9f1c;
  p.ell(-6 + s, -2, 6, 3, orange);
  p.ell(6 - s, -2, 6, 3, orange);
  const white = 0xfffaf3;
  p.poly([-14, -20, -28, -32, -20, -10], white);
  p.ell(0, -16, 21, 13, white);
  p.cap(10, -24, 13, -34, 6, white);
  p.c(14, -38, 10, white);
  p.ell(25, -36, 8, 3.8, orange);
  p.ell(13, -47, 9, 2.6, 0x3d8bff);
  p.rrect(8, -54, 10, 7, 3, 0x3d8bff);
  if (p.inkPass) return;
  p.dot(17, -40, 2.3, EYE);
  p.dot(16.3, -40.8, 0.8, WHITE);
  p.oval(-4, -17, 10, 6, 0xece4d8);
  p.dot(14, -33, 2.6, 0xff8080, 0.4);
  p.dot(13, -51, 1.6, WHITE);
  p.oval(-2, -22, 12, 3, WHITE, 0.45);
}

function duckling(p: Pen, st: number): void {
  const s = st * 3;
  const orange = 0xff9f1c;
  p.ell(-4 + s, -1, 4.5, 2.5, orange);
  p.ell(4 - s, -1, 4.5, 2.5, orange);
  p.poly([-10, -12, -19, -19, -14, -6], 0xffd23f);
  p.ell(0, -10, 14, 9, 0xffe14a);
  p.c(9, -22, 8, 0xffe14a);
  p.poly([15, -24, 24, -22, 15, -19], orange);
  if (p.inkPass) return;
  p.dot(11, -24, 2, EYE);
  p.dot(10.4, -24.7, 0.7, WHITE);
  p.oval(-3, -11, 7, 4, 0xffd23f);
  p.dot(8, -19, 2.2, 0xff8080, 0.4);
  p.oval(-1, -14, 7, 2, WHITE, 0.4);
}

function ring(p: Pen): void {
  const n = RING_PTS.length / 2;
  const seg = (a: number, b: number, col: number, w: number, al = 1): void => {
    p.line(RING_PTS[a * 2], RING_PTS[a * 2 + 1], RING_PTS[b * 2], RING_PTS[b * 2 + 1], col, w, al);
  };
  for (let i = 0; i < n - 1; i++) seg(i, i + 1, 0xfffaf0, 16);
  if (p.inkPass) return;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) seg(i * 6 + j, i * 6 + j + 1, 0xff6b9a, 16);
  const hl: number[] = [];
  for (let i = 14; i < 19; i++) hl.push(RING_PTS[i * 2], RING_PTS[i * 2 + 1]);
  p.stroke(hl, WHITE, 3, 0.55);
  // soft shade on the near side
  const sh: number[] = [];
  for (let i = 2; i < 10; i++) sh.push(RING_PTS[i * 2], RING_PTS[i * 2 + 1] + 4);
  p.stroke(sh, 0x1b2a6a, 4, 0.1);
}

function ringhead(p: Pen): void {
  const y = 0xffd23f;
  p.cap(22, -12, 26, -38, 6.5, y);
  p.c(27, -45, 11, y);
  p.ell(39, -43, 8, 4, 0xff8a2a);
  if (p.inkPass) return;
  p.dot(30, -48, 2.4, EYE);
  p.dot(29.2, -48.8, 0.8, WHITE);
  p.dot(27, -40, 2.8, 0xff8080, 0.4);
  p.oval(23, -50, 5, 2.4, WHITE, 0.35);
}

function ringFull(p: Pen): void {
  ring(p);
  ringhead(p);
}

function goose(p: Pen, st: number): void {
  const s = st * 5;
  const orange = 0xff9f1c;
  p.line(-4, -14, -4 + s, -3, orange, 3);
  p.line(6, -14, 6 - s, -3, orange, 3);
  p.ell(-1 + s, -2, 6, 3, orange);
  p.ell(9 - s, -2, 6, 3, orange);
  const white = 0xfbfbf8;
  p.poly([-22, -28, -36, -38, -24, -16], white);
  p.ell(-2, -24, 24, 14, white);
  p.cap(12, -30, 18, -58, 6.5, white);
  p.c(20, -62, 9.5, white);
  p.poly([26, -65, 39, -62, 26, -58], orange);
  p.poly([7, -38, 25, -40, 15, -27], 0x3d8bff);
  if (p.inkPass) return;
  p.dot(22, -65, 2.2, EYE);
  p.dot(21.3, -65.8, 0.8, WHITE);
  p.oval(-6, -25, 13, 7, 0xe9e6e0);
  p.dot(13, -36, 1.6, WHITE);
  p.dot(19, -37, 1.6, WHITE);
  p.dot(16, -32, 1.4, WHITE);
  p.dot(21, -58, 2.4, 0xff8090, 0.45);
  p.oval(-4, -31, 15, 3, WHITE, 0.4);
}

// --- walk poses ---------------------------------------------------------------------------
const GOAT_SV = [0.9, -0.9];
const GOAT_BOB = [2, 2.5];

function ducks(p: Pen, frame: number): void {
  const f = frame === 0 ? 1 : -1;
  // ducklings trail behind mama (j = 2, then 1), alternating phase
  const js = [2, 1];
  for (const j of js) {
    const sgn = f * (j === 2 ? 1 : -1);
    const bob = sgn > 0 ? 2.5 : 0;
    const ox = 22 - 30 * j;
    duckling(new TPen(p, ox, -bob, 0.85), sgn);
  }
  const bob = f > 0 ? 3 : 0;
  duck(new TPen(p, 22, -bob), f);
}

function entry(draw: ArtFn, extra: Partial<ArtEntry> = {}): ArtEntry {
  return { draw, ink: INK_W, ...extra };
}

export const OBSTACLE_ART_A: ArtRegistry = {
  // --- road ---
  puddle: entry((p) => puddle(p)),
  ball: entry((p) => ball(p)),
  molehill: entry((p) => moleOnHill(p)),
  log: entry((p) => log(p)),
  hedgehog: entry((p) => hedgehog(p)),
  hedgeball: entry((p) => hedgeball(p)),
  leaves: entry((p, c) => leaves(p, c), { seasonal: true }),
  rock: entry((p, c) => rock(p, c, c.variant === 1), { variants: 2, seasonal: true }),
  goat: entry((p, c) => goat(p, GOAT_SV[c.frame] ?? 0.9, GOAT_BOB[c.frame] ?? 2), { frames: 2, fps: 6 }),
  ducks: entry((p, c) => ducks(p, c.frame), { frames: 2, fps: 6 }),
  ring: entry((p) => ringFull(p)),
  geese: entry((p, c) => goose(p, c.frame === 0 ? 1 : -1), { frames: 2, fps: 6 }),

  // --- flyers ---
  fly_mole: entry((p) => mole(p, 1)),
  fly_duck: entry((p) => duck(p, 0.75)),
  fly_duckling: entry((p) => duckling(p, 0.75)),
  fly_goose: entry((p) => goose(p, 0.75)),
  fly_hedgehog: entry((p) => hedgeball(p)),
  fly_goat: entry((p) => goat(p, GOAT_SV[0], GOAT_BOB[0])),
  fly_ring: entry((p) => ringFull(p)),
  fly_ball: entry((p) => ball(p)),
  fly_log: entry((p) => log(p)),
  fly_rock: entry((p, c) => rock(p, c, false), { seasonal: true }),
};
