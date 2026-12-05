/** A kid cycling along a path parallel to the road, seen head-on (variant 0) or from behind (variant 1). */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { SKIN, TIRE } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const SHADE = 0x2a2140;
const COLS = [0xff5d6c, 0x3d8bff, 0xffb21f, 0x3cb44a, 0x8e6bd8];
const PANTS = 0x3b4a7a;
const SHOE = 0xf4f1ea;

function wheel(p: Pen, rear: boolean): void {
  p.rrect(-6, -48, 12, 48, 6, TIRE);
  if (p.inkPass) return;
  p.rrect(-2.2, -34, 4.4, 20, 2.2, 0xcfd6e4);
  p.rrect(-4.6, -44, 2, 38, 1, 0xffffff, 0.18);
  p.rrect(2.6, -44, 2, 38, 1, SHADE, 0.2);
  if (rear) p.rrect(-2.5, -46, 5, 4, 1.5, 0xff3030);
}

function legs(p: Pen, by: number, frame: number): void {
  const t = (frame / 4) * TAU;
  for (const s of [-1, 1]) {
    const a = t + (s < 0 ? 0 : Math.PI);
    const sn = Math.sin(a);
    const hx = s * 8;
    const hy = -62 + by;
    const fx = s * 13;
    const fy = -34 + 6 * sn;
    const kx = s * 17;
    const ky = -53 + 9 * sn + by * 0.5;
    p.cap(hx, hy, kx, ky, 5.5, PANTS);
    p.cap(kx, ky, fx, fy - 2, 4.6, PANTS);
    p.ell(fx + s * 1.5, fy + 1, 7.5, 4.2, SHOE);
  }
}

function arms(p: Pen, by: number, col: number): void {
  for (const s of [-1, 1]) {
    p.cap(s * 15, -91 + by, s * 25, -69, 4.6, col);
    p.c(s * 27, -67, 4.6, SKIN);
  }
}

function bars(p: Pen): void {
  p.line(0, -70, 0, -52, 0x8a93a8, 4);
  p.line(-29, -67, 29, -67, 0x8a93a8, 4);
  p.rrect(-33, -71, 9, 8, 3.5, 0x2a2140);
  p.rrect(24, -71, 9, 8, 3.5, 0x2a2140);
}

function helmetBits(p: Pen, c: ArtCtx, col: number, y: number, rx: number, ry: number): void {
  p.ell(0, y, rx, ry, col);
  if (p.inkPass) return;
  p.stroke([-2, y - ry + 1, -2, y - 2], 0xffffff, 3, 0.4);
  p.stroke([4, y - ry + 2, 6, y - 3], 0xffffff, 3, 0.4);
  p.oval(-7, y - ry * 0.55, 5, 2.4, 0xffffff, 0.4);
  if (c.winter) p.snowtop(0, y - ry + 6, rx * 0.9);
}

function draw(p: Pen, c: ArtCtx): void {
  const col = COLS[((c.tint % 5) + 5) % 5];
  const front = c.variant === 0;
  const by = c.frame % 2 === 0 ? 0 : -1.5;

  if (front) {
    wheel(p, false);
    p.line(0, -48, 0, -62, 0x8a93a8, 4);
    legs(p, by, c.frame);
    bars(p);
    // torso
    p.poly([-16, -94 + by, 16, -94 + by, 11, -62 + by, -11, -62 + by], col);
    arms(p, by, col);
    // head
    p.c(0, -101 + by, 13, SKIN);
    helmetBits(p, c, col, -110 + by, 16, 10.5);
    if (c.winter) p.rrect(-13, -91 + by, 26, 7, 3, 0xff5d6c);
    if (p.inkPass) return;
    p.eyes(-98 + by, 5.5, 2.7);
    p.smile(0, -95 + by, 4, 2);
    p.blush(-93 + by, 9.5, 2.6);
    // lamp
    p.dot(0, -58, 3.5, 0xfff0a0);
    p.dot(0, -58, 1.6, 0xffffff);
    p.glow(0, -58, 8, 0xfff0a0, 0.3);
    p.fill([4, -94 + by, 16, -94 + by, 11, -62 + by, 3, -62 + by], SHADE, 0.14);
    p.oval(-9, -86 + by, 3, 5, 0xffffff, 0.22);
  } else {
    bars(p);
    legs(p, by, c.frame);
    // backpack behind/over the shirt back
    p.poly([-16, -94 + by, 16, -94 + by, 11, -62 + by, -11, -62 + by], col);
    arms(p, by, col);
    p.rrect(-11, -92 + by, 22, 24, 6, 0xffffff);
    p.c(0, -101 + by, 13, 0x6b4a32);
    helmetBits(p, c, col, -106 + by, 16.5, 13.5);
    if (c.winter) p.rrect(-13, -91 + by, 26, 6, 3, 0xff5d6c);
    // rack + wheel on top
    p.rrect(-10, -58, 20, 4, 2, 0x8a93a8);
    wheel(p, true);
    if (p.inkPass) return;
    p.rrect(-9, -90 + by, 18, 3, 1.5, col, 0.5);
    p.rrect(-5, -80 + by, 10, 8, 3, col, 0.55);
    p.rrect(-11, -92 + by, 22, 24, 6, SHADE, 0.1);
    p.ell(0, -55, 4, 2.6, 0xff3030);
    p.dot(-1, -55.6, 1, 0xffffff, 0.7);
    p.fill([4, -94 + by, 16, -94 + by, 11, -62 + by, 3, -62 + by], SHADE, 0.14);
  }
}

export const CYCLIST_ART: ArtRegistry = {
  cyclist: { draw, shadow: 20, tints: 5, variants: 2, frames: 4, fps: 8, seasonal: true },
};
