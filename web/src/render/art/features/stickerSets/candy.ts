/** Album stickers: Candy (ids from config/stickers.ts). Kit: ../stickerKit.ts. */

import type { ArtRegistry } from '../../types';
import { badge, rot, rrp, smooth, W, type Fn } from '../stickerKit';

const candy: Fn = (d) => {
  // twisted wrapper ends
  for (const s of [-1, 1]) {
    d.poly(smooth([s * 22, -2, s * 34, -8, s * 40, -22, s * 42, -4, s * 44, 16, s * 36, 10, s * 22, 4], 3), 0xff4f9a);
    d.det([s * 28, -2, s * 40, -4], W, 1.6);
    d.det([s * 28, 3, s * 38, 8], W, 1.6);
  }
  d.e(0, 0, 25, 21, 0xff7ab8);
  d.det([-6, -20, -14, 19], 0xffffff, 3.5);
  d.det([14, -19, 6, 20], 0xffffff, 3.5);
  d.hl(-10, -11, 8, 3.5, W, 0.65);
  d.dot(14, -8, 2, W, 0.7);
  d.blush(0, 7, 13, 3.4);
  d.face(0, 0, 7, 2.8);
};

const donut: Fn = (d) => {
  d.c(0, 0, 37, 0xe9a95c);
  const g: number[] = [];
  const n = 12;
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n;
    const r = i % 2 === 0 ? 33 : 28;
    g.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  d.poly(smooth(g, 5), 0xff7fb5);
  d.hl(-18, -18, 9, 3.5, W, 0.55);
  d.c(0, 0, 11, 0xffe0f0);
  const sp: [number, number, number, number][] = [
    [-24, -4, 0.5, 0xffd23f], [-14, -24, 1.8, 0x4aa8f0], [8, -26, 0.3, 0x6cd36c], [22, -14, 2.2, 0xffffff],
    [26, 6, 1, 0xffd23f], [-26, 14, 2.6, 0x6cd36c], [-8, 28, 0.8, 0x4aa8f0], [14, 24, 2, 0xffffff], [-6, -14, 1.3, 0xffffff],
  ];
  for (const [x, y, a, c] of sp) d.det(rot([-3, 0, 3, 0], a, 0, 0).map((v, i) => v + (i % 2 === 0 ? x : y)), c, 3);
  d.eyes(0, 19, 6, 2.2);
  d.smile(0, 21, 3.4, 1.8);
  d.blush(0, 23, 11, 2.4);
};

const cake: Fn = (d) => {
  d.e(0, 36, 40, 7, 0xffffff);
  d.poly(rrp(-32, 14, 64, 24, 5), 0xff8fb8);
  d.poly(rrp(-24, -10, 48, 26, 5), 0xffe6a8);
  d.det([-24, 4, 24, 4], 0xff8fb8, 2.5);
  // frosting on top with drips
  d.poly(smooth([-28, -8, -26, -18, 0, -22, 26, -18, 28, -8, 24, 0, 20, -6, 14, 4, 8, -4, 2, 2, -4, -6, -12, 4, -18, -4, -24, 0], 3), 0xffffff);
  // candle
  d.poly(rrp(-3.5, -40, 7, 20, 2), 0x4aa8f0);
  d.det([-3, -34, 3, -37], W, 2);
  d.poly(smooth([0, -52, 5, -46, 3, -42, -3, -42, -5, -46], 4), 0xffb02e);
  d.dot(0, -45, 1.8, 0xfff2a0);
  d.hl(-18, -14, 5, 2.5, W, 0.7);
  d.dot(-14, 22, 2, 0xffffff);
  d.dot(18, 30, 2, 0xffffff);
  d.dot(-24, 31, 2, 0xffd23f);
  d.dot(26, 21, 2, 0xffd23f);
  d.dot(8, 21, 2, 0xffffff);
  d.dot(14, -12, 2.2, 0xff4f9a);
  d.dot(-12, -14, 2.2, 0x4aa8f0);
  d.eyes(0, 22, 9, 2.6);
  d.smile(0, 25, 4, 2);
  d.blush(0, 28, 16, 3);
};

const chocolate: Fn = (d) => {
  const a = -0.18;
  const R = (pts: number[]): number[] => rot(pts, a);
  // bar
  d.poly(R(rrp(-24, -40, 48, 80, 5)), 0x7a4426);
  for (const gx of [-8, 8]) d.det(R([gx, -38, gx, -8]), 0x5a3018, 2.4);
  d.det(R([-22, -24, 22, -24]), 0x5a3018, 2.4);
  d.hl(-12, -32, 4, 2.5, W, 0.4);
  d.hl(4, -32, 4, 2.5, W, 0.25);
  // paper wrapper (lower)
  d.poly(R(rrp(-26, 0, 52, 42, 5)), 0xff5a6a);
  d.det(R([-26, 20, 26, 20]), 0xe03a50, 2.4);
  d.poly(R(rrp(-12, 12, 24, 14, 4)), 0xffe08a);
  // foil peeled on top of the paper
  d.poly(R(smooth([-27, 2, -22, -8, -14, -2, -6, -10, 2, -2, 10, -10, 18, -2, 24, -8, 27, 2, 20, 8, 0, 6, -20, 8], 3)), 0xd7dde6);
  d.det(R([-14, -2, -10, 4]), W, 1.6);
  d.det(R([6, -4, 10, 3]), W, 1.6);
  d.eyes(...(rot([0, -22], a) as [number, number]), 8, 2.6);
  const [sx, sy] = rot([0, -18], a);
  d.smile(sx, sy, 4.5, 2);
};

const gummy: Fn = (d) => {
  const col = 0xff6a3d;
  d.grp(() => {
    d.c(-20, -24, 9, col);
    d.c(20, -24, 9, col);
    d.line(-14, 4, -34, 12, col, 14);
    d.line(14, 4, 34, 12, col, 14);
    d.line(-10, 22, -16, 36, col, 15);
    d.line(10, 22, 16, 36, col, 15);
    d.e(0, 12, 20, 24, col);
    d.c(0, -18, 24, col);
  });
  d.c(-20, -24, 4.5, 0xffa07a);
  d.c(20, -24, 4.5, 0xffa07a);
  d.hl(-10, -30, 8, 4, W, 0.6);
  d.hl(-12, 6, 4, 9, W, 0.45);
  d.hl(-30, 9, 4, 2, W, 0.5);
  d.hl(-15, 33, 2.5, 3.5, W, 0.5);
  d.e(0, -10, 9, 7, 0xffb08a);
  d.dot(0, -12, 3.2, 0x8a2a1a);
  d.eyes(0, -22, 9, 3);
  d.smile(0, -10, 4, 1.8);
  d.blush(0, -14, 15, 3.2);
};

export const CANDY_ART: ArtRegistry = {
  'st:candy': badge(0xffe0f0, candy),
  'st:donut': badge(0xfff0d0, donut),
  'st:cake': badge(0xffe8f4, cake),
  'st:chocolate': badge(0xf6e2d2, chocolate),
  'st:gummy': badge(0xffe4d8, gummy),
};
