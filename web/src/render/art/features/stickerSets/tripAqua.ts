/** Album stickers: «Подорож» gifts for the 'aqua' destination (ids from config/stickers.ts, trip: 'aqua'). Kit: ../stickerKit.ts. */

import type { ArtRegistry } from '../../types';
import { INK } from '../../../../config/constants';
import { arcp, badge, ep, petal, rrp, smooth, W, type Fn } from '../stickerKit';

const waterSlide: Fn = (d) => {
  // pool
  d.e(8, 36, 34, 8, 0x3fb0ff);
  d.hl(-2, 34, 10, 2, W, 0.6);
  // support tower
  d.poly(rrp(-40, -20, 9, 56, 3), 0xff8a3d);
  // twisty slide: 2 bends, chunky tube with water inside
  const s = [-28, -24, 22, -8, -22, 12, 22, 28];
  d.path(s, 0xff4b9c, 24);
  d.path(s, 0x7fd4ff, 15);
  d.det([-26, -29, 20, -13], W, 2);
  // splash
  d.c(34, 36, 4, 0xcdeefc);
  d.c(37, 22, 3, 0x7fd4ff);
  d.sparkle(30, -30, 7);
  d.sparkle(-6, 36, 4);
};

const rubberDuck: Fn = (d) => {
  // water
  d.e(0, 36, 36, 6, 0x7fd4ff);
  d.hl(-12, 35, 9, 1.8, W, 0.6);
  // tail + body
  d.grp(() => {
    d.poly(smooth([22, 6, 40, -6, 36, 8, 28, 28, 6, 34, -20, 30, -32, 14, -30, 0, -10, -2], 5), 0xffd23f);
    d.c(-8, -20, 17, 0xffd23f);
  });
  // wing
  d.poly(petal(8, 12, -1.3, 22, 9), 0xffbf1f);
  // beak
  d.poly(smooth([-20, -18, -38, -16, -38, -9, -20, -8], 3), 0xff8a3d);
  d.det([-35, -12, -24, -12], 0xc2571a, 1.4);
  d.hl(-12, -32, 7, 3, W, 0.6);
  d.hl(-16, 18, 8, 3, W, 0.45);
  d.eye(-10, -23, 3.6);
  d.blush(-12, -13, 9, 3);
};

const waterGun: Fn = (d) => {
  // water jet
  d.path([-30, -14, -38, -14], 0x3fb0ff, 5);
  d.dot(-40, -14, 2.5, 0x7fd4ff);
  d.dot(-42, -22, 2.2, 0x7fd4ff);
  d.dot(-42, -6, 2.2, 0x7fd4ff);
  // handle
  d.poly(smooth([2, 6, 20, 6, 22, 24, 22, 38, 8, 38, 8, 20], 3), 0xff4b9c);
  // trigger
  d.poly(smooth([-4, 8, 4, 8, 4, 22, -2, 22], 2), 0xffd23f);
  // body
  d.poly(rrp(-30, -30, 62, 24, 10), 0x3fb0ff);
  d.hl(-12, -25, 16, 2.6, W, 0.6);
  // tank
  d.poly(rrp(-12, -42, 28, 14, 7), 0x9be37a);
  d.hl(-4, -38, 8, 2, W, 0.6);
  // nozzle
  d.poly(rrp(-34, -26, 10, 14, 3), 0xffd23f);
  d.fill([4, -6, 30, -6, 30, 0, 4, 0], 0xffd23f);
  d.eyes(14, -17, 6, 3);
  d.smile(14, -13, 4, 2);
  d.blush(14, -10, 12, 2.4);
  d.sparkle(34, -38, 6);
};

const goggles: Fn = (d) => {
  // strap
  d.path([-30, 0, -40, 4], 0xff6f3c, 6);
  d.path([30, 0, 40, 4], 0xff6f3c, 6);
  // bridge
  d.line(-6, 0, 6, 0, 0x3b2f4a, 5);
  // lenses
  for (const s of [-1, 1]) {
    d.e(s * 19, 0, 17, 15, 0xff6f3c);
    d.e(s * 19, 0, 12, 10, 0x9fe6ff);
    d.hl(s * 19 - 4, -4, 5, 2.6, W, 0.9);
    d.dot(s * 19 + 5, 4, 1.6, W, 0.7);
  }
  d.eyes(0, 0, 19, 3);
  d.smile(0, 11, 4, 2);
  // bubbles
  d.c(-26, -30, 4, 0xcdeefc);
  d.c(-14, -36, 2.6, 0xcdeefc);
  d.c(24, -32, 3.4, 0xcdeefc);
  d.sparkle(34, 28, 6);
};

const beachBall: Fn = (d) => {
  d.hl(0, 40, 26, 3, 0x000000, 0.12);
  d.grp(() => {
    d.c(0, 0, 33, W);
  });
  const t = Math.PI / 3;
  const cols = [0xff4b5c, 0xffd23f, 0x3fb0ff, 0xff4b5c, 0xffd23f, 0x6fc46a];
  for (let i = 0; i < 6; i++) {
    const a0 = -Math.PI / 2 - t / 2 + i * t;
    d.fill([0, 0, ...arcp(0, 0, 33, a0, a0 + t, 10)], cols[i]);
  }
  d.c(0, -28, 3, W);
  d.hl(-12, -14, 8, 4, W, 0.55);
  d.eyes(4, 6, 8, 3.2);
  d.smile(4, 10, 5, 2.4);
  d.blush(4, 14, 14, 3);
  d.sparkle(34, -30, 6);
};

const airMattress: Fn = (d) => {
  // water
  d.e(0, 32, 40, 10, 0x3fb0ff);
  d.hl(-18, 33, 10, 2, W, 0.6);
  d.hl(20, 36, 8, 1.8, W, 0.5);
  // mattress
  d.grp(() => {
    d.poly(rrp(-34, -24, 68, 46, 14), 0xff6fa8);
  });
  for (const x of [-22, 0, 22]) d.fill(rrp(x - 5, x === 0 ? -20 : -14, 10, x === 0 ? 38 : 28, 0), 0xffe0ec);
  // pillow end
  d.poly(rrp(-30, -20, 14, 38, 6), 0xffd23f);
  d.hl(-26, -10, 2, 8, W, 0.6);
  d.hl(-10, -17, 12, 2.4, W, 0.55);
  d.eyes(8, -4, 7, 3.2);
  d.smile(8, 0, 5, 2.4);
  d.blush(8, 5, 15, 3);
  d.sparkle(34, -34, 6);
};

const floatCroc: Fn = (d) => {
  const g = 0x6fc46a;
  // water
  d.e(0, 36, 40, 6, 0x7fd4ff);
  d.hl(-14, 35, 9, 1.6, W, 0.6);
  // curled tail
  d.path([30, 16, 40, 14, 44, 4, 38, -2], g, 9);
  d.hl(41, 8, 1.6, 3, W, 0.45);
  // stubby legs
  d.e(-10, 30, 7, 5, g);
  d.e(18, 30, 7, 5, g);
  // body + snout + head
  d.grp(() => {
    d.e(6, 14, 33, 15, g);
    d.poly(rrp(-46, 3, 38, 15, 7), g);
    d.c(-18, 9, 12, g);
  });
  // belly / seam lines (inflatable)
  d.fill(ep(6, 24, 26, 4), 0xe6f7a8);
  d.det([-6, 2, -6, 28], 0xcdf0b0, 1.8);
  d.det([14, 0, 14, 28], 0xcdf0b0, 1.8);
  d.det([30, 6, 30, 22], 0xcdf0b0, 1.6);
  // back ridges
  d.poly([-2, 1, 3, -8, 8, 1], 0x4fa44f);
  d.poly([10, 0, 15, -9, 20, 0], 0x4fa44f);
  d.poly([22, 2, 27, -6, 31, 3], 0x4fa44f);
  d.hl(2, 6, 18, 2.4, W, 0.55);
  // zigzag teeth along the snout bottom
  const t: number[] = [-44, 16];
  for (let i = 0; i < 6; i++) t.push(-41 + i * 5.2, 23, -38.4 + i * 5.2, 16);
  d.fill(t, W);
  d.det([-44, 16.5, -12, 16.5], INK, 1.6);
  // eye bumps
  d.c(-22, -3, 6.5, g);
  d.c(-8, -3, 6.5, g);
  d.dot(-22, -3, 4, W);
  d.dot(-8, -3, 4, W);
  d.dot(-21, -2.5, 2.4, 0x2a1f3a);
  d.dot(-7, -2.5, 2.4, 0x2a1f3a);
  d.dot(-21.8, -3.6, 1, W);
  d.dot(-7.8, -3.6, 1, W);
  d.dot(-44, 8, 1.5, 0x2f6b34);
  d.blush(-18, 11, 4, 2.2);
  d.sparkle(34, -30, 6);
};

const towel: Fn = (d) => {
  d.hl(0, 38, 34, 3, 0x000000, 0.12);
  d.grp(() => {
    d.poly(rrp(-40, -22, 80, 48, 20), 0x3fb0ff);
  });
  for (const x of [-26, -8, 10]) d.fill(rrp(x, -22, 9, 48, 0), W);
  // spiral end
  d.c(30, 2, 21, 0x7fd4ff);
  d.det(arcp(30, 2, 13, 0.4, 5.6, 14), 0x3fb0ff, 3.4);
  d.det(arcp(30, 2, 6, 0.4, 5.6, 10), 0x3fb0ff, 3.4);
  d.hl(-22, -15, 14, 2.6, W, 0.6);
  d.eyes(-14, 2, 7, 3.4);
  d.smile(-14, 7, 5, 2.4);
  d.blush(-14, 12, 14, 3);
  d.sparkle(-32, -34, 6);
  d.sparkle(12, -34, 5);
};

export const TRIP_AQUA_ART: ArtRegistry = {
  'st:water_slide': badge(0xd6f0ff, waterSlide),
  'st:rubber_duck': badge(0xfff0b8, rubberDuck),
  'st:water_gun': badge(0xdcf3d0, waterGun),
  'st:goggles': badge(0xffe2c4, goggles),
  'st:beach_ball': badge(0xffdcd0, beachBall),
  'st:air_mattress': badge(0xc8f0f4, airMattress),
  'st:float_croc': badge(0xd9f1ff, floatCroc),
  'st:towel': badge(0xe8dcff, towel),
};
