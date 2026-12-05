/**
 * The mountain railway: a stone viaduct that runs across the whole view and a cheerful train that
 * crosses it.
 *
 * The viaduct is tiled so it can reach far past both screen edges: `viaduct` is the centre piece
 * with the wide arch over the road (local x -1140..1140); `viaduct_span` is a 2080-unit stretch of
 * four arches whose origin sits on the shared pier at its left end (mirror it for the left side).
 * The train stickers stand with their wheels on the viaduct rails (y = RAIL) and face +x; mirror
 * them to drive left. All origins are on the ground, like every other decor sticker.
 */

import type { Pen } from '../Pen';
import { EYE, SKIN, TIRE } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

/** Top of the deck slab, and the top of the rails the train rolls on. */
export const DECK = -420;
export const RAIL = DECK - 14;
/** Distance between pier centres. */
export const PIER_STEP = 520;
/** Half width of the centre piece; spans start here. */
export const CENTRE_HALF = 1140;
export const SPAN_W = PIER_STEP * 4;
/** Lengths along the track (origin to origin) used to couple the train. */
export const LOCO_BACK = 112;
export const CAR_HALF = 98;
export const COUPLE_GAP = 6;

const STONE = 0xd8c4a8;
const STONE_DK = 0xb59e82;
const STONE_LT = 0xeadcc6;
const MORTAR = 0xa48c70;
const SHADE = 0x2a2140;
const SNOWC = 0xfbfdff;
const STEEL = 0x6f6a7a;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function lighten(col: number, t: number): number {
  const f = (v: number) => Math.round(v + (255 - v) * t);
  return (f((col >> 16) & 255) << 16) | (f((col >> 8) & 255) << 8) | f(col & 255);
}
function darken(col: number, t: number): number {
  const f = (v: number) => Math.round(v * (1 - t));
  return (f((col >> 16) & 255) << 16) | (f((col >> 8) & 255) << 8) | f(col & 255);
}

// --- viaduct ------------------------------------------------------------------------------------

const WALL_BOT = DECK + 40;

interface Arch {
  cx: number;
  half: number;
  /** Height of the crown below the wall top (8 = crown just under the cornice). */
  rise: number;
}

/** Points of the arch intrados (the curve), left to right. */
function archCurve(a: Arch, grow = 0, n = 16): number[] {
  const pts: number[] = [];
  const ry = a.rise - 8 + grow;
  const cy = WALL_BOT + a.rise;
  for (let j = 0; j <= n; j++) {
    const t = Math.PI - (j / n) * Math.PI;
    pts.push(a.cx + Math.cos(t) * (a.half + grow), cy - Math.sin(t) * ry);
  }
  return pts;
}

/** The spandrel wall above an arch opening. */
function spandrel(p: Pen, a: Arch): void {
  const pts = [a.cx - a.half, WALL_BOT, ...archCurve(a), a.cx + a.half, WALL_BOT];
  p.poly(pts, STONE);
}

function pierShape(p: Pen, x: number, top: number): void {
  p.rect(x - 50, top, 100, -top, STONE);
  p.poly([x - 50, -130, x + 50, -130, x + 64, -26, x - 64, -26], STONE);
  p.rect(x - 72, -28, 144, 28, STONE_DK);
}

function pierDetail(p: Pen, x: number, top: number, seed: number, c: ArtCtx): void {
  // stone courses with staggered joints
  for (let y = top + 34, row = 0; y < -30; y += 34, row++) {
    const hw = y > -130 ? 50 + ((-130 - y) / -104) * 14 : 50;
    p.stroke([x - hw, y, x + hw, y], MORTAR, 2.2, 0.7);
    const off = row % 2 === 0 ? -18 : 16;
    p.stroke([x + off, y, x + off, y + 34], MORTAR, 2, 0.5);
  }
  // impost ledge at the arch springing
  p.rect(x - 58, -176, 116, 10, STONE_LT);
  p.rect(x - 58, -168, 116, 3, SHADE, 0.14);
  // sunlit left edge, shaded right side
  p.rect(x - 48, top, 6, -top - 130, 0xffffff, 0.18);
  p.poly([x + 28, top, x + 50, top, x + 50, -130, x + 64, -26, x + 38, -26, x + 28, -130], SHADE, 0.1);
  p.rect(x - 72, -28, 144, 5, 0xffffff, 0.2);
  // moss / drifts at the foot
  if (c.winter) {
    p.oval(x - 20, -26, 40, 9, SNOWC);
    p.oval(x + 30, -24, 30, 7, SNOWC);
  } else if (hash(seed) < 0.6) {
    const k = hash(seed + 3);
    p.oval(x - 40 + k * 30, -30, 26, 12, c.leaf[1], 0.9);
    p.oval(x - 20 + k * 30, -36, 16, 10, c.leaf[2], 0.9);
    p.oval(x + 34 - k * 20, -10, 20, 9, c.leaf[1], 0.85);
  }
}

function archDetail(p: Pen, a: Arch): void {
  // voussoir ring: a lighter band with radial joints and a keystone
  const inner = archCurve(a, 0, 16);
  const outer = archCurve(a, 26, 16);
  const ring: number[] = [];
  for (let i = 0; i < inner.length; i += 2) ring.push(inner[i], inner[i + 1]);
  for (let i = outer.length - 2; i >= 0; i -= 2) ring.push(outer[i], outer[i + 1]);
  p.fill(ring, STONE_LT, 0.75);
  for (let i = 2; i < inner.length - 2; i += 2) p.stroke([inner[i], inner[i + 1], outer[i], outer[i + 1]], MORTAR, 2, 0.6);
  p.stroke(outer, MORTAR, 2, 0.6);
  // a soft shade just under the arch crown (the vault seen from below)
  p.stroke(archCurve(a, -5, 16), SHADE, 8, 0.12);
  // a few odd stones in the wall
  for (let i = 0; i < 3; i++) {
    const h = hash(a.cx * 0.37 + i * 11);
    const sx = a.cx + (h - 0.5) * a.half * 1.4;
    const sy = WALL_BOT + 26 + hash(a.cx + i) * 30;
    p.rect(sx - 18, sy, 36, 16, i % 2 === 0 ? STONE_LT : STONE_DK, 0.55);
  }
}

function deckShape(p: Pen, x0: number, x1: number): void {
  p.rect(x0, DECK, x1 - x0, 40, STONE);
  p.rect(x0, DECK + 22, x1 - x0, 18, STONE_DK);
  // ballast bed and rail
  p.rect(x0, DECK - 10, x1 - x0, 10, 0x8d7d6e);
  p.rect(x0, RAIL, x1 - x0, 4, STEEL);
}

function deckDetail(p: Pen, x0: number, x1: number, c: ArtCtx): void {
  // sleepers peeking out of the ballast, the rail's shine
  for (let x = x0 + 10; x < x1; x += 30) p.rect(x, DECK - 8, 14, 6, 0x6b5440, 0.9);
  p.rect(x0, RAIL, x1 - x0, 1.6, 0xffffff, 0.55);
  // cornice dentils and stones of the slab
  for (let x = x0 + 8; x < x1; x += 28) p.rect(x, DECK + 40, 14, 8, STONE_DK);
  for (let x = x0 + 40; x < x1; x += 120) p.stroke([x, DECK + 2, x, DECK + 22], MORTAR, 2, 0.5);
  p.rect(x0, DECK + 2, x1 - x0, 4, 0xffffff, 0.22);
  p.rect(x0, DECK + 34, x1 - x0, 6, SHADE, 0.14);
  p.rect(x0, WALL_BOT + 8, x1 - x0, 14, SHADE, 0.1);
  if (c.winter) {
    p.rect(x0, DECK - 14, x1 - x0, 6, SNOWC);
    p.rect(x0, DECK + 18, x1 - x0, 5, SNOWC, 0.9);
  }
}

function lamp(p: Pen, x: number): void {
  p.rect(x - 4, DECK - 120, 8, 110, 0x4a4560);
  p.rrect(x - 13, DECK - 146, 26, 30, 6, 0x4a4560);
  p.rect(x - 9, DECK - 140, 18, 18, 0xffe9a8);
  p.poly([x - 17, DECK - 146, x + 17, DECK - 146, x, DECK - 160], 0x4a4560);
}
function lampDetail(p: Pen, x: number, c: ArtCtx): void {
  if (c.night) {
    p.rect(x - 9, DECK - 140, 18, 18, 0xfff2b0);
    p.glow(x, DECK - 131, 46, 0xffcc59, 0.6);
  }
  p.rect(x - 3, DECK - 118, 2, 100, 0xffffff, 0.25);
}

function signalShape(p: Pen, x: number): void {
  p.rect(x - 5, DECK - 200, 10, 190, 0x5b5f73);
  p.rrect(x - 16, DECK - 214, 32, 54, 8, 0x3b3548);
  p.c(x, DECK - 199, 8, 0xff4d5a);
  p.c(x, DECK - 175, 8, 0x3cd070);
  p.poly([x + 16, DECK - 150, x + 70, DECK - 158, x + 70, DECK - 146, x + 16, DECK - 140], 0xff4d5a);
}
function signalDetail(p: Pen, x: number, c: ArtCtx): void {
  p.rect(x + 40, DECK - 155, 10, 9, 0xfffaf0);
  p.dot(x - 3, DECK - 202, 2.5, 0xffffff, 0.7);
  p.dot(x - 3, DECK - 178, 2.5, 0xffffff, 0.7);
  if (c.night) {
    p.glow(x, DECK - 199, 22, 0xff4d5a, 0.45);
    p.glow(x, DECK - 175, 22, 0x3cd070, 0.45);
  }
}

function drawViaduct(p: Pen, c: ArtCtx): void {
  const H = CENTRE_HALF;
  const piers = [-H, -H + PIER_STEP, H - PIER_STEP, H];
  const arches: Arch[] = [
    { cx: 0, half: H - PIER_STEP - 50, rise: 300 },
    { cx: -H + PIER_STEP / 2, half: PIER_STEP / 2 - 50, rise: PIER_STEP / 2 - 42 },
    { cx: H - PIER_STEP / 2, half: PIER_STEP / 2 - 50, rise: PIER_STEP / 2 - 42 },
  ];
  for (const x of piers) pierShape(p, x, WALL_BOT);
  for (const a of arches) spandrel(p, a);
  deckShape(p, -H, H);
  lamp(p, -560);
  lamp(p, 560);
  signalShape(p, -H + 90);
  // keystone over the road with a little round emblem
  p.poly([-34, WALL_BOT, 34, WALL_BOT, 24, WALL_BOT + 44, -24, WALL_BOT + 44], STONE_LT);
  if (p.inkPass) return;
  piers.forEach((x, i) => pierDetail(p, x, WALL_BOT, i * 7 + 1, c));
  for (const a of arches) archDetail(p, a);
  deckDetail(p, -H, H, c);
  lampDetail(p, -560, c);
  lampDetail(p, 560, c);
  signalDetail(p, -H + 90, c);
  p.c(0, WALL_BOT + 20, 12, 0xffd23f);
  p.star(0, WALL_BOT + 20, 8, 3.5, 0xff8a3d);
  p.rect(20, WALL_BOT, 6, 44, SHADE, 0.12);
}

function drawViaductSpan(p: Pen, c: ArtCtx): void {
  const piers = [1, 2, 3, 4].map((i) => i * PIER_STEP);
  const arches: Arch[] = [0, 1, 2, 3].map((i) => ({ cx: (i + 0.5) * PIER_STEP, half: PIER_STEP / 2 - 50, rise: PIER_STEP / 2 - 42 }));
  for (const x of piers) pierShape(p, x, WALL_BOT);
  for (const a of arches) spandrel(p, a);
  deckShape(p, 0, SPAN_W);
  // a refuge balcony over the middle pier
  p.rrect(PIER_STEP * 2 - 70, DECK - 4, 140, 52, 8, STONE);
  if (p.inkPass) return;
  piers.forEach((x, i) => pierDetail(p, x, WALL_BOT, x * 0.13 + i, c));
  for (const a of arches) archDetail(p, a);
  deckDetail(p, 0, SPAN_W, c);
  p.rect(PIER_STEP * 2 - 66, DECK + 30, 132, 8, SHADE, 0.14);
  for (let x = PIER_STEP * 2 - 56; x <= PIER_STEP * 2 + 56; x += 22) p.rect(x, DECK + 52, 10, 10, STONE_DK);
}

// --- train --------------------------------------------------------------------------------------

const LOCO_COLS = [0xff4d5a, 0x3d8bff, 0x3cb44a, 0x8e6bd8, 0xff9f1c];
const CAR_COLS = [0xffd23f, 0x3d8bff, 0x3cb44a, 0xff5d8f, 0x24b5b0];

interface Wheel {
  x: number;
  r: number;
}

function wheelShapes(p: Pen, ws: readonly Wheel[], hub: number): void {
  for (const w of ws) {
    p.c(w.x, RAIL - w.r, w.r, TIRE);
    p.c(w.x, RAIL - w.r, w.r * 0.66, hub);
  }
}
function wheelDetail(p: Pen, ws: readonly Wheel[], frame: number): void {
  const rot = (frame / 4) * (Math.PI / 2);
  for (const w of ws) {
    const cy = RAIL - w.r;
    for (let k = 0; k < 4; k++) {
      const a = rot + (k * Math.PI) / 4;
      const dx = Math.cos(a) * w.r * 0.62;
      const dy = Math.sin(a) * w.r * 0.62;
      p.stroke([w.x - dx, cy - dy, w.x + dx, cy + dy], TIRE, Math.max(2, w.r * 0.14), 0.8);
    }
    p.dot(w.x, cy, w.r * 0.22, TIRE);
    p.dot(w.x - w.r * 0.3, cy - w.r * 0.35, w.r * 0.14, 0xffffff, 0.5);
  }
}

function drawLoco(p: Pen, c: ArtCtx): void {
  const col = LOCO_COLS[c.tint % 5];
  const dark = darken(col, 0.3);
  const B = RAIL;
  const f = c.frame;
  const wheels: Wheel[] = [{ x: -58, r: 24 }, { x: -6, r: 24 }, { x: 46, r: 24 }, { x: 92, r: 14 }];
  // smoke drifting back from the chimney (it moves along with the animation frames)
  for (let k = 0; k < 4; k++) {
    const t = k + f / 4;
    p.c(74 - t * 44, B - 152 - t * 20, 13 + t * 5, k % 2 === 0 ? 0xffffff : 0xf0f2f6);
  }
  // chimney, dome, whistle
  p.poly([62, B - 92, 86, B - 92, 92, B - 134, 56, B - 134], dark);
  p.rrect(52, B - 144, 44, 14, 6, 0x3b3548);
  p.ell(20, B - 94, 18, 14, 0xffd23f);
  p.rect(-12, B - 108, 8, 18, 0xffd23f);
  // boiler and smokebox
  p.rrect(-28, B - 98, 124, 58, 26, col);
  p.rect(-104, B - 46, 220, 18, 0x3b3548);
  // cab
  p.rrect(-104, B - 140, 82, 100, 8, col);
  p.rrect(-112, B - 148, 98, 14, 6, dark);
  p.win(-90, B - 128, 52, 36, 8, -1);
  // round smiling front
  p.c(104, B - 70, 30, 0x4a4560);
  p.c(106, B - 70, 24, lighten(col, 0.55));
  // cowcatcher, buffer
  p.poly([108, B - 30, 128, B - 30, 138, B - 2, 106, B - 2], 0x5b5f73);
  p.rect(-114, B - 40, 12, 14, 0x5b5f73);
  // headlamp
  p.rrect(88, B - 112, 22, 16, 5, 0xffd23f);
  wheelShapes(p, wheels, 0xff4d5a);
  if (p.inkPass) return;
  wheelDetail(p, wheels, f);
  // connecting rod
  const a = (f / 4) * Math.PI * 2;
  const ox = Math.cos(a) * 10;
  const oy = Math.sin(a) * 10;
  p.stroke([-58 + ox, B - 24 + oy, 46 + ox, B - 24 + oy], 0xd8dce6, 6);
  p.dot(-58 + ox, B - 24 + oy, 4, 0x8a8fa0);
  p.dot(-6 + ox, B - 24 + oy, 4, 0x8a8fa0);
  p.dot(46 + ox, B - 24 + oy, 4, 0x8a8fa0);
  // boiler bands, rivets, highlight
  for (const x of [8, 44, 78]) p.rect(x, B - 98, 6, 58, 0xffd23f, 0.9);
  p.rrect(-20, B - 92, 108, 10, 5, 0xffffff, 0.3);
  p.rect(-28, B - 52, 124, 8, SHADE, 0.16);
  for (let x = -96; x < 110; x += 18) p.dot(x, B - 37, 2, 0x8a8fa0);
  // cab details: driver with a cap waving from the window
  p.dot(-64, B - 106, 11, SKIN);
  p.rrect(-77, B - 124, 26, 9, 4, 0x3d4f8f);
  p.rect(-56, B - 118, 10, 4, 0x3d4f8f);
  p.dot(-68, B - 108, 1.8, EYE);
  p.dot(-60, B - 108, 1.8, EYE);
  p.arc(-64, B - 103, 4, 0.4, Math.PI - 0.4, EYE, 1.4);
  p.rect(-104, B - 134, 6, 90, 0xffffff, 0.2);
  p.rect(-30, B - 134, 8, 94, SHADE, 0.14);
  // the face
  p.c(98, B - 78, 4.5, 0xffffff);
  p.c(114, B - 78, 4.5, 0xffffff);
  p.c(99, B - 77, 3, EYE);
  p.c(115, B - 77, 3, EYE);
  p.c(98, B - 79, 1.2, 0xffffff);
  p.c(114, B - 79, 1.2, 0xffffff);
  p.arc(106, B - 68, 9, 0.35, Math.PI - 0.35, EYE, 2.6);
  p.c(92, B - 64, 4, 0xff7389, 0.45);
  p.c(120, B - 64, 4, 0xff7389, 0.45);
  // cowcatcher bars, lamp
  for (let x = 112; x < 134; x += 7) p.stroke([x, B - 28, x + 3, B - 4], 0x3b3548, 2);
  p.rrect(93, B - 108, 12, 8, 3, 0xfff6c8);
  if (c.night) p.glow(112, B - 104, 60, 0xffe08a, 0.55);
  if (c.winter) {
    p.rrect(-112, B - 152, 98, 6, 3, SNOWC);
    p.oval(20, B - 106, 14, 4, SNOWC);
  }
}

function bogie(): Wheel[] {
  return [{ x: -70, r: 14 }, { x: -42, r: 14 }, { x: 42, r: 14 }, { x: 70, r: 14 }];
}

function underframe(p: Pen): void {
  p.rect(-92, RAIL - 34, 184, 10, 0x3b3548);
  p.rect(-CAR_HALF, RAIL - 34, 8, 12, 0x5b5f73);
  p.rect(CAR_HALF - 8, RAIL - 34, 8, 12, 0x5b5f73);
}

const HAIR = [0x5a3a22, 0xf2c45a, 0x2a2140, 0xc8642c, 0x8a5a36];

function drawCoach(p: Pen, c: ArtCtx): void {
  const col = CAR_COLS[c.tint % 5];
  const B = RAIL;
  const wheels = bogie();
  underframe(p);
  p.rrect(-90, B - 112, 180, 82, 12, col);
  p.rrect(-96, B - 122, 192, 16, 8, darken(col, 0.28));
  const xs = [-76, -36, 4, 44];
  xs.forEach((x, i) => p.win(x, B - 98, 30, 30, 7, c.tint * 5 + i + 1));
  wheelShapes(p, wheels, 0xfffaf0);
  if (p.inkPass) return;
  wheelDetail(p, wheels, c.frame);
  // passengers (some windows empty), a waving hand now and then
  xs.forEach((x, i) => {
    const h = hash(c.tint * 13 + i);
    if (h < 0.3) return;
    const hx = x + 15;
    const hy = B - 78 + (c.frame % 2 === i % 2 ? 0 : 1);
    p.dot(hx, hy, 9, SKIN);
    p.arc(hx, hy - 2, 9, Math.PI, Math.PI * 2, HAIR[(c.tint + i) % 5], 6);
    p.dot(hx - 3, hy, 1.5, EYE);
    p.dot(hx + 3, hy, 1.5, EYE);
    p.arc(hx, hy + 2, 3, 0.4, Math.PI - 0.4, EYE, 1.2);
    if (h > 0.8) p.line(hx + 9, hy + 4, hx + 13, hy - 10 + (c.frame % 2) * 4, SKIN, 4);
  });
  // stripe, highlight, shade
  p.rect(-90, B - 62, 180, 8, 0xfffaf0, 0.9);
  p.rect(-84, B - 108, 168, 4, 0xffffff, 0.3);
  p.rect(-90, B - 40, 180, 10, SHADE, 0.14);
  p.rect(70, B - 106, 14, 70, SHADE, 0.08);
  if (c.winter) p.rrect(-96, B - 126, 192, 6, 3, SNOWC);
}

function drawTank(p: Pen, c: ArtCtx): void {
  const col = [0xfffaf0, 0x9aa4b8, 0xff9f1c, 0x3cb44a, 0xff5d6c][c.tint % 5];
  const B = RAIL;
  const wheels = bogie();
  underframe(p);
  p.rrect(-88, B - 96, 176, 62, 30, col);
  p.rrect(-14, B - 110, 28, 16, 5, darken(col, 0.25));
  wheelShapes(p, wheels, 0x5b5f73);
  if (p.inkPass) return;
  wheelDetail(p, wheels, c.frame);
  for (const x of [-46, 0, 46]) p.rect(x - 3, B - 96, 6, 62, darken(col, 0.18), 0.8);
  p.rrect(-76, B - 90, 152, 10, 5, 0xffffff, 0.35);
  p.rect(-80, B - 48, 160, 10, SHADE, 0.14);
  p.ell(0, B - 66, 16, 12, 0xffffff, 0.4);
  p.star(0, B - 66, 9, 4, darken(col, 0.35));
  if (c.winter) p.oval(0, B - 96, 60, 6, SNOWC);
}

function drawWagon(p: Pen, c: ArtCtx): void {
  const B = RAIL;
  const wheels = bogie();
  const cargo = c.tint % 5;
  underframe(p);
  // the load sticks out over the sides
  if (cargo === 0) {
    for (let i = 0; i < 3; i++) p.cap(-84, B - 74 - i * 16 - (i === 2 ? 0 : 0), 84, B - 74 - i * 16, 9, 0xb97a48);
    p.cap(-70, B - 106, 70, B - 106, 9, 0xa86c3d);
  } else if (cargo === 1) {
    p.poly([-82, B - 72, -50, B - 100, -6, B - 112, 40, B - 102, 82, B - 74], 0x3b3548);
  } else if (cargo === 2) {
    for (let i = 0; i < 5; i++) p.c(-64 + i * 32, B - 84 - (i % 2) * 10, 17, 0xff8a1f);
  } else if (cargo === 3) {
    const cols = [0xff5d6c, 0x3d8bff, 0x3cb44a, 0xc084fc];
    for (let i = 0; i < 4; i++) p.rect(-80 + i * 40, B - 108 + (i % 2) * 12, 34, 40, cols[i]);
  } else {
    p.rrect(-82, B - 104, 78, 40, 10, 0xf2cf5b);
    p.rrect(4, B - 104, 78, 40, 10, 0xf2cf5b);
  }
  p.rrect(-90, B - 78, 180, 46, 6, 0x9b6a43);
  wheelShapes(p, wheels, 0xffd23f);
  if (p.inkPass) return;
  wheelDetail(p, wheels, c.frame);
  for (let x = -60; x <= 60; x += 40) p.rect(x - 2, B - 78, 4, 46, 0x7a4f2e, 0.9);
  p.rect(-90, B - 76, 180, 5, 0xffffff, 0.22);
  p.rect(-90, B - 42, 180, 10, SHADE, 0.16);
  if (cargo === 0) for (const x of [-84, 84]) for (let i = 0; i < 3; i++) p.dot(x, B - 74 - i * 16, 5, 0xe8c08a);
  if (cargo === 2) for (let i = 0; i < 5; i++) p.rect(-65 + i * 32, B - 104 - (i % 2) * 10, 3, 6, 0x3cb44a);
  if (cargo === 3) for (let i = 0; i < 4; i++) {
    const x = -63 + i * 40;
    const y = B - 108 + (i % 2) * 12;
    p.rect(x - 2, y, 4, 40, 0xfffaf0, 0.9);
    p.rect(x - 17, y + 16, 34, 4, 0xfffaf0, 0.9);
  }
  if (cargo === 4) for (const x of [-43, 43]) p.stroke([x - 30, B - 84, x + 30, B - 84], 0xd9a93a, 2);
  if (c.winter) p.oval(0, B - 100, 70, 8, SNOWC);
}

function drawCaboose(p: Pen, c: ArtCtx): void {
  const col = 0xe8473a;
  const B = RAIL;
  const wheels: Wheel[] = [{ x: -52, r: 14 }, { x: 52, r: 14 }];
  underframe(p);
  p.rrect(-74, B - 104, 148, 72, 10, col);
  p.rrect(-82, B - 112, 164, 12, 6, darken(col, 0.3));
  p.rrect(-26, B - 140, 52, 32, 6, col);
  p.rrect(-32, B - 146, 64, 10, 5, darken(col, 0.3));
  p.rect(-4, B - 170, 8, 26, 0x3b3548);
  p.win(-18, B - 134, 14, 16, 4, c.tint * 3 + 1);
  p.win(4, B - 134, 14, 16, 4, c.tint * 3 + 2);
  p.win(-60, B - 90, 30, 28, 7, c.tint * 3 + 3);
  p.win(30, B - 90, 30, 28, 7, c.tint * 3 + 4);
  p.rrect(-14, B - 96, 28, 62, 5, darken(col, 0.18));
  wheelShapes(p, wheels, 0xfffaf0);
  if (p.inkPass) return;
  wheelDetail(p, wheels, c.frame);
  p.rect(-74, B - 54, 148, 6, 0xffd23f, 0.9);
  p.rect(-68, B - 100, 136, 4, 0xffffff, 0.3);
  p.rect(-74, B - 42, 148, 10, SHADE, 0.16);
  p.dot(8, B - 66, 3, 0xffd23f);
  p.c(-80, B - 64, 5, 0xff2d3a);
  p.c(80, B - 64, 5, 0xff2d3a);
  if (c.night) {
    p.glow(-80, B - 64, 20, 0xff4040, 0.5);
    p.glow(80, B - 64, 20, 0xff4040, 0.5);
  }
  if (c.winter) p.rrect(-32, B - 150, 64, 6, 3, SNOWC);
}

export const RAILWAY_ART: ArtRegistry = {
  viaduct: { draw: drawViaduct, shadow: 0, seasonal: true, night: true },
  viaduct_span: { draw: drawViaductSpan, shadow: 0, seasonal: true },
  train_loco: { draw: drawLoco, tints: 5, frames: 4, fps: 10, seasonal: true, night: true },
  train_coach: { draw: drawCoach, tints: 5, frames: 4, fps: 10, seasonal: true, night: true },
  train_tank: { draw: drawTank, tints: 5, frames: 4, fps: 10, seasonal: true },
  train_wagon: { draw: drawWagon, tints: 5, frames: 4, fps: 10, seasonal: true },
  train_caboose: { draw: drawCaboose, tints: 1, frames: 4, fps: 10, seasonal: true, night: true },
};
