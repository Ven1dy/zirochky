/** Album stickers: «Подорож» gifts for the 'candy' destination (ids from config/stickers.ts, trip: 'candy'). Kit: ../stickerKit.ts. */

import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, rot, rrp, smooth, W, type Fn } from '../stickerKit';

const cottonCandy: Fn = (d) => {
  d.grp(() => {
    d.line(0, 8, 0, 40, 0xf3d9a8, 6);
  });
  d.det([-1.5, 20, -1.5, 38], W, 1.4);
  d.grp(() => {
    d.c(-18, -8, 14, 0xff9cc8);
    d.c(18, -8, 14, 0xff9cc8);
    d.c(0, -22, 15, 0xff9cc8);
    d.c(-17, 8, 13, 0xff9cc8);
    d.c(17, 8, 13, 0xff9cc8);
    d.c(0, 0, 22, 0xff9cc8);
  });
  d.det(arcp(-16, -18, 8, 3.4, 5.2, 8), 0xffc6e0, 3);
  d.det(arcp(16, -14, 7, 4.4, 6.0, 8), 0xffc6e0, 3);
  d.det(arcp(-22, 6, 6, 2.6, 4.4, 8), 0xffc6e0, 3);
  d.hl(-8, -30, 6, 3, W, 0.7);
  d.dot(24, 2, 2, W, 0.7);
  d.blush(0, 4, 13, 3.4);
  d.face(0, -4, 7, 2.8);
};

const macaron: Fn = (d) => {
  const pink = 0xff9ec4;
  d.grp(() => {
    d.e(0, 18, 31, 11, pink);
    d.e(0, 4, 30, 6, 0xfff4c8);
    d.e(0, -12, 32, 19, pink);
  });
  // ruffled feet
  for (let i = -3; i <= 3; i++) {
    d.dot(i * 9, -1.5, 2.6, 0xffc6dc);
    d.dot(i * 8.6, 25.5, 2.4, 0xffc6dc);
  }
  d.det([-30, 4, 30, 4], 0xf0d88a, 2);
  d.hl(-14, -24, 9, 3.5, W, 0.65);
  d.dot(-24, -14, 2, W, 0.6);
  d.blush(0, -7, 15, 3.4);
  d.face(0, -14, 8, 2.8);
};

const candyCane: Fn = (d) => {
  const pts: number[] = [-8, 40, -8, -16, ...arcp(6, -16, 14, Math.PI, Math.PI * 2.5, 14)];
  d.path(pts, W, 14);
  // diagonal-ish red stripes along the cane
  const stripe = (a: number, b: number): void => {
    d.det(pts.slice(a * 2, b * 2 + 2), 0xff3b4e, 10);
  };
  d.det([-8, 36, -8, 31], 0xff3b4e, 10);
  d.det([-8, 24, -8, 18], 0xff3b4e, 10);
  d.det([-8, 11, -8, 5], 0xff3b4e, 10);
  d.det([-8, -2, -8, -8], 0xff3b4e, 10);
  stripe(3, 4);
  stripe(7, 8);
  stripe(11, 12);
  d.det([-12, -10, -12, 30], W, 1.8, false);
  // bow
  d.grp(() => {
    d.poly(smooth([-8, 0, -22, -8, -24, 8], 4), 0x4cc86a);
    d.poly(smooth([-8, 0, 6, -8, 8, 8], 4), 0x4cc86a);
    d.c(-8, 0, 4.5, 0x35a853);
  });
  d.hl(-12, -26, 3, 1.8, W, 0.8);
  d.eyes(-8, 21, 3.6, 2.4);
  d.smile(-8, 25.5, 2.8, 1.8);
  d.sparkle(26, 14, 5);
  d.sparkle(-30, -22, 4);
};

const jelly: Fn = (d) => {
  d.e(0, 34, 40, 8, W);
  d.e(0, 33, 28, 4, 0xe8eef6);
  const body = smooth([-25, 28, -27, 4, -20, -16, -8, -25, 8, -25, 20, -16, 27, 4, 25, 28, 0, 31], 5);
  d.poly(body, 0xff5f88);
  // wobble lines
  d.det(arcp(-33, 4, 5, -1.0, 1.0, 6), 0xff5f88, 2);
  d.det(arcp(33, 4, 5, Math.PI - 1.0, Math.PI + 1.0, 6), 0xff5f88, 2);
  // cream dollop + cherry
  d.poly(smooth([-10, -22, -6, -30, 0, -28, 6, -30, 10, -22, 0, -19], 4), W);
  d.c(0, -33, 5, 0xe02448);
  d.det([1, -38, 5, -45], 0x3f8a3a, 2);
  d.hl(-17, -5, 4, 11, W, 0.5);
  d.hl(-12, -17, 5, 2.5, W, 0.6);
  d.blush(0, 12, 14, 3.4);
  d.face(0, 4, 8, 3);
};

const marshmallow: Fn = (d) => {
  const a = -0.14;
  const R = (p: number[]): number[] => rot(p, a);
  d.grp(() => {
    d.poly(R(smooth(rrp(-30, -26, 60, 54, 17), 2)), 0xfff3f6);
  });
  d.det(R([-20, -21, -4, -24]), 0xffd0de, 2);
  // pink swirl on top
  d.det(R(arcp(14, -14, 5, 0, 5, 10)), 0xff9ec4, 2.4);
  d.hl(-18, -16, 7, 3, W, 0.9);
  const [bx, by] = rot([0, 11], a);
  d.blush(bx, by, 15, 3.4);
  const [fx, fy] = rot([0, 2], a);
  d.face(fx, fy, 8, 2.9);
  // sugar sparkles
  d.sparkle(-34, 22, 4, 0xffffff);
  d.sparkle(34, -30, 4, 0xffffff);
};

const waffle: Fn = (d) => {
  d.poly(rrp(-31, -29, 62, 58, 9), 0xf0b24e);
  const dk = 0xc47f22;
  for (const g of [-15, 0, 15]) {
    d.det([g, -27, g, 27], dk, 2.6);
    d.det([-29, g, 29, g], dk, 2.6);
  }
  // syrup with drips
  d.poly(smooth([-31, -29, 31, -29, 31, -14, 24, -12, 20, -4, 14, -12, 4, -10, -2, 2, -8, -10, -18, -12, -24, -6, -28, -14, -31, -16], 3), 0xb9631c);
  // butter pat
  d.poly(rrp(-9, -22, 18, 11, 3), 0xffe680);
  d.hl(-5, -19, 3.5, 1.5, W, 0.8);
  d.hl(-22, 8, 6, 2.5, W, 0.45);
  d.blush(0, 17, 14, 3.4);
  d.face(0, 9, 8, 2.9);
};

const cookie: Fn = (d) => {
  const g: number[] = [];
  const n = 14;
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n;
    g.push(Math.cos(a) * (i % 2 ? 35 : 38), Math.sin(a) * (i % 2 ? 35 : 38));
  }
  d.poly(smooth(g, 4), 0xe5a85e);
  d.det(arcp(0, 0, 31, 0.3, 1.9, 10), 0xc98838, 2.4);
  const chips: [number, number, number][] = [
    [-20, -18, 0.4], [14, -22, 1.2], [24, -2, 0.1], [-26, 6, 1.0], [-10, 26, 0.7], [18, 20, 1.5], [0, -30, 0.2],
  ];
  for (const [x, y, a] of chips) {
    d.fill(ep(x, y, 5.2, 4, a, 10), 0x6b3a1e);
    d.hl(x - 1.5, y - 1.2, 1.6, 1, W, 0.5);
  }
  d.hl(-20, -6, 6, 2.5, W, 0.4);
  d.blush(0, 8, 13, 3.4);
  d.face(0, 0, 7, 2.9);
};

const candyJar: Fn = (d) => {
  d.poly(rrp(-27, -16, 54, 56, 13), 0xe4f6ff);
  const beans: [number, number, number, number][] = [
    [-17, 34, 0.5, 0xff4f6a], [-4, 35, 1.2, 0xffd23f], [10, 34, 0.3, 0x6cd36c], [21, 31, 1.0, 0x4aa8f0],
    [-21, 22, 1.0, 0xffd23f], [-9, 24, 0.2, 0x9b6cf0], [6, 24, 0.9, 0xff8a3d], [19, 19, 0.4, 0xff4f9a],
    [-20, 8, 0.4, 0x6cd36c], [-8, 2, 1.1, 0xff4f6a], [7, 3, 0.1, 0x4aa8f0], [19, 4, 1.2, 0xffd23f],
    [-14, -9, 0.9, 0xff8a3d], [2, -10, 0.5, 0x9b6cf0], [15, -9, 1.0, 0x6cd36c],
  ];
  for (const [x, y, a, c] of beans) {
    d.fill(ep(x, y, 7.2, 5, a, 12), 0x3a2540);
    d.fill(ep(x, y, 6, 3.9, a, 12), c);
    d.hl(x - 1.5, y - 1.4, 1.8, 1, W, 0.6);
  }
  // label
  d.poly(rrp(-17, 8, 34, 20, 5), W);
  d.blush(0, 20, 12, 2.8);
  d.face(0, 15, 6.5, 2.4);
  // glass shine
  d.hl(-21, 6, 2.5, 18, W, 0.7);
  d.hl(-21, -10, 2.5, 3, W, 0.7);
  // lid
  d.poly(rrp(-21, -31, 42, 15, 5), 0xff4f6a);
  d.det([-14, -27, -14, -20], 0xff8a9a, 2.4);
  d.det([14, -27, 14, -20], 0xff8a9a, 2.4);
  d.hl(-8, -27, 6, 2, W, 0.6);
};

export const TRIP_CANDY_ART: ArtRegistry = {
  'st:cotton_candy': badge(0xffe4f2, cottonCandy),
  'st:macaron': badge(0xfff0dc, macaron),
  'st:candy_cane': badge(0xe2f6ec, candyCane),
  'st:jelly': badge(0xe8f2ff, jelly),
  'st:marshmallow': badge(0xece4ff, marshmallow),
  'st:waffle': badge(0xfff3d6, waffle),
  'st:cookie': badge(0xeaf4dc, cookie),
  'st:candy_jar': badge(0xfdeaf6, candyJar),
};
