/** Coast biome art: palm, beach hut, yacht, seagull, sandcastle, lifeguard tower, shells, dune grass, island, ship. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { EYE } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const SNOWC = 0xfbfdff;
const SHADE = 0x2a2140;

function lighten(col: number, t: number): number {
  const f = (v: number) => Math.round(v + (255 - v) * t);
  return (f((col >> 16) & 255) << 16) | (f((col >> 8) & 255) << 8) | f(col & 255);
}

function darken(col: number, t: number): number {
  const f = (v: number) => Math.round(v * (1 - t));
  return (f((col >> 16) & 255) << 16) | (f((col >> 8) & 255) << 8) | f(col & 255);
}

function dome(rx: number, ry: number, cx: number, cy: number, n = 14): number[] {
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    pts.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  return pts;
}

const TINT_COLS = [0xff5d6c, 0x3d8bff, 0xffb21f, 0x3cb44a, 0x8e6bd8];

// --- palm ----------------------------------------------------------------------
function frond(
  p: Pen,
  x: number,
  y: number,
  ang: number,
  len: number,
  droop: number,
  col: number,
  rib: number,
  winter: boolean,
  sc: number,
): void {
  const n = 10;
  const top: number[] = [];
  const bot: number[] = [];
  const mid: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const cx = x + Math.cos(ang) * len * t * sc;
    const cy = y + (Math.sin(ang) * len * t + droop * t * t) * sc;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len + 2 * droop * t;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L;
    const ny = dx / L;
    const w = (13 * Math.sin(Math.PI * Math.pow(t, 0.75)) * (i % 2 ? 0.78 : 1) + 0.5) * sc;
    top.push(cx + nx * w, cy + ny * w);
    bot.push(cx - nx * w, cy - ny * w);
    mid.push(cx, cy);
  }
  const pts = [...top];
  for (let i = n; i >= 0; i--) pts.push(bot[i * 2], bot[i * 2 + 1]);
  p.poly(pts, col);
  if (p.inkPass) return;
  p.stroke(mid, rib, 2 * sc, 0.8);
  if (winter) {
    const sn: number[] = [];
    for (let i = 2; i <= 8; i++) sn.push(mid[i * 2], mid[i * 2 + 1] - 4 * sc);
    p.stroke(sn, SNOWC, 6 * sc);
  }
}

function palmAt(p: Pen, c: ArtCtx, ox: number, oy: number, sc: number, lean: number, style: number): void {
  const E = [lean * 34, -126];
  const C = [lean * 2, -76];
  const seg: number[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    seg.push(u * u * 0 + 2 * u * t * C[0] + t * t * E[0], u * u * 0 + 2 * u * t * C[1] + t * t * E[1]);
  }
  const rad = (i: number) => 9 - (i / n) * 3.2;
  const trunk = 0xb47d4c;
  for (let i = 0; i < n; i++) {
    p.cap(ox + seg[i * 2] * sc, oy + seg[i * 2 + 1] * sc, ox + seg[i * 2 + 2] * sc, oy + seg[i * 2 + 3] * sc, rad(i) * sc, trunk);
  }
  const cx = ox + E[0] * sc;
  const cy = oy + E[1] * sc;
  const wint = c.winter;
  const back = [-2.1, -1.0];
  for (const a of back) frond(p, cx, cy, a, 66, 24, c.leaf[0], c.leaf[1], wint, sc);
  const angs = style === 0 ? [-2.95, -2.35, -1.75, -1.4, -0.8, -0.2] : [-3.05, -2.55, -1.95, -1.2, -0.6, -0.1];
  const lens = (style === 0 ? [66, 64, 52, 52, 64, 66] : [58, 68, 56, 56, 68, 60]).map((v) => v * 1.3);
  const dr = style === 0 ? 46 : 38;
  for (let i = 0; i < angs.length; i++) {
    frond(p, cx, cy, angs[i], lens[i], dr, i % 2 ? c.leaf[2] : c.leaf[1], c.leaf[0], wint, sc);
  }
  for (const [dx, dy] of [[-7, 8], [6, 9], [0, 14]]) p.c(cx + dx * sc, cy + dy * sc, 6 * sc, 0x6b4423);
  if (p.inkPass) return;
  for (let i = 1; i < n; i++) {
    const x = ox + seg[i * 2] * sc;
    const y = oy + seg[i * 2 + 1] * sc;
    const r = rad(i) * sc;
    p.stroke([x - r * 0.95, y + 1.5 * sc, x, y + 3 * sc, x + r * 0.95, y + 1.5 * sc], 0x8a5a36, 2 * sc);
    p.dot(x - r * 0.4, y - 3 * sc, 1.4 * sc, 0xffffff, 0.35);
  }
  p.dot(cx - 8 * sc, cy + 6 * sc, 1.8 * sc, 0xffffff, 0.35);
  p.dot(cx + 4 * sc, cy + 7 * sc, 1.8 * sc, 0xffffff, 0.35);
  for (let i = 0; i < n; i++) {
    p.line(ox + seg[i * 2] * sc + rad(i) * sc * 0.55, oy + seg[i * 2 + 1] * sc, ox + seg[i * 2 + 2] * sc + rad(i + 1) * sc * 0.55, oy + seg[i * 2 + 3] * sc, SHADE, 3 * sc, 0.12);
  }
}

function drawPalm(p: Pen, c: ArtCtx): void {
  palmAt(p, c, 0, 0, 1, c.tint === 0 ? 1 : -1, c.tint % 2);
}

// --- beach hut -----------------------------------------------------------------
function drawBeachHut(p: Pen, c: ArtCtx): void {
  const col = TINT_COLS[c.tint % 5];
  for (const sx of [-34, -12, 12, 34]) p.rect(sx - 3, -20, 6, 20, 0xa87a4a);
  p.rect(-46, -26, 92, 8, 0xc99359);
  p.rect(-40, -70, 80, 46, 0xfff4de);
  p.poly([-52, -68, 52, -68, 0, -102], darken(col, 0.05));
  p.rrect(-8, -52, 16, 28, 5, 0x8a5a36);
  p.win(-34, -58, 18, 18, 4, c.tint * 5 + 2);
  p.win(18, -58, 18, 18, 4, c.tint * 5 + 3);
  // step
  p.rect(-12, -18, 24, 6, 0xb98450);
  if (p.inkPass) return;
  for (let i = -40; i < 40; i += 20) p.fill([i, -70, i + 10, -70, i + 10, -24, i, -24], col);
  p.rect(-8, -52, 16, 28, 0x8a5a36);
  p.dot(4, -38, 1.8, 0xffd23f);
  p.rect(-40, -70, 80, 5, SHADE, 0.16);
  p.rect(24, -70, 16, 46, SHADE, 0.12);
  p.rect(-38, -68, 3, 42, 0xffffff, 0.3);
  p.fill([0, -102, 52, -68, 14, -68], SHADE, 0.14);
  p.dot(0, -104, 3, 0xffffff);
  for (const sx of [-34, -12, 12, 34]) p.line(sx + 1, -2, sx + 1, -17, SHADE, 2, 0.15);
  if (c.winter) {
    p.fill([-44, -70, 44, -70, 0, -98], SNOWC);
    p.rect(-46, -29, 92, 4, SNOWC);
  }
}

// --- yacht ---------------------------------------------------------------------
function drawYacht(p: Pen, c: ArtCtx): void {
  const col = TINT_COLS[c.tint % 5];
  if (!p.inkPass && !c.winter) p.oval(0, 2, 90, 8, 0xffffff, 0.35);
  p.line(0, -34, 0, -200, 0x9b6a43, 5);
  p.poly([-5, -196, -5, -44, -70, -44], 0xfffaf0);
  p.poly([6, -186, 6, -44, 76, -46], lighten(col, 0.45));
  p.poly([0, -204, 0, -218, 22, -211], 0xff4d5a);
  p.poly([-78, -36, 82, -40, 58, 6, -54, 6], col);
  p.rrect(-34, -52, 52, 20, 7, 0xfffaf0);
  p.win(-26, -48, 12, 11, 3, c.tint * 3 + 1);
  p.win(-8, -48, 12, 11, 3, c.tint * 3 + 2);
  if (p.inkPass) return;
  p.stroke([-70, -30, 76, -33], 0xfffaf0, 4);
  for (const px of [-40, -14, 12, 38]) p.dot(px, -17, 3.5, 0xfffaf0);
  p.fill([-78, -36, 82, -40, 80, -34, -76, -30], 0xffffff, 0.2);
  p.fill([-54, 6, 58, 6, 66, -6, -64, -6], SHADE, 0.16);
  p.fill([-5, -196, -5, -44, -22, -44], SHADE, 0.1);
  p.fill([6, -186, 6, -44, 20, -45], SHADE, 0.1);
  p.stroke([-4, -150, -40, -150], 0xe8ecf2, 2);
  p.stroke([-4, -100, -56, -100], 0xe8ecf2, 2);
  p.dot(-28, -48, 1, 0xffffff, 0);
  p.rect(-32, -51, 3, 14, 0xffffff, 0.3);
}

// --- seagull -------------------------------------------------------------------
function gullWing(p: Pen, ox: number, oy: number, up: boolean, col: number, tip: number): void {
  const s = (up ? -1 : 1) * 1.5;
  const k = 1.4;
  p.poly(
    [
      ox + 10 * k, oy,
      ox + 4 * k, oy + s * 16,
      ox - 6 * k, oy + s * 34,
      ox - 18 * k, oy + s * 48,
      ox - 28 * k, oy + s * 44,
      ox - 24 * k, oy + s * 28,
      ox - 28 * k, oy + s * 12,
      ox - 24 * k, oy,
    ],
    col,
  );
  if (p.inkPass) return;
  p.fill([ox - 12 * k, oy + s * 38, ox - 18 * k, oy + s * 48, ox - 28 * k, oy + s * 44, ox - 25 * k, oy + s * 32], tip);
}

function drawSeagull(p: Pen, c: ArtCtx): void {
  const up = c.frame === 0;
  const oy = -150;
  gullWing(p, 8, oy - 4, up, 0xdfe6ee, 0x5b5f73);
  p.poly([-18, oy - 4, -42, oy - 10, -40, oy + 4, -18, oy + 6], 0xf6f9fc);
  p.ell(0, oy, 24, 13, 0xffffff);
  p.c(22, oy - 9, 10, 0xffffff);
  p.poly([30, oy - 12, 44, oy - 7, 30, oy - 5], 0xffa51f);
  gullWing(p, -2, oy - 2, up, 0xffffff, 0x5b5f73);
  if (p.inkPass) return;
  p.dot(24, oy - 11, 2.4, EYE);
  p.dot(23.3, oy - 11.8, 0.8, 0xffffff);
  p.dot(26, oy - 4, 2.5, 0xff7389, 0.4);
  p.oval(2, oy + 7, 20, 5, SHADE, 0.1);
  p.dot(-6, oy - 6, 3, 0xffffff, 0.5);
  p.dot(-30, oy - 3, 1, 0xffffff, 0);
}

// --- sandcastle ----------------------------------------------------------------
function drawSandcastle(p: Pen, c: ArtCtx): void {
  const sand = c.winter ? 0xdfeaf7 : 0xf0cc83;
  const lite = lighten(sand, 0.35);
  const dark = darken(sand, 0.2);
  p.poly([-44, 0, 44, 0, 36, -12, -36, -12], sand);
  p.rect(-30, -34, 60, 24, sand);
  p.rect(-36, -52, 22, 42, sand);
  p.rect(14, -52, 22, 42, sand);
  p.rect(-12, -58, 24, 48, lite);
  for (const tx of [-36, 14]) for (let i = 0; i < 3; i++) p.rect(tx + i * 9, -60, 5, 9, sand);
  for (let i = 0; i < 3; i++) p.rect(-12 + i * 9.5, -66, 5, 9, lite);
  p.line(0, -66, 0, -86, 0x9b6a43, 3);
  p.poly([0, -86, 0, -74, 16, -80], 0xff4d5a);
  p.rrect(-6, -26, 12, 16, 6, dark);
  // bucket
  p.poly([30, -4, 52, -4, 48, -22, 34, -22], c.winter ? 0x4a90e2 : 0xff5d6c);
  p.rect(32, -25, 18, 5, c.winter ? 0x2f6fb8 : 0xe23b4d);
  if (p.inkPass) return;
  for (const [wx, wy] of [[-25, -44], [25, -44], [0, -50]]) p.rrect(wx - 3, wy - 5, 6, 8, 3, dark);
  p.rect(-36, -52, 5, 40, SHADE, 0.0);
  p.rect(-34, -50, 3, 36, 0xffffff, 0.35);
  p.rect(26, -52, 10, 42, SHADE, 0.1);
  p.rect(5, -58, 7, 48, SHADE, 0.1);
  p.rect(-44, -4, 88, 4, SHADE, 0.1);
  p.stroke([36, -17, 48, -17], 0xffffff, 2, 0.5);
  p.dot(41, -11, 1.5, 0xffffff, 0.5);
  if (c.winter) {
    p.oval(-25, -61, 12, 3, SNOWC);
    p.oval(25, -61, 12, 3, SNOWC);
    p.oval(0, -68, 10, 3, SNOWC);
  }
  p.oval(-4, -4, 10, 3, 0xffffff, c.winter ? 0 : 0);
}

// --- lifeguard -----------------------------------------------------------------
function drawLifeguard(p: Pen, c: ArtCtx): void {
  const wood = 0xc99359;
  p.line(-30, 0, -22, -82, wood, 7);
  p.line(30, 0, 22, -82, wood, 7);
  p.line(-27, -14, 26, -62, 0xb98450, 4);
  p.line(27, -14, -26, -62, 0xb98450, 4);
  p.rect(-38, -90, 76, 9, 0xb98450);
  // ladder
  p.line(-44, 0, -34, -86, 0xb98450, 4);
  p.line(-30, 0, -22, -86, 0xb98450, 4);
  for (let i = 1; i <= 4; i++) {
    const y = -i * 17;
    p.line(-44 + i * 2.3, y, -30 + i * 1.9, y, 0xe9d3a8, 3);
  }
  p.rect(-30, -142, 60, 52, 0xfff4de);
  p.poly([-40, -140, 40, -140, 0, -158], 0xff4d5a);
  p.rrect(-22, -128, 22, 22, 4, 0xa9e4ff);
  p.rect(6, -138, 20, 48, 0xff4d5a);
  p.line(34, -140, 34, -170, 0x9b6a43, 3);
  p.poly([34, -170, 34, -154, 58, -162], 0xff4d5a);
  if (p.inkPass) return;
  p.fill([6, -138, 26, -138, 26, -128, 6, -128], 0xfffaf0);
  p.fill([6, -112, 26, -112, 26, -104, 6, -104], 0xfffaf0);
  p.stroke([-22, -117, 0, -117], 0xffffff, 2, 0.6);
  p.rect(-30, -142, 60, 5, SHADE, 0.14);
  p.rect(18, -142, 12, 52, SHADE, 0.1);
  p.fill([0, -158, 40, -140, 12, -140], SHADE, 0.14);
  p.rect(-37, -89, 74, 3, 0xffffff, 0.3);
  p.oval(-20, -124, 4, 3, 0xffffff, 0.55);
  p.oval(-22, -150, 5, 3, 0xffffff, 0.3);
  p.fill([34, -170, 58, -162, 34, -160], SHADE, 0.12);
  if (c.winter) {
    p.fill([-34, -142, 34, -142, 0, -155], SNOWC);
    p.rect(-38, -93, 76, 4, SNOWC);
  }
}

// --- shells --------------------------------------------------------------------
function drawShells(p: Pen): void {
  // starfish
  p.star(14, -14, 17, 0.5, 0xff8fb0);
  // scallop
  const fan: number[] = [-24, -4];
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    fan.push(-24 + Math.cos(a) * 14, -4 + Math.sin(a) * 15);
  }
  p.poly(fan, 0xffd0a8);
  // spiral
  p.c(-6, -7, 7, 0xfff1d6);
  p.rect(-4, -2, 8, 2, 0xfff1d6, 0.9);
  if (p.inkPass) return;
  for (let i = -2; i <= 2; i++) p.stroke([-24 + i * 1.5, -4, -24 + i * 5.5, -17], 0xe69a73, 1.8);
  p.dot(-24, -4, 3, 0xe69a73);
  p.stroke([-9, -8, -4, -11, -2, -7, -6, -4, -8, -6], 0xe0b88a, 1.6);
  for (const [dx, dy] of [[14, -14], [9, -22], [22, -20], [20, -8], [8, -8]]) p.dot(dx, dy, 1.6, 0xffc4d8);
  p.dot(10, -20, 1.6, 0xffffff, 0.6);
  p.dot(-28, -12, 1.8, 0xffffff, 0.5);
  p.oval(-10, -3, 20, 3, SHADE, 0.08);
}

// --- dune grass ----------------------------------------------------------------
function drawDuneGrass(p: Pen, c: ArtCtx): void {
  const sand = c.theme.sand;
  p.poly(dome(32, 16, 0, 0), darken(sand, 0.08));
  const blades: [number, number, number][] = [[-14, -40, -22], [-6, -52, -10], [0, -56, 4], [7, -50, 18], [14, -38, 26], [-2, -44, -12]];
  for (const [bx, by, tx] of blades) {
    p.line(bx * 0.3, -8, bx * 0.3 + (tx - bx * 0.3) * 0.3, by * 0.5 - 4, c.leaf[1], 4);
    p.line(bx * 0.3 + (tx - bx * 0.3) * 0.3, by * 0.5 - 4, tx, by, c.leaf[2], 3);
  }
  if (p.inkPass) return;
  p.oval(8, -4, 18, 6, SHADE, 0.1);
  p.oval(-12, -9, 8, 3, 0xffffff, 0.4);
  p.dot(-18, -3, 1.4, darken(sand, 0.25));
  p.dot(16, -2, 1.4, darken(sand, 0.25));
  if (c.winter) {
    p.oval(0, -10, 22, 6, SNOWC);
    p.dot(24, -38, 3, SNOWC);
    p.dot(-20, -40, 3, SNOWC);
  }
}

// --- island --------------------------------------------------------------------
function drawIsland(p: Pen, c: ArtCtx): void {
  const sand = c.theme.sand;
  if (!p.inkPass && !c.winter) p.oval(0, 2, 176, 12, 0xffffff, 0.35);
  p.poly(dome(165, 62, 0, 0, 18), sand);
  // rock
  p.poly([88, -2, 96, -30, 114, -42, 134, -30, 140, -2], 0x9aa4b4);
  p.poly([108, -26, 120, -50, 134, -44, 130, -26], 0xb4bcc8);
  palmAt(p, c, -60, -34, 0.85, 1, 0);
  palmAt(p, c, 36, -44, 1.0, -1, 1);
  if (p.inkPass) return;
  p.oval(80, -10, 60, 10, SHADE, 0.08);
  p.oval(-70, -40, 40, 6, 0xffffff, 0.3);
  p.fill([100, -4, 112, -30, 116, -4], SHADE, 0.12);
  p.oval(114, -34, 7, 3, 0xffffff, 0.35);
  p.stroke([-110, -22, -92, -18], darken(sand, 0.2), 2);
  p.stroke([70, -30, 86, -26], darken(sand, 0.2), 2);
  if (c.winter) {
    p.oval(114, -44, 16, 5, SNOWC);
  }
}

// --- ship ----------------------------------------------------------------------
function drawShip(p: Pen, c: ArtCtx): void {
  const hull = 0x35557f;
  if (!p.inkPass && !c.winter) p.oval(0, 2, 230, 12, 0xffffff, 0.35);
  // smoke
  p.c(-96, -214, 12, 0xeef1f6);
  p.c(-118, -234, 17, 0xf6f8fb);
  p.c(-150, -244, 22, 0xffffff);
  // mast + flag
  p.line(30, -172, 30, -246, 0x9b6a43, 4);
  p.poly([30, -246, 30, -232, 52, -239], 0xff4d5a);
  // funnel
  p.poly([-96, -136, -52, -136, -56, -204, -92, -204], 0xff5d6c);
  p.rect(-96, -206, 44, 14, 0x3b3548);
  p.rect(-94, -180, 40, 9, 0xfffaf0);
  // hull
  p.poly([-212, -54, 214, -54, 178, 4, -176, 4], hull);
  // decks
  p.rrect(-150, -100, 280, 48, 10, 0xfffaf0);
  p.rrect(-96, -138, 190, 40, 10, 0xfffaf0);
  p.rrect(-10, -170, 76, 34, 9, 0xfffaf0);
  const seed = c.night ? 1 : 0;
  let k = 0;
  for (let x = -132; x <= 100; x += 36) p.win(x, -88, 22, 22, 11, seed + ++k);
  for (let x = -78; x <= 60; x += 34) p.win(x, -128, 18, 18, 9, seed + ++k);
  p.win(2, -162, 22, 18, 5, -1);
  p.win(36, -162, 22, 18, 5, -1);
  if (p.inkPass) return;
  p.fill([-212, -54, 214, -54, 210, -44, -208, -44], 0xff5d6c);
  p.fill([-176, 4, 178, 4, 188, -10, -186, -10], SHADE, 0.2);
  p.fill([-210, -50, 212, -50, 206, -40, -206, -40], 0xffffff, 0.15);
  p.rect(-150, -100, 280, 5, SHADE, 0.14);
  p.rect(-96, -138, 190, 5, SHADE, 0.14);
  p.rect(-10, -170, 76, 5, SHADE, 0.14);
  p.rect(100, -100, 30, 48, SHADE, 0.1);
  p.rect(-146, -97, 3, 40, 0xffffff, 0.35);
  p.fill([-76, -136, -52, -136, -56, -204, -66, -204], SHADE, 0.14);
  p.rect(-92, -202, 4, 8, 0xffffff, 0.3);
  // railing dots
  for (let x = -140; x <= 120; x += 20) p.dot(x, -53, 2, 0xffffff, 0.8);
  p.dot(-96, -214, 3, 0xffffff, 0.0);
  if (c.winter) {
    p.rect(-96, -141, 190, 4, SNOWC);
    p.rect(-10, -173, 76, 4, SNOWC);
    p.rect(-150, -103, 280, 4, SNOWC);
    p.oval(-74, -207, 18, 4, SNOWC);
  }
}

export const COAST_ART: ArtRegistry = {
  palm: { draw: drawPalm, shadow: 42, tints: 2, anim: 'sway', seasonal: true },
  beach_hut: { draw: drawBeachHut, shadow: 54, tints: 5, seasonal: true, night: true },
  yacht: { draw: drawYacht, shadow: 0, tints: 5, anim: 'float', seasonal: true },
  seagull: { draw: drawSeagull, shadow: 0, frames: 2, fps: 6 },
  sandcastle: { draw: drawSandcastle, shadow: 46, seasonal: true },
  lifeguard: { draw: drawLifeguard, shadow: 46, seasonal: true },
  shells: { draw: (p) => drawShells(p), shadow: 28 },
  dune_grass: { draw: drawDuneGrass, shadow: 34, seasonal: true },
  island: { draw: drawIsland, shadow: 0, seasonal: true },
  ship: { draw: drawShip, shadow: 0, anim: 'float', seasonal: true, night: true },
};

void TAU;
