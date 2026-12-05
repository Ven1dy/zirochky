/** «Подорож» destination: the aqua at the end of the road (key 'dest:aqua'). Drawn with Pen, origin = ground point, Y down. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { EYE, SKIN, SNOW } from '../Pen';
import type { ArtCtx } from '../types';

const SHADE = 0x2a2140;
const WHITE = 0xffffff;
const GRASS = 0x8fdc6a;
const PINK = 0xff6fa5;
const YELLOW = 0xffd23f;
const BLUE = 0x4db8ff;
const TEAL = 0x2fd6c8;
const WATER = 0x5fe3f0;
const DEEP = 0x2bb8dc;
const GREEN = 0x5fd37a;
const ORANGE = 0xff9a3c;
const RED = 0xff5a5a;
const PURPLE = 0xb583ff;
const SAND = 0xf3dba6;

/** Points of a winding slide from (x0,y0) down to (x1,y1). */
function slidePts(x0: number, y0: number, x1: number, y1: number, amp: number, turns: number, n = 28): number[] {
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const e = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
    const x = x0 + (x1 - x0) * t + amp * Math.sin(turns * TAU * t) * Math.sin(Math.PI * Math.min(1, t * 1.15));
    pts.push(x, y0 + (y1 - y0) * e);
  }
  return pts;
}

function tube(p: Pen, pts: number[], col: number, w: number, c: ArtCtx, kid: boolean): void {
  const n = pts.length / 2 - 1;
  for (let i = 0; i < n; i++) p.line(pts[i * 2], pts[i * 2 + 1], pts[i * 2 + 2], pts[i * 2 + 3], col, w);
  if (p.inkPass) return;
  // light rim on top of the tube, darker underside
  for (let i = 0; i < n; i++) {
    p.line(pts[i * 2], pts[i * 2 + 1] + w * 0.28, pts[i * 2 + 2], pts[i * 2 + 3] + w * 0.28, SHADE, w * 0.3, 0.14);
    p.line(pts[i * 2], pts[i * 2 + 1] - w * 0.22, pts[i * 2 + 2], pts[i * 2 + 3] - w * 0.22, WHITE, w * 0.2, 0.5);
  }
  // water droplets travelling down the slide
  for (let i = 0; i < n; i += 3) {
    const k = Math.min(n - 1, i + c.frame);
    p.dot(pts[k * 2], pts[k * 2 + 1] - w * 0.05, w * 0.17, WATER, 0.9);
  }
  if (kid) {
    const k = c.frame === 0 ? Math.floor(n * 0.38) : Math.floor(n * 0.46);
    const kx = pts[k * 2];
    const ky = pts[k * 2 + 1];
    p.dot(kx, ky - w * 0.8, w * 0.38, SKIN);
    p.dot(kx, ky - w * 1.05, w * 0.4, ORANGE);
    p.dot(kx - 2, ky - w * 0.82, 1.6, EYE);
    p.dot(kx + 4, ky - w * 0.82, 1.6, EYE);
  }
}

function splash(p: Pen, x: number, y: number, s: number, frame: number): void {
  const k = frame === 0 ? 1 : 0.72;
  const j = frame === 0 ? 0 : 1;
  p.ell(x, y, 26 * s, 9 * s, WHITE);
  p.cap(x - 18 * s, y - 4 * s, x - (22 + 8 * k) * s, y - (30 * k + 8) * s, 7 * s, WHITE);
  p.cap(x + 18 * s, y - 4 * s, x + (22 + 8 * k) * s, y - (30 * k + 8) * s, 7 * s, WHITE);
  p.cap(x, y - 6 * s, x + (j ? 4 : -4) * s, y - (44 - 12 * j) * s, 8 * s, WHITE);
  if (p.inkPass) return;
  p.oval(x, y + 1, 24 * s, 6 * s, 0xcff6ff);
  for (const [dx, dy, r] of [
    [-34, -30, 3.5],
    [36, -26, 3.5],
    [-8, -56, 3],
    [14, -50, 4],
    [-26, -48, 2.5],
  ]) {
    const w = j ? -1 : 1;
    p.dot(x + dx * s * (w > 0 ? 1 : 0.85), y + dy * s * (j ? 0.85 : 1), r * s, WHITE);
  }
}

function tower(p: Pen, c: ArtCtx, cx: number, top: number, w: number): void {
  const l = cx - w / 2;
  const r = cx + w / 2;
  // legs and cross-braces
  p.rect(l, top, 10, -top, 0xfff0a8);
  p.rect(r - 10, top, 10, -top, 0xfff0a8);
  const steps = Math.floor(-top / 44);
  for (let i = 0; i < steps; i++) {
    const y0 = top + 16 + i * 44;
    p.line(l + 5, y0 + 44, r - 5, y0, 0xffffff, 6);
  }
  // platform
  p.rrect(cx - w / 2 - 22, top - 10, w + 44, 20, 8, PINK);
  // railing posts
  for (const dx of [-w / 2 - 14, w / 2 + 14, 0]) p.rect(cx + dx - 3, top - 46, 6, 38, WHITE);
  p.rrect(cx - w / 2 - 20, top - 52, w + 40, 8, 4, YELLOW);
  // umbrella roof
  p.rect(cx - 3, top - 118, 6, 70, 0x9aa7c7);
  p.poly([cx - w / 2 - 30, top - 100, cx, top - 150, cx + w / 2 + 30, top - 100, cx + w / 2 + 12, top - 90, cx, top - 98, cx - w / 2 - 12, top - 90], RED);
  p.c(cx, top - 154, 7, YELLOW);
  if (p.inkPass) return;
  p.fill([cx - 14, top - 130, cx, top - 150, cx + 14, top - 130, cx + 4, top - 99, cx - 4, top - 99], WHITE);
  p.fill([cx - w / 2 - 30, top - 100, cx - 14, top - 130, cx - 4, top - 99, cx - w / 2 - 12, top - 90], WHITE);
  p.rect(cx + w / 2 - 6, top, 6, -top, SHADE, 0.12);
  p.rect(cx - w / 2 - 18, top - 5, w + 36, 5, WHITE, 0.45);
  p.dot(cx - 2, top - 146, 2.5, WHITE, 0.7);
  if (c.night) {
    p.glow(cx, top - 80, 70, 0xffd668, 0.3);
    p.glow(cx - w / 2 - 14, top - 52, 14, 0xffffff, 0.55);
    p.glow(cx + w / 2 + 14, top - 52, 14, 0xffffff, 0.55);
  }
}

function pool(p: Pen, c: ArtCtx, cx: number, cy: number, rx: number, ry: number): void {
  p.ell(cx, cy, rx + 10, ry + 8, WHITE);
  p.ell(cx, cy + 3, rx, ry, WATER);
  if (p.inkPass) return;
  p.oval(cx, cy + ry * 0.35, rx * 0.8, ry * 0.5, DEEP, 0.4);
  const o = c.frame === 0 ? 0 : 14;
  for (let i = -2; i <= 2; i++) {
    const wx = cx + i * rx * 0.36 + o - 7;
    p.stroke([wx - 14, cy + (i % 2 ? 2 : -4), wx - 5, cy - 3 + (i % 2 ? 2 : -4), wx + 5, cy + (i % 2 ? 2 : -4), wx + 14, cy + 2 + (i % 2 ? 2 : -4)], WHITE, 2.6, 0.7);
  }
  p.oval(cx - rx * 0.55, cy - ry * 0.35, rx * 0.16, 3, WHITE, 0.6);
  if (c.night) p.glow(cx, cy, rx * 0.9, 0x7ff6ff, 0.35);
}

function duck(p: Pen, x: number, y: number, s: number, frame: number): void {
  const by = y + (frame === 0 ? 0 : 3);
  p.ell(x, by, 30 * s, 17 * s, YELLOW);
  p.c(x + 14 * s, by - 20 * s, 15 * s, YELLOW);
  p.poly([x + 25 * s, by - 22 * s, x + 40 * s, by - 18 * s, x + 25 * s, by - 13 * s], ORANGE);
  p.ell(x - 28 * s, by - 8 * s, 8 * s, 6 * s, YELLOW);
  if (p.inkPass) return;
  p.dot(x + 17 * s, by - 24 * s, 2.3 * s, EYE);
  p.oval(x - 4 * s, by + 2 * s, 16 * s, 8 * s, 0xffb300, 0.7);
  p.oval(x - 12 * s, by - 8 * s, 6 * s, 3 * s, WHITE, 0.7);
  p.oval(x + 2 * s, by + 16 * s, 34 * s, 5 * s, WHITE, 0.6);
}

function ring(p: Pen, x: number, y: number, r: number, c1: number, c2: number): void {
  p.c(x, y, r, c1);
  p.c(x, y, r * 0.5, 0xc7f4ff, 0.6);
  p.arc(x, y, r * 0.75, 0, TAU, c1, r * 0.5);
  if (p.inkPass) return;
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + 0.4;
    p.arc(x, y, r * 0.75, a, a + 0.8, c2, r * 0.5);
  }
  p.arc(x, y, r * 0.75, 3.6, 4.4, WHITE, r * 0.12, 0.6);
}

function frond(p: Pen, x: number, y: number, ang: number, len: number, droop: number, col: number, rib: number): void {
  const n = 10;
  const top: number[] = [];
  const bot: number[] = [];
  const mid: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const cx = x + Math.cos(ang) * len * t;
    const cy = y + Math.sin(ang) * len * t + droop * t * t;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len + 2 * droop * t;
    const L = Math.hypot(dx, dy) || 1;
    const w = 15 * Math.sin(Math.PI * Math.pow(t, 0.75)) + 0.5;
    top.push(cx - (dy / L) * w, cy + (dx / L) * w);
    bot.push(cx + (dy / L) * w, cy - (dx / L) * w);
    mid.push(cx, cy);
  }
  const pts = [...top];
  for (let i = n; i >= 0; i--) pts.push(bot[i * 2], bot[i * 2 + 1]);
  p.poly(pts, col);
  if (p.inkPass) return;
  p.stroke(mid, rib, 2.4, 0.8);
}

function palm(p: Pen, c: ArtCtx, x: number, h: number, lean: number): void {
  const sc = h / 126;
  const dir = lean < 0 ? -1 : 1;
  const E = [dir * Math.abs(lean) * 1.6, -h];
  const C = [dir * 3, -h * 0.6];
  const n = 9;
  const seg: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    seg.push(x + 2 * u * t * C[0] + t * t * E[0], 2 * u * t * C[1] + t * t * E[1]);
  }
  const rad = (i: number): number => (9 - (i / n) * 3.2) * sc * 0.8;
  for (let i = 0; i < n; i++) p.cap(seg[i * 2], seg[i * 2 + 1], seg[i * 2 + 2], seg[i * 2 + 3], rad(i), 0xb47d4c);
  const cx = x + E[0];
  const cy = E[1];
  const dr = (c.frame === 0 ? 40 : 52) * sc * 0.8;
  const k = 1.3 * sc * 0.8;
  for (const a of [-2.1, -1.0]) frond(p, cx, cy, a, 66 * k, 24 * k, 0x3fc16a, 0x2a9a50);
  const angs = [-2.95, -2.35, -1.75, -1.4, -0.8, -0.2];
  const lens = [66, 64, 52, 52, 64, 66];
  for (let i = 0; i < 6; i++) frond(p, cx, cy, angs[i], lens[i] * k, dr, i % 2 ? 0x7be07a : GREEN, 0x2a9a50);
  for (const [dx, dy] of [[-7, 8], [6, 9], [0, 14]]) p.c(cx + dx * sc * 0.8, cy + dy * sc * 0.8, 6 * sc * 0.8, 0x6b4423);
  if (p.inkPass) return;
  for (let i = 1; i < n; i++) {
    const r = rad(i);
    p.stroke([seg[i * 2] - r * 0.95, seg[i * 2 + 1] + 1.5, seg[i * 2], seg[i * 2 + 1] + 3, seg[i * 2] + r * 0.95, seg[i * 2 + 1] + 1.5], 0x8a5a36, 2);
    p.dot(seg[i * 2] - r * 0.4, seg[i * 2 + 1] - 3, 1.4, WHITE, 0.35);
  }
  for (let i = 0; i < n; i++) p.line(seg[i * 2] + rad(i) * 0.55, seg[i * 2 + 1], seg[i * 2 + 2] + rad(i + 1) * 0.55, seg[i * 2 + 3], SHADE, 3, 0.12);
}

function umbrella(p: Pen, x: number, h: number, col: number): void {
  p.rect(x - 3, -h, 6, h, WHITE);
  p.poly([x - 56, -h + 8, x - 40, -h - 22, x, -h - 40, x + 40, -h - 22, x + 56, -h + 8, x + 38, -h + 2, x + 19, -h + 8, x, -h + 2, x - 19, -h + 8, x - 38, -h + 2], col);
  p.c(x, -h - 42, 4, WHITE);
  if (p.inkPass) return;
  p.fill([x - 19, -h + 8, x - 40, -h - 22, x - 14, -h - 36, x, -h - 40, x, -h + 2], WHITE);
  p.fill([x + 19, -h + 8, x + 40, -h - 22, x + 14, -h - 36, x, -h - 40, x, -h + 2], WHITE, 0.0);
  p.oval(x - 26, -h - 20, 10, 4, WHITE, 0.5);
}

function gate(p: Pen, c: ArtCtx): void {
  const px = [-170, 120];
  for (const x of px) {
    p.rrect(x, -230, 50, 230, 10, WHITE);
    p.rrect(x - 8, -12, 66, 14, 4, 0xe6dcff);
    p.rrect(x - 6, -242, 62, 18, 6, TEAL);
  }
  // wave-shaped beam: bumpy top
  const top: number[] = [];
  const bot: number[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = -190 + 380 * t;
    top.push(x, -262 - 12 * Math.sin(t * TAU * 3) - 22 * Math.sin(t * Math.PI));
  }
  for (let i = 20; i >= 0; i--) {
    const t = i / 20;
    bot.push(-190 + 380 * t, -214 + 8 * Math.sin(t * Math.PI));
  }
  p.poly([...top, ...bot], BLUE);
  p.rrect(-150, -262, 300, 36, 16, TEAL);
  // foam crest circles
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = -184 + 368 * t;
    const y = -262 - 12 * Math.sin(t * TAU * 3) - 22 * Math.sin(t * Math.PI) - 2;
    p.c(x, y, 12 + (i % 2) * 3, WHITE);
  }
  // big beach ball on top
  p.c(0, -336, 42, WHITE);
  if (p.inkPass) return;
  const bx = 0;
  const by = -336;
  const R = 42;
  const seg = (a0: number, a1: number, col: number): void => {
    p.fill([bx, by, bx + Math.cos(a0) * R, by + Math.sin(a0) * R, bx + Math.cos((a0 + a1) / 2) * R, by + Math.sin((a0 + a1) / 2) * R, bx + Math.cos(a1) * R, by + Math.sin(a1) * R], col);
  };
  const r0 = c.frame === 0 ? 0 : 0.35;
  seg(r0, r0 + 1.0, RED);
  seg(r0 + 2.09, r0 + 3.09, YELLOW);
  seg(r0 + 4.18, r0 + 5.18, BLUE);
  p.c(bx, by, 7, WHITE);
  p.oval(bx - 16, by - 18, 9, 6, WHITE, 0.7);
  // pillar stripes (waves)
  for (const x of px) {
    for (let i = 0; i < 5; i++) {
      const y0 = -206 + i * 40;
      p.stroke([x, y0, x + 12, y0 - 8, x + 25, y0, x + 38, y0 + 8, x + 50, y0], i % 2 ? BLUE : TEAL, 8);
    }
    p.rect(x + 38, -230, 12, 218, SHADE, 0.1);
    p.rect(x + 6, -230, 5, 218, WHITE, 0.6);
  }
  // sign on the beam
  p.rect(-174, -218, 348, 4, SHADE, 0.12);
  for (let i = -6; i <= 6; i++) {
    const bxx = i * 24;
    p.dot(bxx, -225, 3.4, i % 2 ? WHITE : YELLOW);
    if (c.night) p.glow(bxx, -225, 14, 0xffd668, 0.5);
  }
  // fish and bubbles on the beam
  p.star(0, -244, 13, 0.5, YELLOW);
  p.star(-70, -244, 8, 0.5, WHITE);
  p.star(70, -244, 8, 0.5, WHITE);
  p.dot(-110, -246, 5, WHITE, 0.7);
  p.dot(-122, -238, 3, WHITE, 0.7);
  p.dot(110, -246, 5, WHITE, 0.7);
  p.dot(122, -238, 3, WHITE, 0.7);
  if (c.night) {
    p.glow(-145, -242, 40, 0x7ff6ff, 0.4);
    p.glow(145, -242, 40, 0x7ff6ff, 0.4);
    p.glow(0, -336, 60, 0xffd668, 0.3);
  }
}

function lifebuoy(p: Pen, x: number, y: number, r: number): void {
  p.line(x, y - r - 2, x, y - r - 16, 0x9aa7c7, 3);
  ring(p, x, y, r, WHITE, RED);
}

export function drawAqua(p: Pen, c: ArtCtx): void {
  // ground: grass and sand path
  p.oval(-250, 6, 190, 18, GRASS, 0.7);
  p.oval(260, 6, 190, 18, GRASS, 0.7);
  p.oval(0, 10, 150, 20, SAND);

  // back row: right small tower + slide, left big tower
  const T1 = -250;
  const T2 = 280;
  // pools (low)
  pool(p, c, -190, -10, 130, 22);
  pool(p, c, 290, -10, 70, 16);

  // slides
  const s1 = slidePts(T1 + 6, -388, -122, -30, 70, 1.0);
  const s2 = slidePts(T1 - 6, -380, -334, -30, -50, 1.5);
  const s3 = slidePts(T1, -350, -228, -22, 100, 2.0);
  const s4 = slidePts(T2 + 6, -250, 232, -24, 36, 1.0);
  tower(p, c, T1, -380, 70);
  tower(p, c, T2, -240, 50);
  tube(p, s2, YELLOW, 24, c, false);
  tube(p, s3, BLUE, 24, c, true);
  tube(p, s1, PINK, 26, c, false);
  tube(p, s4, ORANGE, 22, c, true);
  // splashes at the exits
  splash(p, -122, -26, 1.0, c.frame);
  splash(p, -330, -26, 0.8, c.frame);
  splash(p, 232, -20, 0.8, c.frame);

  // pool toys
  duck(p, -214, -30, 0.9, c.frame);
  ring(p, 310, -20, 18, PINK, WHITE);

  // palms, umbrella, loungers
  palm(p, c, -352, 190, -18);
  palm(p, c, 352, 220, 14);
  umbrella(p, 236, 104, RED);

  // entrance
  gate(p, c);
  lifebuoy(p, -146, -150, 24);
  lifebuoy(p, 146, -150, 24);

  if (p.inkPass) return;
  p.dot(-70, 4, 4, YELLOW);
  p.dot(60, 5, 4, PINK);
  p.dot(-30, 7, 3, BLUE);
  p.dot(95, 7, 3, TEAL);
  p.dot(-96, 6, 3, SNOW);
  p.dot(-60, 9, 2.4, PURPLE);
  p.dot(40, 8, 2.4, ORANGE);
  if (c.night) p.glow(0, -60, 90, 0x7ff6ff, 0.22);
}
