/** Album stickers: «Подорож» gifts for the 'space' destination (ids from config/stickers.ts, trip: 'space'). Kit: ../stickerKit.ts. */

import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, rot, rrp, smooth, W, type Fn } from '../stickerKit';

const rocket: Fn = (d) => {
  const a = 0.5;
  const R = (pts: number[]): number[] => rot(pts, a);
  // flame
  d.poly(R(smooth([-7, 26, 0, 46, 7, 26, 0, 30], 4)), 0xff8a2a);
  d.poly(R(smooth([-3.5, 27, 0, 38, 3.5, 27, 0, 29], 4)), 0xffe066);
  d.grp(() => {
    // fins
    d.poly(R(smooth([-10, 8, -26, 20, -24, 34, -9, 26], 3)), 0xff5a6a);
    d.poly(R(smooth([10, 8, 26, 20, 24, 34, 9, 26], 3)), 0xff5a6a);
    // body
    d.poly(R(smooth([0, -44, 10, -26, 13, -4, 12, 24, 0, 28, -12, 24, -13, -4, -10, -26], 5)), 0xf4f6fa);
  });
  // nose cone
  d.poly(R(smooth([0, -44, 7, -31, 0, -27, -7, -31], 4)), 0xff5a6a);
  d.det(R([-12, 20, 12, 20]), 0xc9d2e0, 2.4);
  // window
  const [wx, wy] = rot([0, -8], a);
  d.c(wx, wy, 8, 0x6ec6ff);
  d.hl(wx - 3, wy - 3, 3, 2, W, 0.8);
  d.dot(wx + 1, wy + 1, 1.6, 0x2a3a6a);
  d.dot(wx - 2.2, wy + 1, 1.2, 0x2a3a6a);
  const [hx, hy] = rot([-6, -2], a);
  d.hl(hx, hy, 2, 4, W, 0.6);
  d.sparkle(-30, -24, 5);
  d.sparkle(32, 22, 4);
  d.dot(-33, 8, 1.8, W);
};

const astronaut: Fn = (d) => {
  // backpack
  d.poly(rrp(-26, -4, 52, 30, 8), 0xc9d2e0);
  // legs
  d.poly(rrp(-15, 24, 12, 16, 5), 0xf4f6fa);
  d.poly(rrp(3, 24, 12, 16, 5), 0xf4f6fa);
  d.poly(rrp(-17, 36, 16, 6, 3), 0x6a7fb0);
  d.poly(rrp(1, 36, 16, 6, 3), 0x6a7fb0);
  // arms
  d.e(-24, 12, 6, 11, 0xf4f6fa);
  d.e(24, 12, 6, 11, 0xf4f6fa);
  // body
  d.poly(rrp(-18, 2, 36, 32, 11), 0xf4f6fa);
  d.poly(rrp(-8, 12, 16, 10, 3), 0x4aa8f0);
  d.dot(-4, 17, 1.8, 0xff5a6a);
  d.dot(3, 17, 1.8, 0xffd23f);
  // helmet
  d.c(0, -17, 22, 0xf4f6fa);
  d.poly(smooth(ep(0, -16, 15, 12, 0, 16), 3), 0x2c3a66);
  d.hl(-7, -21, 4.5, 2.5, W, 0.6);
  d.hl(7, -10, 2.5, 1.5, W, 0.35);
  d.eyes(0, -16, 5.5, 2);
  d.smile(0, -13.5, 3, 1.8);
  d.blush(0, -11, 9.5, 2);
  d.line(16, -34, 20, -40, 0xc9d2e0, 3);
  d.dot(20, -41, 2.2, 0xff5a6a);
  d.sparkle(-34, -30, 4);
};

const planet: Fn = (d) => {
  const tilt = -0.35;
  const ring = (a0: number, a1: number): number[] => {
    const o: number[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = a0 + ((a1 - a0) * i) / 20;
      o.push(Math.cos(a) * 42, Math.sin(a) * 11);
    }
    return rot(o, tilt);
  };
  // back half of ring
  d.path(ring(Math.PI, Math.PI * 2), 0xffd23f, 6);
  d.c(0, 0, 26, 0xb58cf0);
  d.hl(-11, -13, 8, 4, W, 0.5);
  d.det(rot([-24, -4, -8, -9, 10, -9, 24, -4], tilt).map((v) => v), 0xd2b4ff, 3);
  d.dot(10, 12, 4, 0x9a6fe0);
  d.dot(-12, 14, 2.6, 0x9a6fe0);
  // front half of ring
  d.path(ring(0, Math.PI), 0xffd23f, 6);
  d.det(ring(0.25, Math.PI - 0.25), 0xfff0a0, 1.6);
  d.eyes(0, 1, 7, 2.4);
  d.smile(0, 3, 4, 2);
  d.blush(0, 6, 13, 2.8);
  d.sparkle(-32, -28, 5);
  d.sparkle(34, 26, 4);
};

const moon: Fn = (d) => {
  const pts = [...arcp(0, 0, 36, 0.98, Math.PI * 2 - 0.98, 30), ...arcp(22, 0, 30, Math.PI * 2 - 1.637, 1.637, 30)];
  d.poly(pts, 0xffe27a);
  d.hl(-30, -14, 2.6, 7, W, 0.6);
  d.dot(-20, 18, 3.2, 0xf2c94a);
  d.dot(-24, -22, 2.4, 0xf2c94a);
  d.dot(-14, -8, 0.01, 0xf2c94a);
  // sleepy face: closed eyes
  d.det(arcp(-28, -4, 3.4, 0.3, Math.PI - 0.3, 10), 0x2a2a4a, 1.6);
  d.det(arcp(-16, -4, 3.4, 0.3, Math.PI - 0.3, 10), 0x2a2a4a, 1.6);
  d.smile(-22, 6, 2.4, 1.6);
  d.blush(-22, 5, 10.5, 2.2);
  d.star(28, -22, 8, 0xffd23f);
  d.star(18, 26, 5, 0xffd23f);
  d.sparkle(34, 4, 4);
};

const satellite: Fn = (d) => {
  const a = -0.5;
  const R = (pts: number[]): number[] => rot(pts, a);
  // arms
  d.line(-14, 0, 14, 0, 0xc9d2e0, 4);
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 18 : -42;
    d.poly(R(rrp(x0, -12, 24, 24, 2)), 0x4aa8f0);
    d.det(R([x0 + 8, -12, x0 + 8, 12]), W, 1.4);
    d.det(R([x0 + 16, -12, x0 + 16, 12]), W, 1.4);
    d.det(R([x0, 0, x0 + 24, 0]), W, 1.4);
  }
  // body
  d.poly(R(rrp(-14, -14, 28, 28, 7)), 0xe2e8f2);
  d.poly(R(rrp(-14, -14, 28, 8, 4)), 0xffd23f);
  // dish
  d.arc(...(rot([0, -16], a) as [number, number]), 9, a - Math.PI * 1.1, a + Math.PI * 0.1, 0xff5a6a, 3);
  d.dot(...(rot([0, -26], a) as [number, number]), 2.4, 0xff5a6a);
  const [fx, fy] = rot([0, 4], a);
  d.eyes(fx, fy, 5, 2.4);
  d.smile(fx, fy + 3, 3.2, 1.8);
  d.sparkle(-32, 30, 4);
  d.sparkle(34, -30, 4);
};

const alien: Fn = (d) => {
  // antennae
  d.line(-9, -22, -17, -38, 0x5bd06a, 2.6);
  d.line(9, -22, 17, -38, 0x5bd06a, 2.6);
  d.c(-17, -39, 4.2, 0xff7ab8);
  d.c(17, -39, 4.2, 0xff7ab8);
  d.dot(-18.2, -40.3, 1.2, W);
  d.dot(15.8, -40.3, 1.2, W);
  // body
  d.poly(smooth([-12, 18, -14, 30, 0, 36, 14, 30, 12, 18], 4), 0x5bd06a);
  d.grp(() => {
    d.e(-16, 28, 6, 4, 0x5bd06a);
    d.e(16, 28, 6, 4, 0x5bd06a);
  });
  // head
  d.poly(smooth([0, -26, 16, -24, 28, -10, 26, 6, 14, 20, 0, 24, -14, 20, -26, 6, -28, -10, -16, -24], 5), 0x6fe07c);
  d.hl(-12, -16, 6, 3, W, 0.5);
  // big eyes
  d.e(-10, -2, 7, 9, 0x2a2a4a);
  d.e(10, -2, 7, 9, 0x2a2a4a);
  d.hl(-12, -6, 2.6, 3, W, 0.95);
  d.hl(8, -6, 2.6, 3, W, 0.95);
  d.dot(-8, 2, 1.2, W);
  d.dot(12, 2, 1.2, W);
  d.smile(0, 9, 4, 2);
  d.blush(0, 10, 19, 3);
  d.sparkle(-34, 20, 4);
  d.sparkle(34, -14, 4);
};

const comet: Fn = (d) => {
  // tail
  d.poly(smooth([14, -14, -30, -38, -14, -18, -40, -22, -18, -4, -42, 4, -16, 8, -30, 28, 6, 14], 3), 0xffb02e);
  d.poly(smooth([10, -10, -22, -26, -10, -12, -28, -12, -12, -2, -28, 8, -8, 8, -16, 18, 6, 10], 3), 0xffe27a);
  // head
  d.c(14, 8, 21, 0x9fb4d0);
  d.hl(6, -2, 7, 3.5, W, 0.55);
  d.dot(26, 18, 3.5, 0x7f94b4);
  d.dot(8, 22, 2.6, 0x7f94b4);
  d.dot(24, 0, 2.2, 0x7f94b4);
  d.eyes(14, 8, 6, 2.4);
  d.smile(14, 12, 3.6, 2);
  d.blush(14, 14, 11, 2.6);
  d.sparkle(30, -26, 5);
  d.sparkle(-8, 34, 4);
};

const rover: Fn = (d) => {
  // antenna
  d.line(10, -10, 16, -30, 0xc9d2e0, 2.4);
  d.arc(18, -30, 6, Math.PI * 0.9, Math.PI * 2.1, 0xff5a6a, 2.4);
  // solar panel on top
  d.poly(rrp(-26, -22, 24, 10, 2), 0x4aa8f0);
  d.det([-14, -22, -14, -12], W, 1.4);
  d.line(-14, -12, -10, -4, 0xc9d2e0, 2.4);
  // body
  d.poly(rrp(-30, -6, 60, 24, 8), 0xe2e8f2);
  d.poly(rrp(2, -16, 24, 16, 6), 0xe2e8f2);
  d.poly(rrp(7, -13, 14, 10, 4), 0x2c3a66);
  d.hl(10, -11, 3, 1.8, W, 0.6);
  d.eyes(14, -8, 3, 1.4);
  d.det([-30, 6, 30, 6], 0xc9d2e0, 2);
  d.poly(rrp(-30, 6, 60, 5, 2), 0xffd23f);
  d.dot(-22, 0, 2.2, 0xff5a6a);
  // wheels
  for (const x of [-22, 0, 22]) {
    d.c(x, 24, 9, 0x4a5578);
    d.c(x, 24, 4, 0xc9d2e0);
    d.dot(x - 1, 23, 1.2, W);
  }
  d.sparkle(-34, -32, 4);
  d.sparkle(34, 30, 4);
  d.dot(-36, 16, 1.6, W);
};

export const TRIP_SPACE_ART: ArtRegistry = {
  'st:rocket': badge(0xdde8ff, rocket),
  'st:astronaut': badge(0xe3e6f8, astronaut),
  'st:planet': badge(0xeadcff, planet),
  'st:moon': badge(0xdfe6fb, moon),
  'st:satellite': badge(0xd8f0ff, satellite),
  'st:alien': badge(0xdcf6e0, alien),
  'st:comet': badge(0xe2e8ff, comet),
  'st:rover': badge(0xf0e6dc, rover),
};
