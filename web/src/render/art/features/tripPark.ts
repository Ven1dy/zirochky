/** «Подорож» destination: the amusement park at the end of the road (key 'dest:park'). Drawn with Pen, origin = ground point, Y down. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { EYE, SNOW } from '../Pen';
import type { ArtCtx } from '../types';

const SHADE = 0x2a2140;
const WHITE = 0xffffff;
const GRASS = 0x8fdc6a;
const PINK = 0xff6fa5;
const YELLOW = 0xffd23f;
const BLUE = 0x4db8ff;
const GREEN = 0x5fd37a;
const ORANGE = 0xff9a3c;
const PURPLE = 0xb583ff;
const RED = 0xff5a5a;
const CAB = [PINK, BLUE, YELLOW, GREEN, ORANGE, PURPLE, RED, 0x39d6c4];

function flag(p: Pen, x: number, y: number, len: number, col: number, frame: number): void {
  const k = frame === 0 ? 1 : -1;
  p.poly([x + 2, y, x + len * 0.5, y + 4 * k - 2, x + len, y + 2 * k + 6, x + len * 0.5, y + 22 + 3 * k, x + 2, y + 24], col);
}

/** Bunch of balloons on strings tied at (x, y). */
function balloons(p: Pen, x: number, y: number, h: number, cols: number[], frame: number): void {
  const sw = frame === 0 ? 1 : -1;
  const spots = [
    [-22, -h + 24],
    [22, -h + 14],
    [0, -h - 8],
  ];
  for (let i = 0; i < spots.length; i++) {
    const bx = x + spots[i][0] + sw * 3;
    const by = y + spots[i][1];
    p.line(x, y, bx, by + 24, 0x6b5a80, 2.4);
  }
  for (let i = 0; i < spots.length; i++) {
    const bx = x + spots[i][0] + sw * 3;
    const by = y + spots[i][1];
    p.ell(bx, by, 22, 27, cols[i % cols.length]);
    p.poly([bx - 5, by + 25, bx + 5, by + 25, bx, by + 33], cols[i % cols.length]);
  }
  if (p.inkPass) return;
  for (let i = 0; i < spots.length; i++) {
    const bx = x + spots[i][0] + sw * 3;
    const by = y + spots[i][1];
    p.oval(bx + 7, by + 8, 10, 14, SHADE, 0.12);
    p.oval(bx - 8, by - 10, 4.5, 8, WHITE, 0.65);
  }
}

function ferrisWheel(p: Pen, c: ArtCtx, cx: number, cy: number, r: number): void {
  const rot = c.frame === 0 ? 0 : 0.13;
  // A-frame legs
  p.line(cx - 6, cy, cx - 120, -262, 0x9aa7c7, 12);
  p.line(cx + 6, cy, cx + 120, -262, 0x9aa7c7, 12);
  // spokes + rim
  const n = CAB.length;
  for (let i = 0; i < n; i++) {
    const a = rot + (i * TAU) / n;
    p.line(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0xfff0a8, 5);
  }
  p.arc(cx, cy, r, 0, TAU, YELLOW, 9);
  p.arc(cx, cy, r * 0.55, 0, TAU, PINK, 6);
  // cabins hang from the rim
  for (let i = 0; i < n; i++) {
    const a = rot + (i * TAU) / n;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    p.line(px, py, px, py + 14, 0x6b5a80, 3);
    p.rrect(px - 15, py + 10, 30, 26, 9, CAB[i]);
  }
  p.c(cx, cy, 20, PINK);
  p.c(cx, cy, 9, YELLOW);
  if (p.inkPass) return;
  for (let i = 0; i < n; i++) {
    const a = rot + (i * TAU) / n;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    p.rect(px - 11, py + 17, 22, 12, GLASS_C, 0.85);
    p.rect(px - 17, py + 28, 34, 5, SHADE, 0.15);
    p.dot(px - 4, py + 22, 3.2, SKIN_C);
    p.dot(px + 6, py + 22, 3.2, SKIN_C);
    p.dot(px - 11, py + 14, 2.4, WHITE, 0.7);
    if (c.night) p.glow(px, py + 22, 24, 0xffd668, 0.45);
  }
  // rim bulbs
  for (let i = 0; i < 16; i++) {
    const a = rot + (i * TAU) / 16;
    const bx = cx + Math.cos(a) * r;
    const by = cy + Math.sin(a) * r;
    p.dot(bx, by, 3.4, c.night ? 0xffffff : 0xfff6c8);
    if (c.night) p.glow(bx, by, 14, 0xffd668, 0.5);
  }
  p.dot(cx - 6, cy - 7, 4, WHITE, 0.7);
}
const GLASS_C = 0xdff4ff;
const SKIN_C = 0xf7cfa6;

function carousel(p: Pen, c: ArtCtx, cx: number): void {
  // platform
  p.ell(cx, -14, 108, 20, 0xff7fb0);
  p.rect(cx - 108, -16, 216, 16, 0xff7fb0);
  p.ell(cx, 0, 108, 16, 0xff7fb0);
  // back poles
  for (const dx of [-82, -28, 28, 82]) p.rect(cx + dx - 4, -150, 8, 138, YELLOW);
  p.rect(cx - 9, -176, 18, 168, 0xfff0a8);
  // horses (simple cartoon ponies)
  const hs = [
    { x: -62, col: WHITE, bob: 0 },
    { x: 0, col: 0xffb86b, bob: 1 },
    { x: 62, col: 0xd9b3ff, bob: 0 },
  ];
  for (const h of hs) {
    const hx = cx + h.x;
    const hy = -66 - ((h.bob + c.frame) % 2) * 10;
    p.rect(hx - 3, -150, 6, hy + 150 + 10, YELLOW);
    p.rrect(hx - 22, hy - 12, 44, 26, 12, h.col);
    p.cap(hx - 14, hy + 10, hx - 14, hy + 32, 4.5, h.col);
    p.cap(hx + 14, hy + 10, hx + 14, hy + 32, 4.5, h.col);
    p.cap(hx + 14, hy - 8, hx + 26, hy - 28, 8, h.col);
    p.ell(hx + 31, hy - 29, 11, 8, h.col);
    p.poly([hx + 20, hy - 34, hx + 26, hy - 46, hx + 29, hy - 33], h.col);
  }
  // roof
  p.poly([cx - 126, -150, cx - 100, -168, cx + 100, -168, cx + 126, -150, cx + 108, -140, cx + 72, -150, cx + 36, -140, cx, -150, cx - 36, -140, cx - 72, -150, cx - 108, -140], 0xff5a8a);
  p.poly([cx - 112, -164, cx, -262, cx + 112, -164], 0xffffff);
  p.c(cx, -266, 9, YELLOW);
  if (p.inkPass) return;
  // roof stripes
  for (let i = 0; i < 5; i++) {
    const x0 = -112 + i * 45;
    if (i % 2 === 0) p.fill([cx + x0, -164, cx + x0 + 45, -164, cx, -262], i % 4 === 0 ? PINK : BLUE);
  }
  p.stroke([cx - 100, -156, cx + 100, -156], WHITE, 3, 0.6);
  for (let i = -4; i <= 4; i++) p.dot(cx + i * 24, -157, 3.4, i % 2 ? YELLOW : WHITE);
  p.rect(cx - 106, -9, 212, 4, WHITE, 0.4);
  flag(p, cx, -300, 34, RED, c.frame);
  p.line(cx, -266, cx, -300, 0x6b5a80, 3);
  // horse details
  for (const h of hs) {
    const hx = cx + h.x;
    const hy = -66 - ((h.bob + c.frame) % 2) * 10;
    p.dot(hx + 33, hy - 31, 2.4, EYE);
    p.rrect(hx - 10, hy - 6, 22, 7, 3, PINK, 0.9);
    p.stroke([hx + 19, hy - 36, hx + 14, hy - 22], PINK, 5);
    p.dot(hx + 40, hy - 26, 1.8, SHADE, 0.5);
  }
  if (c.night) {
    p.glow(cx, -100, 100, 0xffd668, 0.3);
    for (let i = -4; i <= 4; i++) p.glow(cx + i * 24, -157, 11, 0xffffff, 0.5);
  }
}

function coaster(p: Pen, c: ArtCtx, x0: number, x1: number): void {
  const pts: number[] = [];
  const top = -200;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const bump = Math.sin(t * Math.PI);
    const wave = 0.25 * Math.sin(t * Math.PI * 3);
    pts.push(x0 + (x1 - x0) * t, -34 + (top + 34) * Math.min(1, bump * (0.75 + wave)));
  }
  // supports
  for (let i = 1; i < 16; i += 2) {
    const sx = pts[i * 2];
    const sy = pts[i * 2 + 1];
    p.rect(sx - 4, sy, 8, -sy, 0xffb347);
  }
  p.line(x0, 0, x0, -34, 0xffb347, 8);
  // track
  for (let i = 0; i < 16; i++) p.line(pts[i * 2], pts[i * 2 + 1], pts[i * 2 + 2], pts[i * 2 + 3], 0x3d8bff, 9);
  // cart near the peak
  let pk = 0;
  for (let i = 0; i <= 16; i++) if (pts[i * 2 + 1] < pts[pk * 2 + 1]) pk = i;
  const cxp = pts[pk * 2] + (c.frame === 0 ? -14 : 14);
  const cyp = pts[pk * 2 + 1];
  p.rrect(cxp - 30, cyp - 26, 60, 24, 9, RED);
  p.c(cxp - 14, cyp - 34, 9, SKIN_C);
  p.c(cxp + 10, cyp - 34, 9, SKIN_C);
  if (p.inkPass) return;
  p.rect(cxp - 28, cyp - 12, 56, 4, SHADE, 0.15);
  p.dot(cxp - 11, cyp - 35, 1.6, EYE);
  p.dot(cxp - 17, cyp - 35, 1.6, EYE);
  p.dot(cxp + 13, cyp - 35, 1.6, EYE);
  p.dot(cxp + 7, cyp - 35, 1.6, EYE);
  p.dot(cxp - 20, cyp - 18, 3, WHITE, 0.7);
  p.arc(cxp - 14, cyp - 28, 5, 0.3, Math.PI - 0.3, EYE, 1.5, 0.8);
  for (let i = 0; i < 16; i++) p.line(pts[i * 2], pts[i * 2 + 1] - 2, pts[i * 2 + 2], pts[i * 2 + 3] - 2, WHITE, 1.8, 0.45);
}

function gate(p: Pen, c: ArtCtx): void {
  const px = [-170, 120];
  // pillars
  for (const x of px) {
    p.rrect(x, -250, 50, 250, 6, WHITE);
    p.rrect(x - 8, -12, 66, 14, 4, 0xe6dcff);
    p.rrect(x - 6, -262, 62, 18, 5, PINK);
  }
  // arch beam
  p.rrect(-182, -300, 364, 72, 30, YELLOW);
  p.rrect(-150, -282, 300, 38, 18, PINK);
  // stars on pillar tops
  p.star(-145, -300, 36, 0.5, YELLOW);
  p.star(145, -300, 36, 0.5, YELLOW);
  p.star(0, -330, 26, 0.5, BLUE);
  if (p.inkPass) return;
  // pillar stripes
  for (const x of px) {
    for (let i = 0; i < 5; i++) {
      const y0 = -230 + i * 46;
      p.fill([x, y0 + 8, x + 50, y0 - 8, x + 50, y0 + 14, x, y0 + 30], i % 2 ? BLUE : PINK);
    }
    p.rect(x + 36, -250, 14, 238, SHADE, 0.12);
    p.rect(x + 6, -250, 5, 238, WHITE, 0.6);
  }
  // beam decoration: big star + bulbs
  p.star(0, -262, 22, 0.5, YELLOW);
  p.star(-100, -262, 11, 0.5, WHITE);
  p.star(100, -262, 11, 0.5, WHITE);
  p.rect(-174, -240, 348, 5, SHADE, 0.15);
  p.oval(-130, -292, 30, 4, WHITE, 0.6);
  for (let i = -7; i <= 7; i++) {
    const bx = i * 22;
    p.dot(bx, -233, 3.4, i % 2 ? WHITE : 0xff8fb7);
    if (c.night) p.glow(bx, -233, 14, 0xffd668, 0.55);
  }
  // star highlights
  p.dot(-153, -312, 3.5, WHITE, 0.8);
  p.dot(137, -312, 3.5, WHITE, 0.8);
  if (c.night) {
    p.glow(-145, -300, 44, 0xffd668, 0.4);
    p.glow(145, -300, 44, 0xffd668, 0.4);
    p.glow(0, -262, 40, 0xffd668, 0.4);
  }
}

function bunting(p: Pen, c: ArtCtx): void {
  // sagging garland between the pillars, under the beam
  const cols = [RED, YELLOW, BLUE, GREEN, PINK, ORANGE];
  const x0 = -120;
  const x1 = 120;
  const sag = (x: number): number => -216 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 22;
  const sw = c.frame === 0 ? 1 : -1;
  for (let i = 0; i < 8; i++) {
    const a = x0 + 8 + i * 30;
    const b = a + 22;
    const m = (a + b) / 2;
    p.poly([a, sag(a), b, sag(b), m + sw * 2, sag(m) + 28], cols[i % cols.length]);
  }
  const pts: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const x = x0 + ((x1 - x0) * i) / 12;
    pts.push(x, sag(x));
  }
  if (p.inkPass) return;
  p.stroke(pts, 0x6b5a80, 2.4);
}

export function drawPark(p: Pen, c: ArtCtx): void {
  // ground: grass and path
  p.oval(-250, 6, 190, 18, GRASS, 0.7);
  p.oval(260, 6, 190, 18, GRASS, 0.7);
  p.oval(0, 10, 150, 20, 0xe6c79a);

  // back row
  coaster(p, c, 250, 450);
  carousel(p, c, -322);
  ferrisWheel(p, c, 0, -392, 96);
  // front
  gate(p, c);
  bunting(p, c);
  balloons(p, -214, -6, 120, [RED, YELLOW, BLUE], c.frame);
  balloons(p, 214, -6, 110, [GREEN, PINK, ORANGE], c.frame);

  if (p.inkPass) return;
  // sparkle confetti and flowers
  p.dot(-70, 4, 4, YELLOW);
  p.dot(60, 5, 4, PINK);
  p.dot(-30, 7, 3, BLUE);
  p.dot(95, 7, 3, YELLOW);
  p.dot(-96, 6, 3, SNOW);
  if (c.night) p.glow(0, -60, 90, 0xffd668, 0.25);
}
