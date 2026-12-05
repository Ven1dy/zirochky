/** Kingdom biome: castle, tower, tent, banner, topiary, fountain, unicorn, carriage, royal well. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { EYE } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const SNOWC = 0xfbfdff;
const SHADE = 0x2a2140;
const GOLD = 0xffd23f;
const STONE = 0xd9dde8;

/** Round tower with a cone roof and a pennant. Origin of the tower: (cx, 0). */
function roundTower(
  p: Pen,
  c: ArtCtx,
  cx: number,
  w: number,
  h: number,
  roofH: number,
  wall: number,
  roof: number,
  flag: number,
  seed: number,
  winRows = 1,
): void {
  const hw = w / 2;
  p.rect(cx - hw, -h, w, h, wall);
  p.rrect(cx - hw - 4, -h - 6, w + 8, 12, 5, wall);
  const by = -h - 4;
  const rw = hw + 10;
  p.poly([cx - rw, by, cx + rw, by, cx, by - roofH], roof);
  p.line(cx, by - roofH + 2, cx, by - roofH - 22, 0x8a5a36, 3);
  p.poly([cx, by - roofH - 22, cx + 22, by - roofH - 16, cx, by - roofH - 8], flag);
  for (let r = 0; r < winRows; r++) {
    p.win(cx - 6, -h + 30 + r * 54, 12, 20, 6, seed + r);
  }
  if (p.inkPass) return;
  // stone courses
  for (let y = -h + 14; y < -8; y += 22) p.stroke([cx - hw + 3, y, cx + hw - 3, y], SHADE, 1.6, 0.1);
  p.rect(cx + hw * 0.35, -h, hw * 0.65, h, SHADE, 0.12);
  p.rect(cx - hw + 3, -h + 4, 3.5, h - 8, 0xffffff, 0.3);
  p.rect(cx - hw - 4, -h - 2, w + 8, 5, SHADE, 0.14);
  p.fill([cx, by - roofH, cx + rw, by, cx + rw * 0.3, by], SHADE, 0.16);
  p.fill([cx - rw + 6, by - 2, cx - rw * 0.5, by - roofH * 0.5, cx - rw * 0.4, by - 2], 0xffffff, 0.22);
  // roof tile dots
  for (let i = 0; i < 5; i++) p.dot(cx - rw * 0.7 + i * (rw * 1.4) / 4, by - 4, 2.4, SHADE, 0.12);
  if (c.winter) {
    const t = 0.5;
    const x1 = rw * t;
    const y1 = by - roofH * (1 - t);
    p.fill([cx, by - roofH + 1, cx + x1 + 1, y1, cx + x1 * 0.5, y1 + 7, cx + 2, y1 + 3, cx - x1 * 0.5, y1 + 8, cx - x1 - 1, y1], SNOWC);
    p.oval(cx, -h - 7, hw + 5, 4, SNOWC);
  }
}

function drawCastle(p: Pen, c: ArtCtx): void {
  const wall = 0xffe3ef;
  const tw = 0xe8defa;
  const roofs = [0x6ba8ff, 0xe65c9c, 0x9b6bde, 0x3cc0b0];
  const flags = [0xff4d5a, GOLD, 0xff4d5a, GOLD];
  // curtain walls
  p.rect(-215, -112, 430, 112, wall);
  // battlements
  for (let i = 0; i < 11; i++) p.rect(-215 + i * 40, -132, 24, 22, wall);
  // back towers, then front ones
  roundTower(p, c, -190, 52, 170, 76, tw, roofs[0], flags[0], 3, 2);
  roundTower(p, c, 190, 52, 170, 76, tw, roofs[0], flags[1], 5, 2);
  roundTower(p, c, -118, 60, 215, 92, wall, roofs[1], flags[2], 8, 2);
  roundTower(p, c, 118, 60, 215, 92, wall, roofs[1], flags[3], 11, 2);
  // central keep
  p.rect(-56, -190, 112, 190, tw);
  roundTower(p, c, 0, 76, 270, 124, tw, roofs[2], GOLD, 14, 3);
  // gate
  p.poly([-36, 0, -36, -40, -22, -62, 22, -62, 36, -40, 36, 0], 0x7a5236);
  p.rect(-44, -2, 88, 16, 0xa0703f);
  p.win(-60, -150, 12, 20, 6, 20);
  p.win(48, -150, 12, 20, 6, 21);
  if (p.inkPass) return;
  p.rect(-215, -112, 430, 6, SHADE, 0.14);
  p.rect(150, -112, 65, 112, SHADE, 0.1);
  for (let i = 0; i < 11; i++) p.rect(-215 + i * 40 + 14, -132, 10, 22, SHADE, 0.12);
  p.rect(-212, -108, 3.5, 104, 0xffffff, 0.3);
  // door planks and portcullis
  for (const x of [-20, -7, 7, 20]) p.stroke([x, -4, x, -58], SHADE, 2, 0.25);
  p.stroke([-34, -30, 34, -30], 0x3b3548, 3, 0.7);
  for (const x of [-20, 0, 20]) p.dot(x, -12, 2.2, GOLD);
  p.dot(24, -34, 3, GOLD);
  // drawbridge ropes and planks
  p.stroke([-34, -44, -42, 10], 0x5b4636, 2);
  p.stroke([34, -44, 42, 10], 0x5b4636, 2);
  for (const x of [-30, -15, 0, 15, 30]) p.stroke([x, 0, x, 14], 0x7a5236, 2, 0.6);
  // little bunting on the wall
  for (let i = 0; i < 5; i++) {
    const x = -190 + i * 18;
    p.fill([x, -80, x + 14, -80, x + 7, -66], [0xff4d5a, GOLD, 0x3d8bff, 0x3cb44a, 0xc084fc][i]);
    const x2 = 100 + i * 18;
    p.fill([x2, -80, x2 + 14, -80, x2 + 7, -66], [0xc084fc, 0x3cb44a, 0x3d8bff, GOLD, 0xff4d5a][i]);
  }
  if (c.winter) for (let i = 0; i < 11; i++) p.oval(-215 + i * 40 + 12, -133, 14, 4, SNOWC);
}

function drawTower(p: Pen, c: ArtCtx): void {
  const roofs = [0xe84a5f, 0x4a90e2, 0x8e6bd8];
  const w = 60;
  roundTower(p, c, 0, w, 150, 56, 0xdcd4e8, roofs[c.tint % 3], GOLD, 40, 2);
  p.rrect(-11, -34, 22, 34, 9, 0x7a5236);
  if (p.inkPass) return;
  p.dot(5, -16, 1.8, GOLD);
}

// --- tent --------------------------------------------------------------------
const TENT_COLS: [number, number][] = [
  [0xff4d5a, 0xfff4e6],
  [0x3d8bff, 0xfff4e6],
  [0x3cb44a, 0xfff4e6],
  [0x9b6bde, 0xffe27a],
  [0xff9f1c, 0xfff4e6],
];

function drawTent(p: Pen, c: ArtCtx): void {
  const [a, b] = TENT_COLS[c.tint % 5];
  p.rect(-50, -60, 100, 60, a);
  p.line(0, -112, 0, -138, 0x8a5a36, 3);
  p.poly([-60, -54, 60, -54, 0, -118], a);
  p.poly([2, -138, 24, -131, 2, -122], 0xff4d5a);
  for (let i = 0; i < 6; i++) p.c(-50 + i * 20, -54, 10, i % 2 === 0 ? b : a);
  p.poly([-14, 0, 14, 0, 11, -42, -11, -42], 0x4a3a5a);
  if (p.inkPass) return;
  for (let i = 0; i < 5; i += 2) p.fill([-50 + i * 20, -60, -30 + i * 20, -60, -30 + i * 20, 0, -50 + i * 20, 0], b);
  for (let i = 0; i < 6; i += 2) {
    const x0 = -60 + i * 20;
    p.fill([0, -118, x0, -54, x0 + 20, -54], b);
  }
  for (let i = 0; i < 6; i++) p.dot(-50 + i * 20, -54, 10, i % 2 === 0 ? b : a);
  // tent flaps
  p.fill([-14, 0, -10, -42, -22, -2], a);
  p.fill([14, 0, 10, -42, 22, -2], a);
  p.rect(25, -60, 25, 60, SHADE, 0.12);
  p.fill([0, -118, 60, -54, 20, -54], SHADE, 0.14);
  p.rect(-48, -58, 3, 54, 0xffffff, 0.3);
  p.oval(-24, -86, 4, 10, 0xffffff, 0.3);
}

// --- banner ------------------------------------------------------------------
const BAN_COLS = [0xe84a5f, 0x3d8bff, 0x3cb44a, 0x9b6bde, 0xff9f1c];

function drawBanner(p: Pen, c: ArtCtx): void {
  const col = BAN_COLS[c.tint % 5];
  const ph = c.frame * Math.PI;
  const wv = (y: number) => Math.sin(y * 0.09 + ph) * 3.5;
  p.rrect(-16, -8, 32, 8, 3, 0xb4bcc8);
  p.rect(-3, -148, 6, 142, 0x8a5a36);
  p.c(0, -154, 6, GOLD);
  p.line(0, -140, 54, -140, GOLD, 4);
  const pts: number[] = [];
  for (let y = -136; y <= -64; y += 6) pts.push(4 + wv(y) * 0.3, y);
  pts.push(29 + wv(-50), -52);
  for (let y = -64; y >= -136; y -= 6) pts.push(54 + wv(y), y);
  p.poly(pts, col);
  if (p.inkPass) return;
  const ex = 29 + wv(-100);
  const ey = -100;
  p.stroke([4, -126, 54 + wv(-126), -126], GOLD, 3);
  if (c.tint % 2 === 0) {
    p.star(ex, ey, 14, 0.5, GOLD);
    p.star(ex, ey, 14, 0.5, 0xffffff, 0.2);
  } else {
    p.dot(ex - 6, ey - 4, 7, 0xffd0e0);
    p.dot(ex + 6, ey - 4, 7, 0xffd0e0);
    p.fill([ex - 13, ey - 1, ex + 13, ey - 1, ex, ey + 14], 0xffd0e0);
  }
  p.fill([54 + wv(-136), -136, 54 + wv(-64), -64, 29 + wv(-50), -52, 40 + wv(-60), -80], SHADE, 0.14);
  p.rect(-2, -146, 1.5, 136, 0xffffff, 0.3);
}

// --- topiary -----------------------------------------------------------------
function drawTopiary(p: Pen, c: ArtCtx): void {
  const [dark, , mid, light] = c.leaf;
  p.poly([-22, -30, 22, -30, 18, 0, -18, 0], 0xc9ccd8);
  p.rrect(-27, -34, 54, 10, 4, STONE);
  const spiral = c.tint % 2 === 1;
  if (!spiral) {
    p.rect(-3, -44, 6, 14, 0x7a5236);
    p.c(0, -64, 30, mid);
  } else {
    p.c(0, -50, 25, mid);
    p.c(0, -70, 19, mid);
    p.c(0, -87, 12, mid);
  }
  if (p.inkPass) return;
  p.rect(10, -32, 17, 32, SHADE, 0.1);
  p.rect(-18, -28, 3, 22, 0xffffff, 0.3);
  p.stroke([-22, -29, 22, -29], SHADE, 2, 0.15);
  if (!spiral) {
    p.oval(9, -58, 20, 26, dark, 0.45);
    p.dot(-10, -76, 7, light, 0.7);
    p.dot(-14, -64, 4, light, 0.6);
    p.dot(12, -80, 3, 0xff7aa8);
    p.dot(-20, -52, 3, 0xff7aa8);
    p.dot(18, -48, 3, 0xffd23f);
    if (c.winter) p.snowtop(0, -64, 30);
  } else {
    for (const [y, r] of [
      [-50, 25],
      [-70, 19],
      [-87, 12],
    ]) {
      p.oval(r * 0.35, y + r * 0.1, r * 0.7, r * 0.9, dark, 0.35);
      const pts: number[] = [];
      for (let i = 0; i <= 10; i++) {
        const a = 0.2 + (i / 10) * 2.6;
        pts.push(-Math.cos(a) * r * 0.8, y - r * 0.2 + Math.sin(a) * r * 0.55);
      }
      p.stroke(pts, light, 3, 0.75);
    }
    p.dot(0, -98, 4, GOLD);
    if (c.winter) {
      p.snowtop(0, -50, 25);
      p.snowtop(0, -70, 19);
      p.snowtop(0, -87, 12);
    }
  }
  if (c.winter) p.oval(0, -35, 26, 3.5, SNOWC);
}

// --- fountain ----------------------------------------------------------------
function drawFountain(p: Pen, c: ArtCtx): void {
  const water = c.winter ? 0xcfeeff : c.theme.water;
  p.rrect(-60, -30, 120, 30, 12, STONE);
  p.ell(0, -30, 56, 13, 0xc2c7d6);
  p.rect(-8, -68, 16, 40, 0xc9ccd8);
  p.ell(0, -68, 28, 8, STONE);
  p.c(0, -76, 7, 0xc9ccd8);
  if (!c.winter) {
    const f = c.frame;
    const jet = 26 + f * 6;
    const wc = 0xe4f6ff;
    p.line(0, -78, 0, -80 - jet, wc, 7);
    for (const s of [-1, 1]) {
      let px = s * 3;
      let py = -80;
      for (let i = 1; i <= 7; i++) {
        const t = i / 7;
        const nx = s * (3 + t * 36);
        const ny = -80 - Math.sin(t * Math.PI) * (26 + f * 4) + t * t * 34 + 6;
        p.line(px, py, nx, ny, wc, 4.5);
        px = nx;
        py = ny;
      }
    }
    for (let i = 0; i < 3; i++) {
      const t = (i / 3 + f / 9) % 1;
      p.c(-12 + i * 12, -104 + t * 24, 2.6, wc);
    }
  }
  if (p.inkPass) return;
  p.oval(0, -30, 50, 10, water);
  p.oval(-12, -32, 22, 4, 0xffffff, 0.35);
  p.oval(0, -68, 22, 5, water);
  // stone details
  for (const x of [-42, -14, 14, 42]) p.stroke([x, -22, x, -6], 0xaab1c4, 2);
  p.rect(36, -30, 24, 30, SHADE, 0.1);
  p.rect(-56, -26, 3, 20, 0xffffff, 0.35);
  p.stroke([-8, -64, -8, -34], SHADE, 2, 0.1);
  if (c.winter) {
    // frozen: ice sheen, icicles
    p.oval(6, -30, 24, 5, 0xffffff, 0.5);
    p.oval(0, -69, 22, 5, 0xe9f8ff);
    for (const [x, l] of [
      [-22, 10],
      [-10, 16],
      [8, 12],
      [20, 9],
    ]) {
      p.fill([x - 3, -66, x + 3, -66, x, -66 + l], 0xd8f3ff);
    }
    p.oval(0, -78, 5, 3, SNOWC);
    p.oval(0, -33, 56, 4, SNOWC);
    p.oval(-48, -29, 10, 3, SNOWC);
    return;
  }
  const f = c.frame;
  // splash ripples
  p.stroke([-22 - f * 2, -30, 22 + f * 2, -30], 0xffffff, 2, 0.4);
  p.oval(0, -28, 10 + f * 2, 3, 0xffffff, 0.45);
  p.oval(0, -69, 6 + f * 1.5, 2, 0xffffff, 0.5);
}

// --- unicorn -----------------------------------------------------------------
const MANES: number[][] = [
  [0xff8fc8, 0xc99bff, 0x8fd0ff, 0x9fe8c0],
  [0xffd166, 0xff9f7a, 0xff7aa8, 0xffc0e0],
];

function drawUnicorn(p: Pen, c: ArtCtx): void {
  const m = MANES[c.tint % 2];
  const body = 0xfdfbff;
  // tail
  for (let i = 0; i < 4; i++) p.cap(-40, -66, -62 + (i % 2) * 6, -52 + i * 12, 7, m[i], 1);
  // far legs
  p.rrect(-32, -40, 14, 40, 6, 0xe9e4f4);
  p.rrect(16, -40, 14, 40, 6, 0xe9e4f4);
  // body and neck
  p.ell(-4, -58, 44, 26, body);
  p.cap(22, -70, 36, -96, 15, body);
  // near legs
  p.rrect(-24, -42, 15, 42, 6, body);
  p.rrect(8, -42, 15, 42, 6, body);
  p.rect(-24, -8, 15, 8, 0xffc7dc);
  p.rect(8, -8, 15, 8, 0xffc7dc);
  p.rect(-32, -8, 14, 8, 0xf2a8c8);
  p.rect(16, -8, 14, 8, 0xf2a8c8);
  // mane along the neck
  for (let i = 0; i < 4; i++) p.c(16 + i * 3, -118 + i * 9, 9 - i * 0.5, m[i]);
  // head
  p.c(42, -100, 21, body);
  p.ell(52, -90, 14, 11, body);
  // ears and horn
  p.poly([30, -116, 36, -134 + 12, 42, -112], body);
  p.poly([42, -116, 52, -112, 58, -110, 46, -122], body);
  p.poly([40, -116, 50, -118, 52, -146], GOLD);
  p.c(30, -112, 8, m[0]);
  p.c(36, -118, 7, m[1]);
  if (p.inkPass) return;
  p.stroke([40, -118, 51, -122], 0xe6a800, 2, 0.6);
  p.stroke([42, -126, 51, -130], 0xe6a800, 2, 0.6);
  p.stroke([44, -135, 51, -138], 0xe6a800, 2, 0.6);
  p.fill([30, -116, 36, -123, 40, -112], 0xffc7dc);
  p.eyes(-102, 8, 5, 43);
  p.blush(-90, 15, 4.5, 43);
  p.dot(56, -91, 1.6, EYE);
  p.dot(61, -91, 1.6, EYE);
  p.smile(54, -88, 5, 1.8);
  p.oval(-4, -44, 38, 10, SHADE, 0.1);
  p.oval(-14, -70, 22, 6, 0xffffff, 0.6);
  p.rect(8, -42, 15, 34, SHADE, 0.08);
  p.star(-60, -96, 5, 0.45, 0xffffff);
  p.star(70, -130, 4, 0.45, 0xffffff);
  p.star(-48, -112, 3.5, 0.45, 0xffe27a);
}

// --- carriage ----------------------------------------------------------------
function wheel(p: Pen, x: number, y: number, r: number): void {
  p.c(x, y, r, GOLD);
}

function drawCarriage(p: Pen): void {
  p.line(46, -26, 78, -30, GOLD, 4);
  p.ell(0, -60, 58, 44, 0xff9a3c);
  p.rect(-4, -110, 8, 10, 0x6f9e3c);
  p.poly([2, -108, 22, -122, 28, -112, 12, -104], 0x6bcf5a);
  wheel(p, -38, -24, 24);
  wheel(p, 40, -22, 22);
  p.rrect(-16, -88, 32, 36, 14, 0xfff4c0);
  if (p.inkPass) return;
  // pumpkin ribs
  for (const [x, rx] of [
    [-34, 16],
    [34, 16],
    [-14, 12],
    [14, 12],
  ]) {
    p.stroke(
      [x * 0.95, -98, x * 1.05 + (x < 0 ? -rx : rx) * 0.3, -60, x * 0.95, -20],
      0xe07a1f,
      3,
      0.55,
    );
  }
  p.oval(24, -48, 26, 20, SHADE, 0.12);
  p.oval(-30, -82, 14, 8, 0xffffff, 0.35);
  // window with glass
  p.rrect(-12, -84, 24, 28, 11, 0xb7e8ff);
  p.rect(-1, -84, 2, 28, 0xffffff, 0.5);
  p.oval(-5, -78, 3, 6, 0xffffff, 0.6);
  p.stroke([-12, -70, 12, -70], GOLD, 2.5);
  p.dot(0, -48, 2.5, GOLD);
  p.dot(-27, -52, 3, GOLD);
  p.dot(27, -52, 3, GOLD);
  p.star(0, -96, 5, 0.45, GOLD);
  // wheels
  for (const [x, y, r] of [
    [-38, -24, 24],
    [40, -22, 22],
  ]) {
    p.stroke(
      Array.from({ length: 21 }, (_, i) => (i % 2 === 0 ? x + Math.cos((i / 20) * TAU) * (r - 6) : y + Math.sin(((i - 1) / 20) * TAU) * (r - 6))),
      0xe6a800,
      2.5,
      1,
      true,
    );
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4;
      p.stroke([x - Math.cos(a) * (r - 6), y - Math.sin(a) * (r - 6), x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)], 0xe6a800, 2.5);
    }
    p.dot(x, y, 5, 0xfff2a8);
    p.dot(x - r * 0.4, y - r * 0.5, 2.5, 0xffffff, 0.6);
  }
}

// --- royal well --------------------------------------------------------------
function drawWellCrown(p: Pen): void {
  p.rect(-26, -72, 6, 40, 0x8a5a36);
  p.rect(20, -72, 6, 40, 0x8a5a36);
  p.line(0, -66, 0, -46, 0xc9a77a, 2);
  p.rrect(-7, -48, 14, 12, 3, 0x4a90e2);
  p.rrect(-34, -34, 68, 34, 8, 0xd0d5e2);
  p.ell(0, -34, 34, 8, 0xaab1c4);
  p.poly([-38, -70, 38, -70, 40, -98, 20, -84, 0, -104, -20, -84, -40, -98], GOLD);
  p.rect(-40, -76, 80, 10, 0xe6a800);
  p.c(-40, -100, 4.5, 0xff4d5a);
  p.c(0, -106, 4.5, 0xff4d5a);
  p.c(40, -100, 4.5, 0xff4d5a);
  if (p.inkPass) return;
  p.oval(0, -34, 26, 4.5, 0x4a6fa8);
  for (const x of [-26, -10, 8, 24]) p.stroke([x, -28, x, -14], 0xaab1c4, 2);
  p.stroke([-30, -16, 30, -16], 0xaab1c4, 2);
  p.rect(16, -34, 18, 34, SHADE, 0.1);
  p.rect(-30, -32, 3, 28, 0xffffff, 0.35);
  p.dot(-20, -71, 2.6, 0x4a90e2);
  p.dot(0, -71, 2.6, 0xc084fc);
  p.dot(20, -71, 2.6, 0x3cb44a);
  p.fill([0, -104, 40, -98, 38, -70, 14, -70], SHADE, 0.12);
  p.rect(-36, -68, 3, -2, 0xffffff, 0.4);
  p.dot(-30, -95, 2.6, 0xffffff, 0.5);
}

export const KINGDOM_ART: ArtRegistry = {
  castle: { draw: drawCastle, shadow: 0, seasonal: true, night: true },
  tower: { draw: drawTower, shadow: 40, tints: 3, seasonal: true, night: true },
  tent: { draw: drawTent, shadow: 60, tints: 5 },
  banner: { draw: drawBanner, shadow: 12, tints: 5, frames: 2, fps: 4 },
  topiary: { draw: drawTopiary, shadow: 30, tints: 2, seasonal: true },
  fountain: { draw: drawFountain, shadow: 62, frames: 3, fps: 6, seasonal: true },
  unicorn: { draw: drawUnicorn, shadow: 52, tints: 2 },
  carriage: { draw: (p) => drawCarriage(p), shadow: 66 },
  well_crown: { draw: (p) => drawWellCrown(p), shadow: 38 },
};
