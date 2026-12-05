/**
 * Drawing kit for the sticker album art (st:<id>). Origin = CENTRE of the sticker. Each sticker is a
 * round white badge (the pen outlines it) with a pale tinted disc; the picture is drawn inside with its
 * own dark outlines, within about +-42 units (the badge disc has radius 47.5).
 *
 * D draws outlined primitives: c (circle), e (ellipse), poly, path (thick polyline), line, arc, star;
 * plain fills without outline: fill, dot, hl (soft highlight), det (thin detail stroke), sparkle;
 * faces: eye, eyes, smile, blush, face. Wrap overlapping parts in d.grp(() => ...) so they share one
 * outline (all outlines first, then all fills). Later calls draw on top.
 */

import { INK } from '../../../config/constants';
import { TAU } from '../../../core/math';
import { EYE } from '../Pen';
import type { Pen } from '../Pen';

export const OW = 2.4;
export const W = 0xffffff;

export type Pts = number[];

/** Closed Catmull-Rom smoothing of a polygon. */
export function smooth(pts: readonly number[], k = 6): Pts {
  const n = pts.length / 2;
  const out: Pts = [];
  for (let i = 0; i < n; i++) {
    const p0 = (i + n - 1) % n, p1 = i, p2 = (i + 1) % n, p3 = (i + 2) % n;
    for (let s = 0; s < k; s++) {
      const t = s / k, t2 = t * t, t3 = t2 * t;
      for (let d = 0; d < 2; d++) {
        const a = pts[p0 * 2 + d], b = pts[p1 * 2 + d], c = pts[p2 * 2 + d], e = pts[p3 * 2 + d];
        out.push(0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - e) * t2 + (-a + 3 * b - 3 * c + e) * t3));
      }
    }
  }
  return out;
}

export function ep(cx: number, cy: number, rx: number, ry: number, rot = 0, n = 28): Pts {
  const o: Pts = [];
  const cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    o.push(cx + x * cr - y * sr, cy + x * sr + y * cr);
  }
  return o;
}

/** Pointed petal pointing along `ang` (0 = up) from (cx, cy), length l, width w. */
export function petal(cx: number, cy: number, ang: number, l: number, w: number): Pts {
  const cr = Math.cos(ang), sr = Math.sin(ang);
  const loc = [0, 0, w, -l * 0.35, w * 0.6, -l * 0.8, 0, -l, -w * 0.6, -l * 0.8, -w, -l * 0.35];
  const o: Pts = [];
  for (let i = 0; i < loc.length; i += 2) o.push(cx + loc[i] * cr - loc[i + 1] * sr, cy + loc[i] * sr + loc[i + 1] * cr);
  return smooth(o, 5);
}

export function rrp(x: number, y: number, w: number, h: number, r: number): Pts {
  const o: Pts = [];
  const corner = (cx: number, cy: number, a0: number): void => {
    for (let i = 0; i <= 5; i++) {
      const a = a0 + (i * Math.PI) / 10;
      o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
  };
  corner(x + w - r, y + h - r, 0);
  corner(x + r, y + h - r, Math.PI / 2);
  corner(x + r, y + r, Math.PI);
  corner(x + w - r, y + r, Math.PI * 1.5);
  return o;
}

export function arcp(cx: number, cy: number, r: number, a0: number, a1: number, n = 24): Pts {
  const o: Pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  return o;
}

export function rot(pts: readonly number[], a: number, cx = 0, cy = 0): Pts {
  const c = Math.cos(a), s = Math.sin(a);
  const o: Pts = [];
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i] - cx, y = pts[i + 1] - cy;
    o.push(cx + x * c - y * s, cy + x * s + y * c);
  }
  return o;
}

/** Drawing kit: outlined primitives. pass 0 = outline + fill, 1 = outline only, 2 = fill only (see grp). */
export class D {
  pass = 0;
  constructor(readonly p: Pen) {}

  grp(fn: () => void): void {
    this.pass = 1;
    fn();
    this.pass = 2;
    fn();
    this.pass = 0;
  }

  c(x: number, y: number, r: number, col: number): void {
    if (this.pass !== 2) this.p.dot(x, y, r + OW, INK);
    if (this.pass !== 1) this.p.dot(x, y, r, col);
  }
  e(x: number, y: number, rx: number, ry: number, col: number): void {
    if (this.pass !== 2) this.p.oval(x, y, rx + OW, ry + OW, INK);
    if (this.pass !== 1) this.p.oval(x, y, rx, ry, col);
  }
  poly(pts: readonly number[], col: number): void {
    if (this.pass !== 2) {
      this.p.fill(pts, INK);
      this.p.stroke(pts, INK, OW * 2, 1, true);
    }
    if (this.pass !== 1) this.p.fill(pts, col);
  }
  /** Thick polyline with round ends. */
  path(pts: readonly number[], col: number, w: number): void {
    if (this.pass !== 2) this.p.stroke(pts, INK, w + OW * 2);
    if (this.pass !== 1) this.p.stroke(pts, col, w);
  }
  line(ax: number, ay: number, bx: number, by: number, col: number, w: number): void {
    this.path([ax, ay, bx, by], col, w);
  }
  arc(cx: number, cy: number, r: number, a0: number, a1: number, col: number, w: number): void {
    this.path(arcp(cx, cy, r, a0, a1), col, w);
  }
  fill(pts: readonly number[], col: number): void {
    this.p.fill(pts, col);
  }
  star(x: number, y: number, r: number, col: number): void {
    this.poly(smooth(starPts(x, y, r, 0.5), 4), col);
  }
  /** Highlight / detail (no outline). */
  hl(x: number, y: number, rx: number, ry: number, col = W, a = 0.6): void {
    this.p.oval(x, y, rx, ry, col, a);
  }
  dot(x: number, y: number, r: number, col: number, a = 1): void {
    this.p.dot(x, y, r, col, a);
  }
  det(pts: readonly number[], col: number, w: number, closed = false): void {
    this.p.stroke(pts, col, w, 1, closed);
  }
  eye(x: number, y: number, r: number): void {
    this.p.dot(x, y, r, EYE);
    this.p.dot(x - r * 0.3, y - r * 0.35, r * 0.4, W);
  }
  eyes(x: number, y: number, gap: number, r: number): void {
    this.eye(x - gap, y, r);
    this.eye(x + gap, y, r);
  }
  smile(x: number, y: number, r: number, w = 2.4): void {
    this.p.stroke(arcp(x, y, r, 0.45, Math.PI - 0.45, 10), EYE, w);
  }
  blush(x: number, y: number, gap: number, r: number): void {
    this.p.dot(x - gap, y, r, 0xff6f8f, 0.45);
    this.p.dot(x + gap, y, r, 0xff6f8f, 0.45);
  }
  face(x: number, y: number, gap: number, r: number): void {
    this.eyes(x, y, gap, r);
    this.smile(x, y + r * 1.6, r * 1.5);
  }
  sparkle(x: number, y: number, r: number, col = W): void {
    const pts: Pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.25;
      pts.push(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    this.p.fill(pts, col);
  }
}

export type Fn = (d: D) => void;

export function badge(bg: number, fn: Fn) {
  return {
    ink: 3.6,
    draw: (p: Pen): void => {
      p.c(0, 0, 52, W);
      p.dot(0, 0, 47.5, bg);
      fn(new D(p));
    },
  };
}

export function starPts(x: number, y: number, r: number, inner: number): Pts {
  const o: Pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * inner;
    o.push(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  return o;
}
