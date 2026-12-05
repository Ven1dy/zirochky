/** Candy land biome: lollipop, candy cane, gingerbread house, cupcake, gumdrops, ice cream, donut, candy hill, marshmallows. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const SNOWC = 0xfbfdff;
const SHADE = 0x2a2140;

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function halfDome(rx: number, ry: number, cx: number, cy: number, n = 14): number[] {
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    pts.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  return pts;
}

const SPRINKLE = [0xff4d7a, 0xffd23f, 0x3d8bff, 0x3cb44a, 0xffffff, 0xff9f1c];

function sprinkle(p: Pen, x: number, y: number, a: number, col: number, l = 4.5): void {
  p.stroke([x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l], col, 2.6);
}

// --- lollipop ----------------------------------------------------------------
const POPS = [0xff6fa5, 0x5fd0ff, 0xffd23f, 0x9be564, 0xb48cff];

function drawLollipop(p: Pen, c: ArtCtx): void {
  const col = POPS[c.tint % 5];
  p.rrect(-4, -84, 8, 84, 3, 0xfff4e6);
  p.c(0, -110, 40, col);
  p.poly([0, -78, -16, -86, -16, -70], 0xff4d5a);
  p.poly([0, -78, 16, -86, 16, -70], 0xff4d5a);
  p.c(0, -78, 5, 0xe23b4c);
  if (p.inkPass) return;
  const pts: number[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const a = t * TAU * 2.6;
    const r = 3 + t * 31;
    pts.push(Math.cos(a) * r, -110 + Math.sin(a) * r);
  }
  p.stroke(pts, 0xffffff, 6.5);
  p.stroke([2, -78, 8, 0], SHADE, 2, 0.1);
  p.rect(2, -78, 2.5, 76, SHADE, 0.1);
  p.oval(14, -100, 24, 34, SHADE, 0.1);
  p.oval(-16, -126, 9, 5, 0xffffff, 0.5);
  p.dot(-24, -104, 3, 0xffffff, 0.5);
  if (c.winter) p.snowtop(0, -110, 40);
}

// --- candy cane --------------------------------------------------------------
function canePath(): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (let y = 0; y > -98; y -= 3) pts.push({ x: 0, y });
  const r = 20;
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    pts.push({ x: -r + Math.cos(a) * r, y: -98 - Math.sin(a) * r });
  }
  for (let y = -98; y < -88; y += 3) pts.push({ x: -2 * r, y });
  return pts;
}

function drawCandyCane(p: Pen, c: ArtCtx): void {
  const path = canePath();
  const col = c.tint % 2 === 0 ? 0xe84a5f : 0x3cb44a;
  const hw = 8;
  for (const q of path) p.c(q.x, q.y, hw, 0xfffaf0);
  if (p.inkPass) return;
  // stripes: quads between sampled points, slanted
  const n = path.length;
  const norm = (i: number) => {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    return { nx: -dy / l, ny: dx / l };
  };
  for (let i = 1; i < n - 5; i += 8) {
    const j = Math.min(n - 1, i + 3);
    const k = Math.min(n - 1, i + 6);
    const a = norm(i);
    const b = norm(j);
    const d = norm(k);
    const P = path[i];
    const Q = path[j];
    const R = path[k];
    p.fill(
      [P.x + a.nx * hw, P.y + a.ny * hw, Q.x + b.nx * hw, Q.y + b.ny * hw, R.x - d.nx * hw, R.y - d.ny * hw, Q.x - b.nx * hw, Q.y - b.ny * hw],
      col,
    );
  }
  // highlight along the path
  p.stroke(
    path.flatMap((q, i) => {
      const nm = norm(i);
      return [q.x - nm.nx * 4, q.y - nm.ny * 4];
    }),
    0xffffff,
    2.2,
    0.45,
  );
  // bow near the base
  p.poly([0, -62, -17, -72, -17, -52], col);
  p.poly([0, -62, 17, -72, 17, -52], col);
  p.dot(0, -62, 5, 0xffd23f);
}

// --- gingerbread house -------------------------------------------------------
function drawGingerHouse(p: Pen, c: ArtCtx): void {
  const wall = 0xc98a4b;
  const roof = 0x8a5236;
  p.rect(20, -104, 14, 30, 0xfff4e6);
  p.rect(-44, -56, 88, 56, wall);
  p.poly([-58, -50, 58, -50, 0, -110], roof);
  p.rrect(-11, -34, 22, 34, 11, 0xff7aa8);
  p.win(-36, -44, 18, 18, 6, -1);
  p.win(18, -44, 18, 18, 6, -1);
  if (p.inkPass) return;
  const w = 0xfffaf0;
  // chimney stripes
  p.rect(20, -98, 14, 4, 0xe84a5f);
  p.rect(20, -88, 14, 4, 0xe84a5f);
  // wall icing zigzag + trim
  const zig: number[] = [];
  for (let i = 0; i <= 11; i++) zig.push(-44 + i * 8, -56 + (i % 2) * 8);
  p.stroke(zig, w, 3);
  p.stroke([-44, -3, 44, -3], w, 3);
  p.stroke([-44, -56, -44, 0], w, 3);
  p.stroke([44, -56, 44, 0], w, 3);
  // window frames and door
  for (const x of [-36, 18]) {
    p.stroke([x - 1, -45, x + 19, -45, x + 19, -25, x - 1, -25], w, 2.5, 1, true);
    p.stroke([x + 9, -44, x + 9, -26], w, 2);
  }
  p.stroke([-11, -22, 11, -22], w, 2.5);
  p.dot(5, -17, 2.2, 0xffd23f);
  // roof icing scallops
  for (let i = 0; i < 8; i++) {
    const x = -56 + i * 14.5;
    p.dot(x, -50, 5.5, w);
  }
  p.stroke([-52, -52, 0, -108], w, 3.5);
  p.stroke([52, -52, 0, -108], w, 3.5);
  // gumdrops
  const gd = [0xff4d5a, 0x3cb44a, 0xffd23f, 0x4a90e2, 0xc084fc, 0xff9f1c];
  const spots = [
    [-26, -64],
    [-8, -74],
    [10, -62],
    [-10, -56],
    [28, -58],
    [0, -92],
    [-36, -55],
  ];
  spots.forEach(([x, y], i) => {
    p.dot(x, y, 4.8, gd[i % 6]);
    p.dot(x - 1.5, y - 1.5, 1.5, 0xffffff, 0.7);
  });
  p.rect(26, -56, 18, 56, SHADE, 0.1);
  p.fill([0, -110, 58, -50, 12, -50], SHADE, 0.14);
  p.rect(-42, -54, 3, 50, 0xffffff, 0.22);
  if (c.winter) {
    p.fill([-34, -64, 34, -64, 0, -104], w);
    for (let i = 0; i < 6; i++) p.dot(-30 + i * 12, -62, 6, w);
    p.oval(27, -105, 9, 4, SNOWC);
  }
}

// --- cupcake -----------------------------------------------------------------
const FROST = [0xff9ec4, 0x9be8c8, 0xc8a8ff, 0xffe27a, 0xb07a55];
const CUPS = [0x4aa3ff, 0xff7aa8, 0x3cb4a0, 0xff9f1c, 0xe84a5f];

function drawCupcake(p: Pen, c: ArtCtx): void {
  const fr = FROST[c.tint % 5];
  const cup = CUPS[c.tint % 5];
  p.poly([-38, -46, 38, -46, 28, 0, -28, 0], cup);
  p.ell(0, -52, 46, 15, fr);
  p.ell(0, -68, 36, 13, fr);
  p.ell(0, -83, 24, 11, fr);
  p.poly([-10, -88, 10, -88, 0, -104], fr);
  p.c(0, -104, 9, 0xff3d55);
  p.line(0, -112, 6, -122, 0x6f9e3c, 2.5);
  if (p.inkPass) return;
  for (let i = 0; i < 6; i += 2) {
    const a = -38 + i * 12.67;
    const b = -28 + i * 9.33;
    p.fill([a, -46, a + 12.67, -46, b + 9.33, 0, b, 0], 0xffffff, 0.4);
  }
  p.stroke([-38, -46, 38, -46], SHADE, 2, 0.12);
  p.fill([20, -46, 38, -46, 28, 0, 18, 0], SHADE, 0.14);
  // frosting swirls and shading
  p.oval(14, -50, 24, 8, SHADE, 0.12);
  p.oval(12, -66, 18, 6, SHADE, 0.1);
  for (const [y, rx] of [
    [-54, 40],
    [-69, 30],
    [-84, 19],
  ]) p.stroke([-rx, y + 2, -rx * 0.4, y + 5, rx * 0.2, y + 5.5, rx * 0.7, y + 3], 0xffffff, 2.6, 0.4);
  p.oval(-18, -60, 8, 3.5, 0xffffff, 0.5);
  p.dot(-3, -108, 2.5, 0xffffff, 0.7);
  const r = rng(7);
  for (let i = 0; i < 12; i++) {
    const t = r();
    const y = -52 - t * 36;
    const half = 40 - t * 22;
    sprinkle(p, (r() * 2 - 1) * half * 0.8, y + (r() - 0.5) * 6, r() * Math.PI, SPRINKLE[i % 6], 3.6);
  }
}

// --- gumdrops ----------------------------------------------------------------
function gumdrop(p: Pen, x: number, rx: number, ry: number, col: number): void {
  const pts = halfDome(rx, ry, x, 0);
  p.poly(pts, col);
}

function drawGumdrops(p: Pen): void {
  const items: [number, number, number, number, number][] = [
    [-2, 21, 40, 0xffd23f, 0],
    [-24, 23, 34, 0xff4d7a, 1],
    [24, 25, 29, 0x3cc86a, 2],
  ];
  const cols = items.map((i) => i[3]);
  items.forEach(([x, rx, ry, col]) => gumdrop(p, x, rx, ry, col));
  if (p.inkPass) return;
  const r = rng(11);
  items.forEach(([x, rx, ry], k) => {
    p.oval(x + rx * 0.45, -ry * 0.35, rx * 0.5, ry * 0.5, SHADE, 0.12);
    p.oval(x - rx * 0.4, -ry * 0.65, rx * 0.22, ry * 0.2, 0xffffff, 0.55);
    p.dot(x - rx * 0.62, -ry * 0.4, 2.2, 0xffffff, 0.5);
    p.stroke([x - rx + 2, -3, x + rx - 2, -3], cols[k], 3);
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI;
      const rr = 0.35 + r() * 0.55;
      p.dot(x - Math.cos(a) * rx * rr, -Math.sin(a) * ry * rr, 1.3, 0xffffff, 0.55);
    }
  });
}

// --- ice cream ---------------------------------------------------------------
const SCOOPS: number[][] = [
  [0xff9ec4, 0xa8ecd0, 0xfff1c9],
  [0xa9744f, 0xfff1c9, 0xff7aa0],
  [0x8fd0ff, 0xffe27a, 0xd2b0ff],
];

function drawIceCream(p: Pen, c: ArtCtx): void {
  const s = SCOOPS[c.tint % 3];
  const conePts = [-88, -196, 88, -196, 0, 0];
  p.poly(conePts, 0xe9b46a);
  p.rrect(-100, -214, 200, 26, 12, 0xd99a50);
  const layers: [number, number, number, number][] = [
    [-232, 168, 66, 0],
    [-306, 134, 62, 1],
    [-368, 98, 56, 2],
  ];
  const drips: number[][] = [
    [-120, 34, -70, 54, -10, 28, 52, 46, 112, 30],
    [-90, 30, -30, 46, 36, 26, 88, 40],
    [-60, 26, 0, 38, 56, 22],
  ];
  // waffle texture
  if (!p.inkPass) {
    for (let k = -3; k <= 3; k++) p.stroke([k * 26, -196, 0, 0], 0xb87a30, 2.4);
    for (let y = -170; y < -20; y += 34) {
      const hh = (88 * -y) / 196;
      p.stroke([-hh, y, hh, y], 0xb87a30, 2.4);
    }
    p.fill([20, -196, 88, -196, 0, 0, 6, -80], SHADE, 0.14);
    p.rect(-100, -214, 200, 6, 0xffffff, 0.3);
  }
  layers.forEach(([cy, rx, ry, i]) => {
    p.ell(0, cy, rx, ry, s[i]);
    for (let k = 0; k < 7; k++) p.c(-rx * 0.84 + (k * rx * 1.68) / 6, cy + ry * 0.62, 20 - (k % 2) * 2, s[i]);
    for (let k = 0; k < drips[i].length; k += 2) {
      const x = drips[i][k] * (rx / [168, 134, 98][i]);
      p.cap(x, cy + ry * 0.5, x, cy + ry * 0.5 + drips[i][k + 1], 11, s[i]);
    }
    if (p.inkPass) return;
    p.oval(rx * 0.35, cy + ry * 0.15, rx * 0.6, ry * 0.5, SHADE, 0.1);
    p.oval(-rx * 0.42, cy - ry * 0.4, rx * 0.2, ry * 0.2, 0xffffff, 0.45);
    p.stroke([-rx * 0.5, cy - ry * 0.15, -rx * 0.1, cy - ry * 0.28, rx * 0.4, cy - ry * 0.2], 0xffffff, 3, 0.3);
    const r = rng(40 + i);
    for (let k = 0; k < 8; k++) sprinkle(p, (r() * 2 - 1) * rx * 0.7, cy + (r() * 2 - 1) * ry * 0.4, r() * Math.PI, SPRINKLE[(k + i) % 6], 5);
  });
  p.c(0, -422, 17, 0xff3d55);
  p.line(0, -436, 14, -452, 0x6f9e3c, 4);
  if (p.inkPass) return;
  p.dot(-5, -426, 4, 0xffffff, 0.7);
}

// --- donut -------------------------------------------------------------------
const GLAZE = [0xff8fb8, 0x8b5a3c, 0x9be8d0, 0xc9a7ff];

function drawDonut(p: Pen, c: ArtCtx): void {
  const cy = -72;
  p.arc(0, cy, 48, 0, TAU, 0xe8b073, 46);
  if (p.inkPass) return;
  p.arc(0, cy + 8, 48, 0.1, Math.PI - 0.1, SHADE, 36, 0.1);
  const pts: number[] = [];
  const n = 56;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    pts.push(Math.cos(a) * (46.5 + Math.sin(a * 6) * 2.4), cy - 3 + Math.sin(a) * (46.5 + Math.sin(a * 6) * 2.4));
  }
  p.stroke(pts, GLAZE[c.tint % 4], 37, 1, true);
  const r = rng(5);
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU;
    const rr = 46.5 + (r() - 0.5) * 22;
    sprinkle(p, Math.cos(a) * rr, cy - 3 + Math.sin(a) * rr, r() * Math.PI, SPRINKLE[i % 6], 4);
  }
  const hl: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 1.05 + (i / 10) * 0.7;
    hl.push(Math.cos(a) * 52, cy - 3 + Math.sin(a) * 52);
  }
  p.stroke(hl, 0xffffff, 4, 0.55);
  p.dot(-30, cy - 38, 2.5, 0xffffff, 0.6);
}

// --- candy hill --------------------------------------------------------------
const HILLS = [
  { fr: 0xffa8cc, hi: 0xffd0e4 },
  { fr: 0xa8ecd0, hi: 0xd0fbea },
  { fr: 0xfff1c9, hi: 0xffffff },
];

function drawCandyHill(p: Pen, c: ArtCtx): void {
  const h = HILLS[c.tint % 3];
  p.rrect(-290, -34, 580, 34, 12, 0xf2c98a);
  p.poly([...halfDome(290, 150, 0, -30), 290, -30], h.fr);
  const drip = rng(3);
  const ds: number[] = [];
  for (let x = -270; x <= 270; x += 36) {
    const len = 8 + drip() * 22;
    ds.push(x, len);
    p.cap(x, -32, x, -32 + len, 10, h.fr);
  }
  const top = c.tint % 2 === 0;
  if (top) {
    p.c(0, -172, 16, 0xff3d55);
    p.line(0, -186, 12, -198, 0x6f9e3c, 3.5);
  } else {
    p.rrect(-3, -230, 6, 66, 3, 0xfff4e6);
    p.c(0, -226, 24, 0xff6fa5);
  }
  if (p.inkPass) return;
  for (let i = 0; i < 6; i++) p.stroke([-282 + i * 100, -8, -282 + i * 100 + 40, -8], 0xd9a860, 3, 0.7);
  for (const [k, w] of [
    [0.82, 6],
    [0.6, 5],
    [0.38, 4],
  ]) {
    const pts: number[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * (1.12 + (i / 20) * 0.76);
      pts.push(Math.cos(a) * 290 * k, -22 + Math.sin(a) * 150 * k);
    }
    p.stroke(pts, h.hi, w, 0.55);
  }
  p.oval(120, -70, 120, 55, SHADE, 0.08);
  p.oval(-120, -120, 36, 14, 0xffffff, 0.4);
  const r = rng(21);
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI;
    const rr = Math.sqrt(r()) * 0.9;
    const x = Math.cos(a) * 290 * rr * -1;
    const y = -26 - Math.sin(a) * 150 * rr;
    if (y < -165 && Math.abs(x) < 20) continue;
    sprinkle(p, x, y, r() * Math.PI, SPRINKLE[i % 6], 6);
  }
  if (top) p.dot(-5, -176, 4, 0xffffff, 0.7);
  else {
    const sp: number[] = [];
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * TAU * 2;
      const rr = (i / 30) * 21;
      sp.push(Math.cos(a) * rr, -226 + Math.sin(a) * rr);
    }
    p.stroke(sp, 0xffffff, 4);
  }
}

// --- marshmallows ------------------------------------------------------------
function drawMarshmallows(p: Pen): void {
  const items: [number, number, number, number, number][] = [
    [-24, 0, 30, 28, 0xffc7dc],
    [8, 0, 30, 28, 0xfffaf0],
    [-8, -26, 28, 26, 0xc8f1dd],
    [34, 0, 24, 24, 0xfff0b8],
  ];
  for (const [x, y, w, h, col] of items) p.rrect(x - w / 2, y - h, w, h, 10, col);
  if (p.inkPass) return;
  for (const [x, y, w, h] of items) {
    p.rect(x + w * 0.2, y - h + 3, w * 0.3, h - 6, SHADE, 0.08);
    p.oval(x - w * 0.22, y - h * 0.7, 2.5, 6, 0xffffff, 0.65);
    p.stroke([x - w * 0.35, y - h + 5, x + w * 0.35, y - h + 5], SHADE, 1.6, 0.12);
  }
  p.eyes(-16, 4, 2.6, 8);
  p.smile(8, -13, 3, 1.4);
}

export const CANDY_ART: ArtRegistry = {
  lollipop: { draw: drawLollipop, shadow: 22, tints: 5, seasonal: true },
  candy_cane: { draw: drawCandyCane, shadow: 22, tints: 2 },
  ginger_house: { draw: drawGingerHouse, shadow: 56, seasonal: true, night: true },
  cupcake: { draw: drawCupcake, shadow: 46, tints: 5 },
  gumdrops: { draw: (p) => drawGumdrops(p), shadow: 44 },
  ice_cream: { draw: drawIceCream, shadow: 0, tints: 3 },
  donut: { draw: drawDonut, shadow: 52, tints: 4 },
  candy_hill: { draw: drawCandyHill, shadow: 0, tints: 3 },
  marshmallows: { draw: (p) => drawMarshmallows(p), shadow: 40 },
};
