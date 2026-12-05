/**
 * Road events (level crossing signal mast, warning sign...). Prefix keys with 'ev:'. Drawn with Pen,
 * origin = ground point, Y down. The tunnel portal and the train are drawn live / reuse railway art.
 */

import type { Pen } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const RED = 0xff3b3b;
const RED_OFF = 0x7a2030;
const POLE_RED = 0xe8473a;

/** A rotated rectangle (centre, length, thickness, angle) as polygon points. */
function bar(cx: number, cy: number, len: number, th: number, ang: number): number[] {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const hx = (len / 2) * c;
  const hy = (len / 2) * s;
  const nx = (-s * th) / 2;
  const ny = (c * th) / 2;
  return [cx - hx - nx, cy - hy - ny, cx + hx - nx, cy + hy - ny, cx + hx + nx, cy + hy + ny, cx - hx + nx, cy - hy + ny];
}

/** Crossing mast: striped pole, crossbuck, two lamps. frame 0 = off, 1 = left lamp on, 2 = right lamp on. */
function drawSignal(p: Pen, c: ArtCtx): void {
  const f = c.frame;
  p.ell(0, 0, 30, 8, 0x6a6478, 0.9);
  for (let i = 0; i < 6; i++) p.rect(-7, -40 * (i + 1), 14, 40, i % 2 === 0 ? POLE_RED : 0xffffff);
  // crossbuck
  p.poly(bar(0, -262, 150, 24, 0.62), 0xfffaf0);
  p.poly(bar(0, -262, 150, 24, -0.62), 0xfffaf0);
  // lamp bar
  p.rrect(-62, -345, 124, 40, 16, 0x3b3548);
  const l = f === 1 ? RED : RED_OFF;
  const r = f === 2 ? RED : RED_OFF;
  p.c(-30, -325, 15, l);
  p.c(30, -325, 15, r);
  if (p.inkPass) return;
  p.dot(-34, -330, 4, 0xffffff, f === 1 ? 0.8 : 0.25);
  p.dot(26, -330, 4, 0xffffff, f === 2 ? 0.8 : 0.25);
  if (f === 1) p.glow(-30, -325, 38, RED, 0.5);
  if (f === 2) p.glow(30, -325, 38, RED, 0.5);
  p.rect(-3, -240, 6, 240, 0xffffff, 0.18);
  p.stroke(bar(0, -262, 150, 24, 0.62).slice(0, 4), 0xc9bfa8, 2, 0.6);
}

/** Yellow diamond warning sign with a tiny train. */
function drawWarn(p: Pen): void {
  p.rect(-5, -140, 10, 140, 0x8d8aa0);
  p.poly([0, -270, 70, -200, 0, -130, -70, -200], 0xffd23f);
  if (p.inkPass) return;
  p.stroke([0, -258, 58, -200, 0, -142, -58, -200], 0x2a2140, 3, 0.9, true);
  // train icon
  p.rect(-26, -214, 38, 22, 0x2a2140);
  p.rect(12, -226, 16, 34, 0x2a2140);
  p.rect(-12, -232, 8, 16, 0x2a2140);
  p.dot(-18, -188, 6, 0x2a2140);
  p.dot(0, -188, 6, 0x2a2140);
  p.dot(18, -188, 6, 0x2a2140);
  p.dot(-18, -188, 2.4, 0xffd23f);
  p.dot(0, -188, 2.4, 0xffd23f);
  p.dot(18, -188, 2.4, 0xffd23f);
  p.rect(-6, -150, 12, 6, 0xffffff, 0.2);
}

export const EVENTS_ART: ArtRegistry = {
  'ev:signal': { draw: drawSignal, frames: 3, fps: 1, tints: 1 },
  'ev:warn': { draw: drawWarn, shadow: 22 },
};
