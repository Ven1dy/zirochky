/** Structures: houses, farm buildings, harbour, street furniture, viaduct, bunting (ported from game.gd _d_*). */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { TIRE, EYE } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const SNOWC = 0xfbfdff;
const SHADE = 0x2a2140;

function lighten(col: number, t: number): number {
  const r = (col >> 16) & 255;
  const g = (col >> 8) & 255;
  const b = col & 255;
  const f = (v: number) => Math.round(v + (255 - v) * t);
  return (f(r) << 16) | (f(g) << 8) | f(b);
}

/** Decorative arc stroke as a polyline (colour pass only). */
function arcStroke(p: Pen, cx: number, cy: number, r: number, a0: number, a1: number, col: number, w: number, alpha = 1, n = 12): void {
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  p.stroke(pts, col, w, alpha);
}

function dome(rx: number, ry: number, cx: number, cy: number): number[] {
  const pts: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    pts.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  return pts;
}

// --- house -------------------------------------------------------------------
const HOUSE_WALLS = [0xfff1d6, 0xffe0e6, 0xe2f1ff, 0xfff6b8, 0xe8ffe0];
const HOUSE_ROOFS = [0xff5d5d, 0x4a90e2, 0xff8a3d, 0x8e6bd8, 0xe84a7f];

function drawHouse(p: Pen, c: ArtCtx): void {
  const t = c.tint;
  p.rect(18, -96, 12, 30, 0xa0705a);
  p.rect(-36, -56, 72, 56, HOUSE_WALLS[t % 5]);
  p.poly([-46, -52, 46, -52, 0, -96], HOUSE_ROOFS[t % 5]);
  p.rrect(-9, -30, 18, 30, 6, 0xb67a4f);
  p.win(-30, -42, 16, 16, 3, t * 3 + 1);
  p.win(14, -42, 16, 16, 3, t * 3 + 2);
  if (p.inkPass) return;
  p.dot(5, -15, 2, 0xffd23f);
  // soft shading
  p.rect(22, -56, 14, 56, SHADE, 0.1);
  p.rect(-36, -56, 72, 5, SHADE, 0.16);
  p.fill([0, -96, 46, -52, 10, -52], SHADE, 0.12);
  p.rect(-34, -54, 3, 50, 0xffffff, 0.3);
  if (c.winter) p.fill([-30, -60, 30, -60, 0, -92], 0xffffff);
}

function drawCabin(p: Pen, c: ArtCtx): void {
  const t = c.tint;
  p.rect(16, -106, 12, 32, 0x8b6a5a);
  p.rect(-42, -56, 84, 56, 0xb97a4a);
  p.poly([-54, -50, 54, -50, 0, -98], 0x7c4a3a);
  if (!p.inkPass) {
    for (const y of [-46, -34, -22, -10]) p.stroke([-42, y, 42, y], 0x9c6238, 2);
  }
  p.rrect(-9, -32, 18, 32, 5, 0x6e4630);
  p.win(-34, -44, 17, 15, 3, t * 7 + 1);
  p.win(17, -44, 17, 15, 3, t * 7 + 2);
  if (p.inkPass) return;
  p.rect(26, -56, 16, 56, SHADE, 0.14);
  p.rect(-42, -56, 84, 5, SHADE, 0.2);
  p.fill([0, -98, 54, -50, 12, -50], SHADE, 0.14);
  p.rect(-40, -54, 3, 50, 0xffffff, 0.25);
  if (c.winter) p.fill([-40, -58, 40, -58, 0, -95], SNOWC);
}

function drawWell(p: Pen, c: ArtCtx): void {
  p.line(-26, -20, -26, -74, 0x8a5a36, 5);
  p.line(26, -20, 26, -74, 0x8a5a36, 5);
  p.poly([-40, -68, 40, -68, 0, -100], 0xd9543f);
  p.line(0, -70, 0, -48, 0xc9a77a, 2);
  p.rrect(-7, -50, 14, 12, 3, 0x4a90e2);
  p.rrect(-32, -32, 64, 32, 7, 0xb4bcc8);
  p.ell(0, -32, 32, 7, 0x9aa4b4);
  if (p.inkPass) return;
  const m = 0x98a2b2;
  p.stroke([-30, -16, 30, -16], m, 2);
  for (const sx of [-16, 0, 16]) {
    p.stroke([sx, -24, sx, -16], m, 2);
    p.stroke([sx + 8, -16, sx + 8, -4], m, 2);
  }
  p.oval(0, -32, 24, 4, 0x4a6fa8);
  p.rect(14, -32, 18, 32, SHADE, 0.1);
  p.fill([0, -100, 40, -68, 10, -68], SHADE, 0.14);
  p.rect(-28, -30, 3, 26, 0xffffff, 0.3);
  if (c.winter) p.fill([-30, -74, 30, -74, 0, -97], SNOWC);
}

function drawWindmill(p: Pen, c: ArtCtx): void {
  p.poly([-32, 0, 32, 0, 19, -150, -19, -150], 0xfff1d6);
  p.poly([-26, -146, 26, -146, 0, -184], 0xd9543f);
  p.rrect(-11, -36, 22, 36, 9, 0xb67a4f);
  p.win(-9, -104, 18, 18, 4, 11);
  if (p.inkPass) return;
  p.fill([14, -150, 32, 0, 19, -150], SHADE, 0.12);
  p.fill([-22, -150, 22, -150, 24, -142, -24, -142], SHADE, 0.16);
  p.fill([0, -184, 26, -146, 8, -146], SHADE, 0.14);
  if (c.winter) p.fill([-16, -160, 16, -160, 0, -182], SNOWC);
}

function drawWindmillBlades(p: Pen): void {
  const rot = 0.35;
  for (let i = 0; i < 4; i++) {
    const a = rot + i * Math.PI * 0.5;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const px = -dy;
    const py = dx;
    p.poly(
      [dx * 16, dy * 16, dx * 100, dy * 100, dx * 100 + px * 22, dy * 100 + py * 22, dx * 16 + px * 14, dy * 16 + py * 14],
      0xfffaf0,
    );
    p.line(0, 0, dx * 102, dy * 102, 0x9b6a43, 4);
  }
  p.c(0, 0, 8, 0x9b6a43);
  if (p.inkPass) return;
  p.dot(-2, -2, 2.5, 0xffffff, 0.35);
}

function drawBarn(p: Pen, c: ArtCtx): void {
  p.poly([-60, 0, 60, 0, 60, -70, 40, -104, 0, -120, -40, -104, -60, -70], 0xd9443a);
  p.poly(
    [-68, -66, -44, -108, 0, -128, 44, -108, 68, -66, 58, -64, 38, -98, 0, -114, -38, -98, -58, -64],
    0x6d3b3a,
  );
  p.rect(-24, -58, 48, 58, 0xfff4e6);
  p.rect(-19, -53, 38, 53, 0xc63a32);
  p.win(-11, -96, 22, 18, 3, c.tint * 5 + 4);
  if (p.inkPass) return;
  const trim = 0xfff4e6;
  p.stroke([-19, -53, 19, 0], trim, 4);
  p.stroke([19, -53, -19, 0], trim, 4);
  for (const px of [-46, -34, 34, 46]) p.stroke([px, -60, px, -4], 0xc23a30, 2);
  p.rect(40, -64, 20, 64, SHADE, 0.14);
  p.rect(-60, -64, 120, 5, SHADE, 0.16);
  p.rect(-57, -62, 3, 58, 0xffffff, 0.25);
  if (c.winter) p.fill([-42, -106, 0, -126, 42, -106, 0, -116], SNOWC);
}

function drawSilo(p: Pen, c: ArtCtx): void {
  p.c(0, -130, 22, 0x8fa0b8);
  p.rect(-22, -130, 44, 130, 0xd3d9e2);
  if (p.inkPass) return;
  for (let i = 0; i < 5; i++) {
    const y = -20 - i * 24;
    p.stroke([-22, y, 22, y], 0xb4bcc8, 2);
  }
  p.stroke([12, -4, 12, -126], 0x8f98a8, 2);
  p.rect(-16, -128, 6, 124, 0xffffff, 0.3);
  p.rect(12, -130, 10, 130, SHADE, 0.1);
  p.oval(-6, -138, 8, 5, 0xffffff, 0.35);
  if (c.winter) p.snowtop(0, -130, 22);
}

function drawHaystack(p: Pen, c: ArtCtx): void {
  p.poly(dome(36, 58, 0, 0), 0xf2c14e);
  p.line(0, -54, 0, -70, 0x9b6a43, 3);
  if (p.inkPass) return;
  for (const sx of [-22, -8, 8, 22]) p.stroke([sx, -4, sx * 0.6, -36 + Math.abs(sx) * 0.5], 0xd9a43a, 2);
  p.oval(14, -22, 16, 24, SHADE, 0.1);
  p.oval(-14, -34, 5, 12, 0xffffff, 0.3);
  if (c.winter) p.oval(0, -42, 22, 13, SNOWC);
}

function drawHaybale(p: Pen, c: ArtCtx): void {
  const n = 1 + (c.tint % 2);
  for (let i = 0; i < n; i++) {
    const cx = n > 1 ? -20 + 40 * i : 0;
    p.rrect(cx - 28, -52, 46, 52, 14, 0xe2b046);
    p.c(cx + 14, -26, 26, 0xf2cc62);
  }
  if (p.inkPass) return;
  for (let i = 0; i < n; i++) {
    const cx = n > 1 ? -20 + 40 * i : 0;
    arcStroke(p, cx + 14, -26, 7, 0, TAU, 0xd29f36, 2.5, 1, 12);
    arcStroke(p, cx + 14, -26, 15, 0.6, TAU - 0.4, 0xd29f36, 2.5, 1, 14);
    p.oval(cx - 8, -6, 18, 4, SHADE, 0.12);
    p.dot(cx + 6, -36, 3, 0xffffff, 0.3);
    if (c.winter) p.oval(cx - 2, -50, 26, 6, SNOWC);
  }
}

function drawScarecrow(p: Pen, c: ArtCtx): void {
  const shirt = c.tint % 2 === 0 ? 0xe84a5f : 0x4a90e2;
  p.line(0, 0, 0, -96, 0x8a5a36, 5);
  p.line(-40, -66, 40, -66, 0x8a5a36, 5);
  p.poly([-34, -72, 34, -72, 22, -30, -22, -30], shirt);
  p.c(0, -88, 14, 0xf2d39b);
  p.ell(0, -98, 26, 5, 0xe0b24a);
  p.poly([-13, -100, 13, -100, 9, -118, -9, -118], 0xe0b24a);
  p.ell(32, -74, 8, 6, 0x3b3548);
  p.c(38, -79, 4.5, 0x3b3548);
  if (p.inkPass) return;
  p.dot(-5, -89, 1.9, EYE);
  p.dot(5, -89, 1.9, EYE);
  arcStroke(p, 0, -86, 6, 0.4, Math.PI - 0.4, EYE, 2, 1, 8);
  p.dot(-8, -84, 2.5, 0xff7380, 0.45);
  p.dot(8, -84, 2.5, 0xff7380, 0.45);
  p.rect(6, -60, 10, 10, 0xffd23f);
  const s = 0xe0b24a;
  p.stroke([-34, -70, -44, -60], s, 3);
  p.stroke([-34, -66, -46, -66], s, 3);
  p.stroke([22, -32, 16, -22], s, 3);
  p.fill([42, -81, 49, -78, 42, -76], 0xff9f1c);
  p.dot(39, -80, 1.2, 0xffffff);
  p.fill([8, -72, 34, -72, 22, -30, 14, -30], SHADE, 0.12);
  p.dot(-5, -94, 3, 0xffffff, 0.3);
}

function drawUmbrella(p: Pen, c: ArtCtx): void {
  const cols = [0xff5d6c, 0x3d8bff, 0xffb21f, 0x3cb44a, 0xc084fc];
  const col = cols[c.tint % 5];
  p.poly([-46, 0, 8, 0, 26, -14, -28, -14], 0xfff4d6);
  p.line(0, -2, 0, -88, 0xf4f1ea, 4);
  p.poly(dome(54, 32, 0, -84), col);
  p.c(0, -118, 4.5, 0xffffff);
  if (p.inkPass) return;
  p.fill([-30, 0, -20, 0, -2, -14, -12, -14], col);
  p.fill([-10, 0, 0, 0, 18, -14, 8, -14], col);
  for (let i = 0; i < 3; i++) {
    const a0 = Math.PI + ((i * 2 + 1) / 6) * Math.PI;
    const w = [0, -84];
    for (let j = 0; j < 4; j++) {
      const a = a0 + (j / 3) * (Math.PI / 6);
      w.push(Math.cos(a) * 54, -84 + Math.sin(a) * 32);
    }
    p.fill(w, 0xfffaf0);
  }
  p.oval(-24, -98, 12, 5, 0xffffff, 0.3);
  p.fill([0, -84, 54, -84, 50, -74, 0, -78], SHADE, 0.12);
}

function drawBoat(p: Pen, c: ArtCtx): void {
  const cols = [0xff5d6c, 0x3d8bff, 0xffb21f, 0x3cb44a, 0x8e6bd8];
  const col = cols[c.tint % 5];
  if (!p.inkPass && !c.winter) p.oval(0, 2, 58, 7, 0xffffff, 0.35);
  p.line(0, -14, 0, -100, 0x9b6a43, 4);
  p.poly([5, -96, 5, -22, 48, -24], 0xfffaf0);
  p.poly([-5, -82, -5, -22, -32, -22], lighten(col, 0.45));
  p.poly([0, -100, 0, -112, 16, -106], 0xff4d5a);
  p.poly([-50, -18, 50, -18, 36, 2, -36, 2], col);
  if (p.inkPass) return;
  p.stroke([-46, -12, 46, -12], 0xfffaf0, 3);
  for (const px of [-18, 0, 18]) p.dot(px, -5, 3, 0xfffaf0);
  p.fill([-50, -18, 50, -18, 46, -14, -46, -14], 0xffffff, 0.2);
  p.fill([-36, 2, 36, 2, 40, -4, -40, -4], SHADE, 0.16);
  p.fill([5, -22, 48, -24, 40, -22], SHADE, 0.1);
}

function drawBuoy(p: Pen, c: ArtCtx): void {
  if (!p.inkPass && !c.winter) p.oval(0, 0, 22, 4, 0xffffff, 0.35);
  p.line(0, -30, 0, -50, 0x5b5f73, 3);
  p.ell(0, -16, 15, 17, 0xff4d5a);
  p.rect(-15, -20, 30, 8, 0xfffaf0);
  p.c(0, -52, 4.5, 0xffd23f);
  if (p.inkPass) return;
  p.oval(-5, -24, 3.5, 6, 0xffffff, 0.4);
  p.oval(6, -10, 7, 5, SHADE, 0.14);
  if (c.night) {
    p.dot(0, -52, 4.5, 0xfff2a0);
    p.glow(0, -52, 18, 0xffd966, 0.5);
  }
}

function drawLighthouse(p: Pen, c: ArtCtx): void {
  p.ell(0, -6, 74, 18, 0x98a1b4);
  p.poly([-28, -14, 28, -14, 18, -224, -18, -224], 0xfffaf0);
  if (!p.inkPass) {
    for (let band = 0; band < 3; band++) {
      const y0 = -50 - band * 62;
      const y1 = y0 - 30;
      const h0 = 28 - (10 * (-14 - y0)) / 210;
      const h1 = 28 - (10 * (-14 - y1)) / 210;
      p.fill([-h0, y0, h0, y0, h1, y1, -h1, y1], 0xff4d5a);
    }
    p.rrect(-8, -40, 16, 26, 6, 0x6e4630);
    p.fill([10, -14, 28, -14, 18, -224, 8, -224], SHADE, 0.12);
  }
  p.rect(-28, -232, 56, 9, 0x5b5f73);
  p.win(-14, -258, 28, 27, 4, -1);
  p.poly([-22, -257, 22, -257, 0, -284], 0xff4d5a);
  p.c(0, -286, 4, 0x5b5f73);
  if (p.inkPass) return;
  if (c.winter) p.oval(-10, -14, 50, 8, SNOWC);
  if (c.night) p.glow(0, -245, 60, 0xffe680, 0.5);
  else p.glow(0, -245, 28, 0xfff2b0, 0.25);
}

// --- building ----------------------------------------------------------------
const BLD_WALLS = [0xff9aa2, 0xffd166, 0x8fd3ff, 0xb5e48c, 0xc9a7ff, 0xffb47a, 0xfff1d6, 0x9ee6d0];
const BLD_ROOFS = [0xe84a5f, 0x4a6fe2, 0xff8a3d, 0x8e6bd8, 0x3cb4a0];

function drawBuilding(p: Pen, c: ArtCtx): void {
  const tint = c.tint;
  const floors = 1 + (tint % 3);
  const bw = 128 + (tint % 2) * 30;
  const top = -50 - floors * 46;
  const wall = BLD_WALLS[tint % 8];
  const roof = BLD_ROOFS[(((tint * 3 + 1) % 5) + 5) % 5];
  const x0 = -bw * 0.5;
  const pitched = tint % 4 < 2;
  p.rect(x0, top, bw, -top, wall);
  if (pitched) p.poly([x0 - 8, top + 2, -x0 + 8, top + 2, 0, top - 44], roof);
  else p.rect(x0 - 6, top - 12, bw + 12, 14, roof);
  p.rrect(-12, -40, 24, 40, 5, 0x7a5236);
  p.win(x0 + 12, -34, bw * 0.5 - 30, 24, 4, tint * 17 + 5);
  p.win(18, -34, bw * 0.5 - 30, 24, 4, tint * 17 + 6);
  p.poly([x0 + 4, -48, -x0 - 4, -48, -x0, -38, x0, -38], lighten(roof, 0.15));
  const cw = (bw - 28) / 3;
  for (let f = 0; f < floors; f++) {
    const y = -50 - (f + 1) * 46 + 12;
    for (let j = 0; j < 3; j++) {
      const wx = x0 + 14 + j * cw + (cw - 22) * 0.5;
      p.win(wx, y, 22, 26, 4, tint * 31 + f * 7 + j);
    }
  }
  if (p.inkPass) return;
  const n = 8;
  const seg = (bw - 8) / n;
  for (let i = 0; i < n; i += 2) {
    const sx = x0 + 4 + i * seg;
    p.fill([sx, -48, sx + seg, -48, sx + seg, -38, sx, -38], 0xfffaf0);
  }
  p.dot(6, -20, 2, 0xffd23f);
  p.rect(-x0 - 16, top, 16, -top, SHADE, 0.1);
  p.rect(x0, top, bw, 5, SHADE, 0.12);
  p.rect(x0 + 3, top + 4, 3, -top - 8, 0xffffff, 0.28);
  if (c.winter) {
    if (pitched) p.fill([x0 * 0.55, top - 18, -x0 * 0.55, top - 18, 0, top - 42], SNOWC);
    else p.rect(x0 - 6, top - 16, bw + 12, 6, SNOWC);
  }
}

// --- street ------------------------------------------------------------------
function drawLamp(p: Pen, c: ArtCtx): void {
  const on = c.night;
  const hx = 34;
  const hy = -150;
  if (!p.inkPass && on) {
    p.oval(34, 0, 96, 26, 0xffd973, 0.2);
    p.oval(34, 0, 58, 15, 0xffe68c, 0.22);
  }
  const pole = c.tint === 0 ? 0x3f5a66 : 0x8a5a36;
  p.rrect(-8, -16, 16, 16, 4, pole);
  p.rect(-3.5, -150, 7, 140, pole);
  p.arc(17, -150, 17, Math.PI, TAU, pole, 5);
  p.poly([hx - 12, hy + 4, hx + 12, hy + 4, hx + 7, hy - 6, hx - 7, hy - 6], pole);
  p.c(hx, hy + 9, 7, 0xfff4c0);
  if (p.inkPass) return;
  p.rect(1, -150, 2.5, 134, 0xffffff, 0.2);
  if (on) {
    p.dot(hx, hy + 9, 7, 0xffec9a);
    p.glow(hx, hy + 11, 46, 0xffe073, 0.4);
    p.dot(hx, hy + 10, 24, 0xffeb99, 0.3);
  }
}

function drawBench(p: Pen, c: ArtCtx): void {
  const wood = 0xc98a4b;
  const iron = 0x4a4058;
  p.line(-24, 0, -24, -18, iron, 4);
  p.line(24, 0, 24, -18, iron, 4);
  p.line(-26, -18, -26, -42, iron, 3);
  p.line(26, -18, 26, -42, iron, 3);
  p.rrect(-32, -42, 64, 8, 3, wood);
  p.rrect(-32, -23, 64, 7, 3, wood);
  if (p.inkPass) return;
  p.rect(-30, -41, 60, 2, 0xffffff, 0.3);
  p.rect(-30, -22, 60, 2, 0xffffff, 0.3);
  p.rect(-32, -37, 64, 3, SHADE, 0.15);
  if (c.winter) {
    p.rect(-30, -26, 60, 3, SNOWC);
    p.rect(-30, -45, 60, 3, SNOWC);
  }
}

function drawHydrant(p: Pen): void {
  p.rrect(-10, -30, 20, 30, 5, 0xff4d5a);
  p.c(0, -30, 10, 0xff4d5a);
  p.rect(-15, -24, 30, 7, 0xe23b3b);
  p.rect(-12, -4, 24, 4, 0xe23b3b);
  if (p.inkPass) return;
  p.dot(0, -40, 3, 0xe23b3b);
  p.dot(-4, -12, 1.6, EYE);
  p.dot(4, -12, 1.6, EYE);
  p.dot(-4, -33, 3, 0xffffff, 0.35);
  p.rect(5, -28, 5, 24, SHADE, 0.14);
}

function drawMarker(p: Pen, c: ArtCtx): void {
  p.rrect(-4, -38, 8, 38, 3, 0xfffaf0);
  p.rect(-4, -32, 8, 7, 0x3b3548);
  if (p.inkPass) return;
  p.rect(-3, -31, 6, 5, c.night ? 0xffb03a : 0xff6a3d);
  if (c.night) p.glow(0, -28.5, 8, 0xff9933, 0.5);
}

function drawPole(p: Pen): void {
  p.rect(-4, -170, 8, 170, 0x8a5a36);
  p.rect(-26, -160, 52, 6, 0x8a5a36);
  p.c(-22, -163, 3, 0xe9eef5);
  p.c(22, -163, 3, 0xe9eef5);
  if (p.inkPass) return;
  p.rect(1, -170, 3, 170, SHADE, 0.16);
  p.rect(-3, -168, 1.5, 160, 0xffffff, 0.22);
}

// --- viaduct -----------------------------------------------------------------
function archFill(p: Pen, cx: number, half: number, ytop: number, rise: number, col: number): void {
  const pts = [cx - half, ytop];
  for (let j = 0; j <= 12; j++) {
    const a = Math.PI - (j / 12) * Math.PI;
    pts.push(cx + Math.cos(a) * half, ytop + rise - Math.sin(a) * (rise - 8));
  }
  pts.push(cx + half, ytop);
  p.poly(pts, col);
}

function drawViaduct(p: Pen, c: ArtCtx): void {
  const stone = 0xd6c2a6;
  const dark = 0xb29c80;
  const deck = -420;
  const piers = [470, 990, 1510, 2030, 2550, 3070];
  for (const sx of [-1, 1]) for (const px of piers) p.rect(px * sx - 50, deck + 40, 100, -deck - 40, stone);
  archFill(p, 0, 420, deck + 40, 120, stone);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < piers.length - 1; i++) {
      archFill(p, ((piers[i] + piers[i + 1]) * 0.5) * sx, (piers[i + 1] - piers[i]) * 0.5 - 50, deck + 40, 100, stone);
    }
  }
  p.rect(-3400, deck - 6, 6800, 50, stone);
  p.rect(-3400, deck - 18, 6800, 12, dark);
  // frozen train
  const tx = 300;
  const cols = [0xff4d5a, 0xffd23f, 0x3d8bff, 0x3cb44a];
  const base = deck - 18;
  for (let car = 0; car < 4; car++) {
    const cx = tx - car * 160;
    p.c(cx - 42, base - 6, 13, TIRE);
    p.c(cx + 42, base - 6, 13, TIRE);
    if (car === 0) {
      p.rect(cx + 26, base - 112, 18, 30, 0x3b3548);
      p.rrect(cx - 68, base - 96, 64, 80, 10, cols[0]);
      p.rrect(cx - 6, base - 66, 74, 50, 14, cols[0]);
      p.win(cx - 58, base - 86, 42, 30, 6, -1);
    } else {
      p.rrect(cx - 66, base - 72, 132, 56, 12, cols[car]);
      p.win(cx - 52, base - 62, 40, 26, 6, -1);
      p.win(cx + 12, base - 62, 40, 26, 6, -1);
    }
  }
  if (p.inkPass) return;
  for (let x = -3200; x < 3200; x += 160) p.stroke([x, deck - 4, x, deck + 42], dark, 3);
  for (const px of piers) {
    for (const sx of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const y = deck + 120 + j * 70;
        p.stroke([px * sx - 50, y, px * sx + 50, y], dark, 3);
      }
      p.rect(px * sx + 30, deck + 40, 20, -deck - 40, SHADE, 0.1);
    }
  }
  p.rect(-3400, deck + 22, 6800, 18, SHADE, 0.12);
  if (c.winter) p.rect(-3400, deck - 26, 6800, 9, SNOWC);
  p.dot(tx + 66, deck - 58, 4, 0xfff4b0);
  p.dot(tx + 28, deck - 64, 4, EYE);
  p.dot(tx + 48, deck - 64, 4, EYE);
  arcStroke(p, tx + 38, deck - 54, 8, 0.4, Math.PI - 0.4, EYE, 3, 1, 8);
  for (let i = 0; i < 4; i++) {
    const t = i * 0.25 + 0.1;
    p.dot(tx + 35 - t * 90, deck - 140 - t * 50, 10 + t * 16, 0xffffff, 0.7 * (1 - t));
  }
}

// --- bunting -----------------------------------------------------------------
function drawBunting(p: Pen): void {
  const hw = 480;
  const top = -330;
  p.line(-hw, 0, -hw, top - 10, 0xf4f1ea, 9);
  p.line(hw, 0, hw, top - 10, 0xf4f1ea, 9);
  p.c(-hw, top - 14, 9, 0xff4d5a);
  p.c(hw, top - 14, 9, 0xff4d5a);
  const cols = [0xff4d5a, 0xffd23f, 0x3d8bff, 0x3cb44a, 0xc084fc, 0xff9f1c];
  const n = 17;
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pts.push(-hw + 2 * hw * u, top + 70 * (1 - Math.pow(2 * u - 1, 2)));
  }
  for (let i = 0; i < n; i++) p.line(pts[i * 2], pts[i * 2 + 1], pts[i * 2 + 2], pts[i * 2 + 3], 0x5b5f73, 3);
  for (let i = 0; i < n; i++) {
    const ax = pts[i * 2];
    const ay = pts[i * 2 + 1];
    const zx = pts[i * 2 + 2];
    const zy = pts[i * 2 + 3];
    const mx = (ax + zx) / 2;
    const my = (ay + zy) / 2 + 34;
    p.poly([ax, ay, zx, zy, mx, my], cols[i % cols.length]);
  }
  if (p.inkPass) return;
  for (let i = 0; i < n; i++) {
    const ax = pts[i * 2];
    const ay = pts[i * 2 + 1];
    const zx = pts[i * 2 + 2];
    const zy = pts[i * 2 + 3];
    p.fill([(ax + zx) / 2, (ay + zy) / 2 + 2, zx, zy, (ax + zx) / 2 + 2, (ay + zy) / 2 + 34], SHADE, 0.12);
  }
}

export const STRUCTURE_ART: ArtRegistry = {
  house: { draw: drawHouse, shadow: 52, tints: 5, seasonal: true, night: true },
  cabin: { draw: drawCabin, shadow: 54, tints: 5, seasonal: true, night: true },
  well: { draw: drawWell, shadow: 36, seasonal: true },
  windmill: {
    draw: drawWindmill,
    shadow: 40,
    seasonal: true,
    parts: [{ key: 'windmill_blades', x: 0, y: -152, spin: 1.1 }],
  },
  windmill_blades: { draw: (p) => drawWindmillBlades(p) },
  barn: { draw: drawBarn, shadow: 66, tints: 5, seasonal: true },
  silo: { draw: drawSilo, shadow: 26, seasonal: true },
  haystack: { draw: drawHaystack, shadow: 38, seasonal: true },
  haybale: { draw: drawHaybale, shadow: 44, tints: 5, seasonal: true },
  scarecrow: { draw: drawScarecrow, shadow: 24, tints: 5 },
  umbrella: { draw: drawUmbrella, shadow: 36, tints: 5 },
  boat: { draw: drawBoat, shadow: 0, tints: 5, anim: 'float', seasonal: true },
  buoy: { draw: drawBuoy, shadow: 0, anim: 'float', seasonal: true, night: true },
  lighthouse: { draw: drawLighthouse, shadow: 0, seasonal: true, night: true },
  building: { draw: drawBuilding, shadow: 74, tints: 16, seasonal: true, night: true },
  lamp: { draw: drawLamp, shadow: 10, tints: 2, night: true },
  bench: { draw: drawBench, shadow: 32, seasonal: true },
  hydrant: { draw: (p) => drawHydrant(p), shadow: 12 },
  marker: { draw: drawMarker, shadow: 6, night: true },
  pole: { draw: (p) => drawPole(p), shadow: 8 },
  viaduct: { draw: drawViaduct, shadow: 0, seasonal: true },
  bunting: { draw: (p) => drawBunting(p), shadow: 0 },
};
