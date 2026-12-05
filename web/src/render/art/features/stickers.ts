/**
 * Sticker album finds, served as 'st:<id>' (ids from config/stickers.ts). Drawing kit: ./stickerKit.ts.
 * The first three per biome live here; the rest per biome group in ./stickerSets/.
 */

import { INK } from '../../../config/constants';
import { TAU } from '../../../core/math';
import { EYE } from '../Pen';
import type { ArtRegistry } from '../types';
import { MEADOW_FOREST_ART } from './stickerSets/meadowForest';
import { MOUNT_LAKE_ART } from './stickerSets/mountLake';
import { VILLAGE_FARM_ART } from './stickerSets/villageFarm';
import { TOWN_SEA_ART } from './stickerSets/townSea';
import { CANYON_KINGDOM_ART } from './stickerSets/canyonKingdom';
import { CANDY_ART } from './stickerSets/candy';
import { TRIP_GRANDMA_ART } from './stickerSets/tripGrandma';
import { TRIP_SEA_ART } from './stickerSets/tripSea';
import { TRIP_CASTLE_ART } from './stickerSets/tripCastle';
import { TRIP_CANDY_ART } from './stickerSets/tripCandy';
import { TRIP_FARM_ART } from './stickerSets/tripFarm';
import { TRIP_SHOP_ART } from './stickerSets/tripShop';
import { TRIP_PARK_ART } from './stickerSets/tripPark';
import { TRIP_SPACE_ART } from './stickerSets/tripSpace';
import { TRIP_ZOO_ART } from './stickerSets/tripZoo';
import { TRIP_AQUA_ART } from './stickerSets/tripAqua';
import { arcp, badge, ep, petal, rot, rrp, smooth, starPts, W, type Fn, type Pts } from './stickerKit';

// --- the stickers ----------------------------------------------------------------------------------------

const ladybug: Fn = (d) => {
  for (const s of [-1, 1]) for (const y of [-6, 8, 22]) d.line(s * 24, y, s * 36, y + (y < 8 ? -6 : y > 8 ? 6 : 0), INK, 3);
  d.line(-8, -30, -14, -42, INK, 2.4);
  d.line(8, -30, 14, -42, INK, 2.4);
  d.c(-14, -42, 2.5, INK);
  d.c(14, -42, 2.5, INK);
  d.c(0, 6, 32, 0xff4a4a);
  d.hl(-14, -12, 9, 5, W, 0.55);
  d.line(0, -14, 0, 38, INK, 2.6);
  d.dot(-15, 2, 6.5, INK);
  d.dot(15, 2, 6.5, INK);
  d.dot(-18, 22, 5.5, INK);
  d.dot(18, 22, 5.5, INK);
  d.e(0, -22, 17, 13, 0x3b2f4a);
  d.p.dot(-7, -24, 5, W);
  d.p.dot(7, -24, 5, W);
  d.p.dot(-6.5, -23, 2.6, EYE);
  d.p.dot(7.5, -23, 2.6, EYE);
  d.smile(0, -20, 5, 2);
};

const daisy: Fn = (d) => {
  d.grp(() => {
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12;
      d.poly(ep(Math.sin(a) * 28, -Math.cos(a) * 28, 8.5, 15, a), W);
    }
  });
  d.c(0, 0, 17, 0xffd23f);
  d.hl(-5, -6, 6, 4, W, 0.6);
  d.face(0, -2, 6, 2.8);
  d.blush(0, 7, 10, 3);
};

const bee: Fn = (d) => {
  d.line(-26, -14, -34, -28, INK, 2.4);
  d.line(-16, -18, -18, -32, INK, 2.4);
  d.c(-34, -28, 2.8, INK);
  d.c(-18, -32, 2.8, INK);
  d.poly(ep(2, -20, 11, 19, -0.4), 0xdff4ff);
  d.poly(ep(18, -18, 10, 17, 0.4), 0xdff4ff);
  d.poly([30, 8, 44, 12, 30, 20], 0x3b2f4a);
  d.e(8, 10, 28, 21, 0xffd23f);
  d.p.oval(2, 10, 5, 20, INK);
  d.p.oval(16, 10, 5, 19, INK);
  d.hl(10, 0, 11, 4, W, 0.5);
  d.c(-22, 8, 16, 0xffd23f);
  d.eyes(-23, 5, 6, 3.2);
  d.smile(-23, 10, 5, 2);
  d.blush(-23, 12, 10, 2.6);
};

const acorn: Fn = (d) => {
  d.line(0, -26, 4, -42, 0x6b4426, 5);
  d.poly(smooth([-22, -2, 22, -2, 22, 14, 12, 30, 0, 38, -12, 30, -22, 14], 6), 0xe0a85a);
  d.hl(-12, 12, 4, 9, W, 0.45);
  d.face(0, 14, 7, 3);
  d.blush(0, 20, 13, 3.2);
  d.poly(smooth([-31, -2, -26, -20, -10, -30, 10, -30, 26, -20, 31, -2], 6), 0x8a5a33);
  d.hl(-12, -22, 8, 4, W, 0.4);
  for (let i = -2; i <= 2; i++) {
    d.det([i * 10 - 3, -26, i * 10 + 3, -2], 0x5e3a1d, 1.8);
    d.det([i * 10 + 4, -26, i * 10 - 2, -2], 0x5e3a1d, 1.8);
  }
};

const mushroom: Fn = (d) => {
  d.poly(rrp(-14, -4, 28, 42, 12), 0xfff0d2);
  d.face(0, 16, 7, 3);
  d.blush(0, 22, 12, 3.2);
  d.poly([...arcp(0, 0, 40, Math.PI, Math.PI * 2, 24), 40, 4, -40, 4], 0xff4b5c);
  d.hl(-18, -22, 9, 5, W, 0.45);
  d.dot(-18, -10, 6.5, W);
  d.dot(6, -28, 7, W);
  d.dot(24, -8, 6, W);
  d.dot(-2, -8, 4, W);
};

const squirrel: Fn = (d) => {
  d.grp(() => {
    d.poly(smooth([14, 36, 36, 30, 44, 4, 36, -24, 20, -36, 10, -22, 22, -10, 20, 14], 6), 0xe58a3c);
  });
  d.poly(smooth([30, -4, 36, -20, 24, -28, 22, -14], 6), 0xffd9a0);
  d.e(-4, 20, 22, 24, 0xe58a3c);
  d.e(-6, 24, 12, 16, 0xffe9c4);
  d.c(-10, 36, 5, 0xc96f28);
  d.c(2, 36, 5, 0xc96f28);
  d.poly([-24, -24, -22, -44, -10, -30], 0xe58a3c);
  d.poly([10, -24, 8, -44, -4, -30], 0xe58a3c);
  d.c(-8, -14, 19, 0xe58a3c);
  d.e(-8, -6, 12, 9, 0xffe9c4);
  d.eyes(-8, -18, 8, 3.2);
  d.dot(-8, -9, 3, INK);
  d.smile(-8, -6, 4, 2);
  d.blush(-8, -10, 14, 3);
};

const crystal: Fn = (d) => {
  d.poly([-34, 34, -30, -6, -20, -22, -8, -4, -6, 34], 0xb08cff);
  d.poly([34, 34, 30, 0, 22, -14, 10, 2, 8, 34], 0x7fd4ff);
  d.poly([0, -44, 18, -20, 16, 34, -16, 34, -18, -20], 0x8fe7ff);
  d.poly([0, -44, 0, 34, -16, 34, -18, -20], 0xc9f6ff);
  d.det([-18, -20, 18, -20], W, 2.2);
  d.det([0, -44, 0, -20, 16, 34], W, 2, false);
  d.hl(-9, -4, 3, 14, W, 0.6);
  d.sparkle(24, -30, 9);
  d.sparkle(-28, 14, 6);
};

const edelweiss: Fn = (d) => {
  d.line(-4, 36, -4, 8, 0x3f9a4b, 6);
  d.poly(petal(-6, 28, -1.2, 26, 7), 0x6fc46a);
  d.poly(petal(2, 30, 1.2, 26, 7), 0x6fc46a);
  d.grp(() => {
    for (let i = 0; i < 8; i++) d.poly(petal(0, -4, (TAU * i) / 8, 40, 9), 0xf6f6ee);
  });
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8 + 0.4;
    d.dot(Math.sin(a) * 22, -4 - Math.cos(a) * 22, 2.6, 0xdcdcd0);
  }
  d.c(0, -4, 9, 0xffd23f);
  d.dot(-3, -6, 2.4, 0xf0a020);
  d.dot(3, -2, 2.4, 0xf0a020);
  d.dot(1, -8, 2, 0xf0a020);
};

const kid_goat: Fn = (d) => {
  d.path([-12, -20, -16, -34, -8, -42], 0xfff0c8, 7);
  d.path([12, -20, 16, -34, 8, -42], 0xfff0c8, 7);
  d.poly(ep(-30, -6, 14, 7, 0.5), 0xe9dfd6);
  d.poly(ep(30, -6, 14, 7, -0.5), 0xe9dfd6);
  d.poly(ep(-29, -6, 8, 3.5, 0.5), 0xffb3c1);
  d.poly(ep(29, -6, 8, 3.5, -0.5), 0xffb3c1);
  d.poly([-5, 28, 5, 28, 3, 44, 0, 46, -3, 44], 0xf5efe8);
  d.poly(smooth([-22, -14, 0, -20, 22, -14, 24, 8, 14, 30, 0, 34, -14, 30, -24, 8], 6), 0xf5efe8);
  d.e(0, 20, 13, 10, 0xffc2cf);
  d.dot(-4, 20, 2, INK);
  d.dot(4, 20, 2, INK);
  d.eyes(0, 0, 11, 3.6);
  d.blush(0, 10, 17, 3.5);
  d.smile(0, 25, 4, 1.8);
};

const frog: Fn = (d) => {
  d.e(-24, 34, 11, 7, 0x6cc84e);
  d.e(24, 34, 11, 7, 0x6cc84e);
  d.e(0, 10, 36, 30, 0x6cc84e);
  d.e(0, 20, 22, 18, 0xdaf7a6);
  d.c(-19, -18, 13, 0x6cc84e);
  d.c(19, -18, 13, 0x6cc84e);
  d.c(-19, -18, 9, W);
  d.c(19, -18, 9, W);
  d.dot(-18, -17, 5, EYE);
  d.dot(20, -17, 5, EYE);
  d.dot(-19.5, -19, 1.8, W);
  d.dot(18.5, -19, 1.8, W);
  d.dot(-6, 0, 1.8, 0x3a8a2a);
  d.dot(6, 0, 1.8, 0x3a8a2a);
  d.p.stroke(arcp(0, 4, 18, 0.3, Math.PI - 0.3, 12), EYE, 2.6);
  d.blush(0, 12, 24, 4.5);
};

const lily: Fn = (d) => {
  d.e(0, 24, 42, 15, 0x3fae5a);
  d.poly([0, 24, -10, 36, 10, 36], 0xcdeefc);
  d.p.stroke([-30, 24, 30, 24], 0x2f8f48, 2, 0.6);
  d.hl(-18, 20, 12, 3, W, 0.35);
  d.grp(() => {
    for (const a of [-1.15, 1.15]) d.poly(petal(0, 22, a, 38, 11), 0xffa8cf);
    for (const a of [-0.6, 0.6]) d.poly(petal(0, 22, a, 46, 11), 0xffc1de);
  });
  d.poly(petal(0, 22, 0, 52, 12), 0xffd3e8);
  d.det([0, 12, 0, -14], 0xff8fbd, 2);
  d.c(0, 14, 7, 0xffd23f);
  d.dot(-2, 12, 2, 0xf0a020);
  d.dot(3, 15, 2, 0xf0a020);
};

const fish: Fn = (d) => {
  d.poly(smooth([22, 0, 42, -18, 38, 0, 42, 18], 6), 0xff8a3d);
  d.poly([-4, -18, 10, -34, 20, -14], 0xff8a3d);
  d.poly([-2, 16, 6, 30, 18, 14], 0xff8a3d);
  d.e(-2, 0, 32, 23, 0xffa94d);
  d.e(-4, 10, 24, 10, 0xffe0a8);
  d.p.oval(10, 0, 5, 22, W, 0.9);
  d.p.oval(20, 0, 3.5, 18, W, 0.9);
  d.hl(-10, -12, 12, 4, W, 0.5);
  d.c(-18, -4, 6.5, W);
  d.dot(-19, -3, 3.8, EYE);
  d.dot(-20, -5, 1.4, W);
  d.smile(-24, 7, 4, 2);
  d.blush(-12, 6, 0, 3.2);
  d.c(-36, -26, 5, 0xe8f8ff);
  d.c(-30, -38, 3, 0xe8f8ff);
};

const rooster: Fn = (d) => {
  d.grp(() => {
    d.poly(petal(18, 12, 0.5, 44, 9), 0xff5d5d);
    d.poly(petal(18, 12, 1.0, 42, 9), 0xffa43a);
    d.poly(petal(18, 12, 1.5, 36, 8), 0x35b5c9);
  });
  d.e(0, 14, 24, 22, 0xfff6e8);
  d.poly(smooth([-8, 10, 12, 4, 20, 20, 6, 32, -8, 26], 5), 0xffd9a0);
  d.line(-6, 34, -6, 44, 0xffa43a, 4);
  d.line(6, 34, 6, 44, 0xffa43a, 4);
  d.c(-12, -14, 15, 0xfff6e8);
  d.c(-16, -32, 6, 0xff4b4b);
  d.c(-8, -34, 6.5, 0xff4b4b);
  d.c(-1, -30, 6, 0xff4b4b);
  d.poly([-26, -14, -40, -10, -26, -6], 0xffa43a);
  d.c(-24, 0, 5, 0xff4b4b);
  d.eye(-14, -16, 3.4);
  d.blush(-14, -8, 0, 3);
};

const pot: Fn = (d) => {
  d.arc(22, 0, 12, -Math.PI / 2, Math.PI / 2, 0xc96f3a, 8);
  d.poly(smooth([-10, -30, 10, -30, 12, -18, 28, 0, 30, 22, 18, 40, -18, 40, -30, 22, -28, 0, -12, -18], 6), 0xe08a45);
  d.poly(rrp(-14, -40, 28, 11, 5), 0xf6c58a);
  d.hl(-18, 8, 4, 13, W, 0.4);
  d.p.stroke([-27, 20, 27, 20], 0x3d6fd1, 2.4);
  d.p.stroke([-26, 4, 26, 4], 0x3d6fd1, 2.4);
  for (let i = 0; i < 5; i++) {
    const x = -20 + i * 10;
    d.p.stroke([x - 4, 18, x, 8, x + 4, 18], W, 2.2);
    d.dot(x, 29, 2.6, 0x3d6fd1);
  }
  d.p.dot(-8, 12, 2.4, 0xd33a3a);
  d.p.dot(8, 12, 2.4, 0xd33a3a);
};

const wreath: Fn = (d) => {
  d.grp(() => {
    d.poly(smooth([-2, 28, -10, 46, -4, 42, 2, 48, 6, 30], 5), 0xff5d8f);
    d.poly(smooth([2, 28, 14, 44, 8, 44, 6, 50, 0, 30], 5), 0x4aa8f0);
  });
  d.path([...arcp(0, -4, 31, 0, TAU, 40), 31, -4], 0x45b04f, 11);
  const cols = [0xff5d8f, 0xffd23f, 0x4aa8f0, 0xff8f3d, 0xb08cff, 0xff5d8f, 0xffd23f, 0x4aa8f0];
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8 + 0.2;
    const x = Math.cos(a) * 31, y = -4 + Math.sin(a) * 31;
    d.c(x, y, 9, cols[i]);
    d.dot(x, y, 3.4, i % 2 ? 0xff8f3d : 0xffe97a);
    const b = a + TAU / 16;
    d.e(Math.cos(b) * 31, -4 + Math.sin(b) * 31, 5, 3, 0x2f9a45);
  }
  d.c(0, 30, 6, 0xff5d8f);
};

const carrot: Fn = (d) => {
  const r = (x: number, y: number): [number, number] => {
    const c = Math.cos(0.45), s = Math.sin(0.45);
    return [x * c - y * s, x * s + y * c];
  };
  const leaf = (ang: number, l: number): void => {
    const [x, y] = r(0, -26);
    d.poly(petal(x, y, ang + 0.45, l, 6), 0x4cc055);
  };
  leaf(-0.6, 24);
  leaf(0.6, 24);
  leaf(0, 28);
  d.poly(rot(smooth([-17, -26, 17, -26, 19, -12, 9, 20, 0, 46, -9, 20, -19, -12], 6), 0.45), 0xff8a2a);
  for (const [a, b, c, e] of [[-14, -8, -6, -4], [8, 6, 16, 2], [-8, 16, -2, 12]]) {
    d.det(rot([a, b, c, e], 0.45), 0xd8630f, 2.4);
  }
  const [fx, fy] = r(0, -10);
  d.face(fx, fy, 6, 3);
  d.blush(fx, fy + 6, 11, 3);
  const [hx, hy] = r(-10, -20);
  d.hl(hx, hy, 3, 7, W, 0.45);
};

const egg: Fn = (d) => {
  d.poly(smooth([0, -42, 16, -30, 26, -6, 24, 18, 12, 36, 0, 40, -12, 36, -24, 18, -26, -6, -16, -30], 6), 0xfff3d6);
  d.p.stroke([-25, 4, -17, -2, -9, 4, -1, -2, 7, 4, 15, -2, 24, 4], 0xff8f3d, 3.4);
  d.p.dot(-18, -16, 2.8, 0x4aa8f0);
  d.p.dot(-4, -26, 2.8, 0x4aa8f0);
  d.p.dot(12, -18, 2.8, 0x4aa8f0);
  d.hl(-12, -14, 4, 10, W, 0.7);
  d.eyes(0, 18, 8, 3);
  d.smile(0, 22, 5, 2);
  d.blush(0, 25, 14, 3.4);
};

const sunflower: Fn = (d) => {
  d.grp(() => {
    for (let i = 0; i < 14; i++) d.poly(petal(0, 0, (TAU * (i + 0.5)) / 14, 44, 8), 0xffb81f);
  });
  d.grp(() => {
    for (let i = 0; i < 14; i++) d.poly(petal(0, 0, (TAU * i) / 14, 41, 8), 0xffd93d);
  });
  d.c(0, 0, 19, 0x8a5a2b);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 3 + i * 1.2;
    d.dot(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9 + 11, 1.4, 0x5e3a1d);
  }
  d.eyes(0, -5, 7, 3);
  d.smile(0, -1, 6, 2.2);
  d.blush(0, 4, 12, 3);
};

const balloon: Fn = (d) => {
  d.path([0, 26, -5, 34, 5, 40, -4, 46], 0x6b6b80, 2);
  d.poly([0, 24, -7, 33, 7, 33], 0xd8283b);
  d.poly(smooth([0, -40, 22, -30, 29, -8, 20, 14, 0, 26, -20, 14, -29, -8, -22, -30], 6), 0xff4258);
  d.hl(-13, -20, 5, 11, W, 0.55);
  d.hl(-18, -4, 2.5, 3, W, 0.4);
};

const icecream: Fn = (d) => {
  d.poly([-20, 0, 20, 0, 0, 46], 0xe8b05f);
  d.det([-14, 8, 10, 28], 0xb67b2f, 2.2);
  d.det([-6, 4, 12, 20], 0xb67b2f, 2.2);
  d.det([14, 8, -10, 28], 0xb67b2f, 2.2);
  d.det([6, 4, -12, 20], 0xb67b2f, 2.2);
  d.poly(smooth([-26, -2, -22, 4, -10, 8, 0, 4, 10, 8, 22, 4, 26, -2, 24, -14, -24, -14], 5), 0xfff0c8);
  d.c(0, -26, 20, 0x8ee8c8);
  d.hl(-8, -34, 6, 4, W, 0.5);
  d.eyes(0, -26, 7, 3);
  d.smile(0, -22, 4, 2);
  d.c(0, -48, 6, 0xe8283b);
  d.line(1, -52, 7, -60, 0x4b8a2f, 2);
  d.p.oval(-16, -3, 2, 4, 0xff6fa8);
  d.p.oval(12, -6, 2, 4, 0xffd23f);
  d.p.oval(-6, -6, 2, 4, 0x6cd36c);
};

const traffic_light: Fn = (d) => {
  d.poly(rrp(-6, 24, 12, 22, 3), 0x6b7285);
  d.poly(rrp(-19, -42, 38, 70, 12), 0x4b5163);
  d.hl(-12, -20, 3, 16, W, 0.18);
  d.c(0, -26, 10, 0xff4b4b);
  d.c(0, -4, 10, 0xffd23f);
  d.c(0, 18, 10, 0x4fd26b);
  d.p.dot(0, -26, 12, 0xff4b4b, 0.18);
  d.p.dot(0, 18, 12, 0x4fd26b, 0.18);
  for (const y of [-26, -4, 18]) d.hl(-3, y - 4, 3, 2.4, W, 0.8);
};

const shell: Fn = (d) => {
  const R = 42, cy = 26;
  const pts: Pts = [-12, cy + 12, 12, cy + 12];
  const n = 36;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI * 0.12 - ((Math.PI * 0.76) * i) / n;
    const rr = R * (1 + 0.06 * Math.abs(Math.sin((i / n) * 7 * Math.PI)));
    pts.push(Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  d.poly(rrp(-11, cy + 4, 22, 14, 5), 0xffc79a);
  d.poly(pts, 0xffa6b8);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.12 - ((Math.PI * 0.76) * (i + 0.5)) / 7;
    d.det([0, cy + 8, Math.cos(a) * 38, cy + Math.sin(a) * 38], 0xe8708d, 3);
  }
  d.hl(-12, -2, 8, 4, W, 0.5);
  d.dot(0, cy + 8, 5, 0xffc79a);
};

const starfish: Fn = (d) => {
  const pts: Pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? 46 : 20;
    pts.push(Math.cos(a) * rad, Math.sin(a) * rad + 2);
  }
  d.poly(smooth(pts, 6), 0xff8f4a);
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5 - Math.PI / 2;
    for (const k of [18, 28, 36]) d.dot(Math.cos(a) * k, Math.sin(a) * k + 2, k > 30 ? 1.8 : 2.4, 0xffd07a);
  }
  d.hl(-8, -14, 3, 8, W, 0.4);
  d.eyes(0, -2, 7, 3.2);
  d.smile(0, 3, 5, 2.2);
  d.blush(0, 8, 13, 3);
};

const anchor: Fn = (d) => {
  const col = 0x4f78b0;
  d.grp(() => {
      d.line(0, -22, 0, 32, col, 9);
    d.line(-15, -12, 15, -12, col, 8);
    d.arc(0, 8, 32, 0.25, Math.PI - 0.25, col, 9);
    d.poly([-38, 10, -24, 14, -34, 26], col);
    d.poly([38, 10, 24, 14, 34, 26], col);
  });
  d.p.stroke(arcp(0, -32, 8, 0, TAU, 20), INK, 11, 1, true);
  d.p.stroke(arcp(0, -32, 8, 0, TAU, 20), col, 6.4, 1, true);
  d.hl(-2, -4, 1.6, 14, W, 0.4);
  d.hl(-3, -34, 1.6, 4, W, 0.4);
};

const cactus: Fn = (d) => {
  const g = 0x4cb85a;
  d.grp(() => {
    d.path([-18, 4, -30, 4, -30, -14], g, 12);
    d.path([18, -6, 30, -6, 30, -24], g, 12);
    d.line(0, 24, 0, -28, g, 28);
  });
  d.e(0, -28, 14, 14, g);
  d.p.oval(-6, -30, 5, 3, W, 0.35);
  for (const [x, y] of [[-8, -20], [8, -14], [-8, 4], [8, 10], [-30, -10], [30, -18], [-4, -36], [4, -30]]) d.p.stroke([x - 2, y, x + 2, y], 0xe8fbd0, 2);
  d.poly([-4, -43, 0, -49, 4, -43], 0xff7bb0);
  d.c(0, -46, 5, 0xff7bb0);
  d.dot(0, -46, 1.8, 0xffd23f);
  d.poly([-16, 24, 16, 24, 13, 44, -13, 44], 0xd9794a);
  d.poly(rrp(-19, 20, 38, 9, 3), 0xe88f5c);
  d.face(0, -6, 6, 2.8);
  d.blush(0, 2, 11, 3);
};

const horseshoe: Fn = (d) => {
  const a0 = -Math.PI / 2 + 0.6, a1 = (3 * Math.PI) / 2 - 0.6;
  d.arc(0, 6, 28, a0, a1, 0xb9c6dc, 17);
  d.p.stroke(arcp(0, 6, 28, a0 + 0.1, a1 - 0.1, 30), 0xe8f0fb, 4, 0.7);
  d.p.stroke(arcp(0, 6, 28, a0 + 0.1, a1 - 0.1, 30), 0x8e9db8, 2, 0.6);
  for (const a of [a0 + 0.3, a0 + 1.0, (a0 + a1) / 2 - 0.5, (a0 + a1) / 2 + 0.5, a1 - 1.0, a1 - 0.3]) {
    d.p.dot(Math.cos(a) * 28, 6 + Math.sin(a) * 28, 3, 0x4b5163);
  }
  d.sparkle(26, -30, 9, 0xfff3a0);
  d.sparkle(-30, -26, 6, 0xfff3a0);
};

const lizard: Fn = (d) => {
  const g = 0x6fcf4f;
  const sp: [number, number, number][] = [];
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    sp.push([-6 + Math.sin(t * 5.2) * 14 + t * 6, -34 + t * 76, 11.5 * (1 - t) ** 0.8 + 2.2]);
  }
  d.grp(() => {
    for (const [x, y, ex, ey] of [[-8, -20, -34, -28], [8, -20, 30, -30], [-4, 4, -32, 12], [10, 4, 32, 10]] as const) {
      d.path([x, y, (x + ex) / 2, (y + ey) / 2, ex, ey], g, 8);
    }
    d.c(sp[0][0], sp[0][1] - 4, 14, g);
    for (const [x, y, r] of sp) d.c(x, y, r, g);
  });
  for (const [ex, ey] of [[-34, -28], [30, -30], [-32, 12], [32, 10]]) d.dot(ex, ey, 3.4, 0xb9ec7a);
  d.p.oval(-2, -12, 7, 14, 0xb9ec7a, 0.7);
  for (const [x, y] of [[-8, -4], [4, 0], [-4, 14], [2, 26]]) d.dot(x, y, 2.4, 0x3f9a3a);
  const hx = sp[0][0], hy = sp[0][1] - 4;
  d.eyes(hx, hy - 2, 7, 3.2);
  d.smile(hx, hy + 4, 4, 1.8);
};

const crown: Fn = (d) => {
  d.poly(smooth([-36, 20, -38, -14, -20, 4, 0, -26, 20, 4, 38, -14, 36, 20], 3), 0xffc928);
  d.hl(-22, -6, 4, 9, W, 0.5);
  d.poly(rrp(-37, 12, 74, 18, 6), 0xffa91f);
  d.c(-38, -18, 6, 0xff4b6e);
  d.c(0, -30, 6.5, 0xff4b6e);
  d.c(38, -18, 6, 0xff4b6e);
  d.c(0, 0, 8, 0x4aa8f0);
  d.c(-22, 21, 4.4, 0xff4b6e);
  d.c(22, 21, 4.4, 0x4fd26b);
  d.c(0, 21, 4.4, 0xb08cff);
  d.hl(-2, -3, 2.4, 2.4, W, 0.9);
  d.sparkle(-30, -34, 7, 0xfff3a0);
};

const wand: Fn = (d) => {
  d.line(-30, 36, 8, -6, 0xb08cff, 9);
  d.line(-22, 27, -18, 23, W, 4);
  d.line(-12, 16, -8, 12, W, 4);
  d.p.stroke([-30, 36, 6, -4], 0xd8c4ff, 2, 0.7);
  d.star(18, -20, 25, 0xffc928);
  d.hl(14, -26, 5, 3, W, 0.7);
  d.sparkle(-26, -24, 8);
  d.sparkle(30, 20, 7);
  d.dot(-34, 6, 2.4, 0xff8fbd);
  d.dot(34, -42, 2.4, 0xff8fbd);
};

const unicorn: Fn = (d) => {
  d.grp(() => {
    d.c(-26, -12, 12, 0xff7fb8);
    d.c(-32, 6, 9, 0xff7fb8);
    d.c(-24, -28, 9, 0xb08cff);
    d.c(26, -12, 12, 0xb08cff);
    d.c(32, 6, 9, 0xb08cff);
    d.c(24, -28, 9, 0x6fc9ff);
  });
  d.poly([-24, -16, -18, -40, -6, -24], 0xfff4fa);
  d.poly([24, -16, 18, -40, 6, -24], 0xfff4fa);
  d.poly(smooth([-24, -14, 0, -20, 24, -14, 26, 8, 16, 30, 0, 36, -16, 30, -26, 8], 6), 0xfff4fa);
  d.poly([-6, -16, 6, -16, 0, -50], 0xffc928);
  d.det([-4, -26, 4, -30], W, 2.2);
  d.det([-3, -36, 3, -40], W, 2.2);
  d.poly(smooth([-14, -22, 14, -22, 8, -12, -8, -12], 4), 0xff9fcb);
  d.e(0, 24, 15, 11, 0xffc2d9);
  d.dot(-5, 24, 2, INK);
  d.dot(5, 24, 2, INK);
  d.eyes(0, 4, 11, 4);
  d.p.stroke([-17, -1, -14, -4], EYE, 2);
  d.p.stroke([17, -1, 14, -4], EYE, 2);
  d.blush(0, 14, 19, 3.6);
  d.smile(0, 27, 4, 1.8);
};

const lollipop: Fn = (d) => {
  d.poly(rrp(-3.5, 16, 7, 30, 3), 0xfff4fa);
  d.c(0, -12, 32, 0xff6fa8);
  const sp: Pts = [];
  for (let i = 0; i < 70; i++) {
    const a = i * 0.28, r = 1.2 + i * 0.4;
    sp.push(Math.cos(a) * r, -12 + Math.sin(a) * r);
  }
  d.p.stroke(sp, W, 6);
  d.hl(-18, -28, 6, 3, W, 0.55);
  d.poly(smooth([0, 22, -16, 14, -22, 24, -6, 28, 6, 28, 22, 24, 16, 14], 4), 0x4aa8f0);
  d.c(0, 22, 4.5, 0x2f86d6);
};

const cupcake: Fn = (d) => {
  d.poly([-26, -2, 26, -2, 20, 40, -20, 40], 0xff8fb8);
  for (const x of [-16, -8, 0, 8, 16]) d.p.stroke([x * 1.05, 0, x * 0.8, 38], 0xe8648f, 2.6);
  d.poly(smooth([-32, -4, -30, -16, -18, -24, -10, -34, 0, -40, 10, -34, 18, -24, 30, -16, 32, -4, 20, 2, 0, -4, -20, 2], 4), 0xfff0d8);
  d.p.stroke([-26, -12, -10, -20, 6, -16, 24, -10], 0xe8d3ae, 2.2);
  d.p.stroke([-14, -26, 0, -30, 12, -26], 0xe8d3ae, 2.2);
  d.c(0, -44, 7, 0xe8283b);
  d.line(1, -50, 7, -58, 0x4b8a2f, 2);
  d.hl(-3, -47, 2, 2, W, 0.8);
  d.p.oval(-18, -8, 2, 4, 0x4aa8f0);
  d.p.oval(16, -10, 2, 4, 0xffd23f);
  d.p.oval(6, -20, 2, 4, 0xff6fa8);
  d.p.oval(-8, -22, 2, 4, 0x6cd36c);
  d.eyes(0, 14, 8, 3);
  d.smile(0, 18, 5, 2);
};

const gingerbread: Fn = (d) => {
  const col = 0xc9803e;
  d.grp(() => {
    d.c(0, -26, 16, col);
    d.line(-8, -6, -32, -2, col, 12);
    d.line(8, -6, 32, -2, col, 12);
    d.line(-8, 14, -18, 38, col, 13);
    d.line(8, 14, 18, 38, col, 13);
    d.e(0, 6, 17, 22, col);
  });
  d.hl(-6, -34, 6, 3, W, 0.35);
  d.p.stroke([-26, 4, -38, 2], W, 3);
  d.p.stroke([26, 4, 38, 2], W, 3);
  d.p.stroke([-14, 34, -24, 34], W, 3);
  d.p.stroke([14, 34, 24, 34], W, 3);
  d.p.stroke(arcp(0, -8, 13, 0.4, Math.PI - 0.4, 10), 0xff4b6e, 4);
  d.dot(0, 4, 3.2, 0xff4b6e);
  d.dot(0, 14, 3.2, 0x4aa8f0);
  d.dot(0, 24, 3.2, 0x4fd26b);
  d.eyes(0, -28, 7, 2.6);
  d.smile(0, -24, 5, 2);
  d.blush(0, -22, 12, 3);
};

const snowflake: Fn = (d) => {
  const col = 0xffffff;
  d.grp(() => {
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6;
      const ux = Math.sin(a), uy = -Math.cos(a);
      d.line(0, 0, ux * 42, uy * 42, col, 6);
      for (const [t, l] of [[18, 12], [30, 9]] as const) {
        const bx = ux * t, by = uy * t;
        for (const s of [-1, 1]) {
          const b = a + s * 0.85;
          d.line(bx, by, bx + Math.sin(b) * l, by - Math.cos(b) * l, col, 5);
        }
      }
    }
    d.c(0, 0, 9, col);
  });
  d.p.stroke(arcp(0, 0, 4, 0, TAU, 6), 0x8fd3ff, 2.4, 1, true);
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6;
    d.p.stroke([0, 0, Math.sin(a) * 40, -Math.cos(a) * 40], 0xa8dcff, 1.6);
  }
  d.eyes(0, -1, 3.4, 1.8);
};

const maple_leaf: Fn = (d) => {
  d.poly(
    [0, -44, 8, -26, 20, -32, 17, -12, 36, -18, 28, -2, 40, 8, 20, 14, 22, 26, 4, 22, 3, 44, -3, 44, -4, 22, -22, 26, -20, 14, -40, 8, -28, -2, -36, -18, -17, -12, -20, -32, -8, -26],
    0xf0532b,
  );
  d.poly([0, -40, 8, -24, 18, -28, 15, -10, 4, -8, -4, -8, -15, -10, -18, -28, -8, -24], 0xff9a2e);
  d.p.stroke([0, 22, 0, -30], 0xb23a1a, 2.6);
  d.p.stroke([0, 6, 26, -4], 0xb23a1a, 2.2);
  d.p.stroke([0, 6, -26, -4], 0xb23a1a, 2.2);
  d.p.stroke([0, -8, 14, -22], 0xb23a1a, 2);
  d.p.stroke([0, -8, -14, -22], 0xb23a1a, 2);
  d.hl(-18, -2, 8, 3, W, 0.35);
};

const snowdrop: Fn = (d) => {
  d.poly(petal(-4, 42, -0.55, 54, 7), 0x4fb35a);
  d.poly(petal(4, 42, 0.6, 48, 7), 0x6fc46a);
  d.path([0, 42, -2, 12, -10, -16, -14, -22], 0x3f9a4b, 4);
  d.path([2, 42, 6, 14, 18, -4, 24, -8], 0x3f9a4b, 4);
  const bell = (x: number, y: number, s: number): void => {
    d.poly(ep(x - 6 * s, y + 12 * s, 7 * s, 14 * s, 0.5), W);
    d.poly(ep(x + 6 * s, y + 12 * s, 7 * s, 14 * s, -0.5), W);
    d.poly(ep(x, y + 14 * s, 8.5 * s, 16 * s, 0), W);
    d.p.stroke([x - 5 * s, y + 26 * s, x, y + 22 * s, x + 5 * s, y + 26 * s], 0x6fc46a, 2.2);
    d.c(x, y, 4 * s, 0x6fc46a);
  };
  bell(-14, -20, 1.05);
  bell(24, -6, 0.85);
};

const watermelon: Fn = (d) => {
  const cy = -14;
  const half = (r: number): Pts => [...arcp(0, cy, r, 0, Math.PI, 30)];
  d.poly(half(42), 0x3ea34a);
  d.p.stroke(arcp(0, cy, 42, 0.2, Math.PI - 0.2, 20), 0x2a7a3a, 3, 0.6);
  d.fill(half(37), 0xeaf6c8);
  d.fill(half(33), 0xff4d63);
  d.hl(-14, cy + 6, 10, 4, W, 0.35);
  for (const [x, y] of [[-20, 6], [18, 6], [-6, 16], [8, 8], [-26, -4]]) {
    d.p.oval(x, y, 2.4, 4, INK);
  }
  d.eyes(0, 4, 8, 3);
  d.smile(0, 10, 5, 2);
  d.blush(0, 12, 14, 3);
};

const gold_star: Fn = (d) => {
  d.p.glow(0, 0, 50, 0xffe97a, 0.35);
  d.poly(smooth(starPts(0, 2, 46, 0.55), 5), 0xffb21f);
  d.fill(smooth(starPts(0, -1, 36, 0.55), 5), 0xffd93d);
  d.fill(smooth(starPts(-5, -7, 18, 0.55), 5), 0xfff3a0);
  d.hl(-14, -20, 5, 3, W, 0.7);
  d.eyes(0, 4, 8, 3.4);
  d.smile(0, 9, 6, 2.4);
  d.blush(0, 12, 15, 3.6);
  d.sparkle(30, -34, 13);
  d.sparkle(-34, 22, 8);
};

export const STICKERS_ART: ArtRegistry = {
  'st:ladybug': badge(0xd8f5b8, ladybug),
  'st:daisy': badge(0xcdf0b0, daisy),
  'st:bee': badge(0xd6efff, bee),
  'st:acorn': badge(0xd8f0c0, acorn),
  'st:mushroom': badge(0xcfeec0, mushroom),
  'st:squirrel': badge(0xd8f0c0, squirrel),
  'st:crystal': badge(0xe2dcff, crystal),
  'st:edelweiss': badge(0xd6ecff, edelweiss),
  'st:kid_goat': badge(0xdcecd0, kid_goat),
  'st:frog': badge(0xc8ecff, frog),
  'st:lily': badge(0xbfe8ff, lily),
  'st:fish': badge(0xbfe8ff, fish),
  'st:rooster': badge(0xffe9b8, rooster),
  'st:pot': badge(0xfff0c8, pot),
  'st:wreath': badge(0xfff0c8, wreath),
  'st:carrot': badge(0xffe9b8, carrot),
  'st:egg': badge(0xffe9b8, egg),
  'st:sunflower': badge(0xd6f0ff, sunflower),
  'st:balloon': badge(0xd6efff, balloon),
  'st:icecream': badge(0xffe0ee, icecream),
  'st:traffic_light': badge(0xe3e8f2, traffic_light),
  'st:shell': badge(0xc8f0f2, shell),
  'st:starfish': badge(0xc8f0f2, starfish),
  'st:anchor': badge(0xd2f0ff, anchor),
  'st:cactus': badge(0xffe6b8, cactus),
  'st:horseshoe': badge(0xffe6b8, horseshoe),
  'st:lizard': badge(0xffe6b8, lizard),
  'st:crown': badge(0xe8dcff, crown),
  'st:wand': badge(0xe8dcff, wand),
  'st:unicorn': badge(0xe8dcff, unicorn),
  'st:lollipop': badge(0xffe0f0, lollipop),
  'st:cupcake': badge(0xffe0f0, cupcake),
  'st:gingerbread': badge(0xffe0f0, gingerbread),
  'st:snowflake': badge(0xb9ddff, snowflake),
  'st:maple_leaf': badge(0xffe3b8, maple_leaf),
  'st:snowdrop': badge(0xd2f0c8, snowdrop),
  'st:watermelon': badge(0xd2f0ff, watermelon),
  'st:gold_star': badge(0xfff2b8, gold_star),
  ...MEADOW_FOREST_ART,
  ...MOUNT_LAKE_ART,
  ...VILLAGE_FARM_ART,
  ...TOWN_SEA_ART,
  ...CANYON_KINGDOM_ART,
  ...CANDY_ART,
  ...TRIP_GRANDMA_ART,
  ...TRIP_SEA_ART,
  ...TRIP_CASTLE_ART,
  ...TRIP_CANDY_ART,
  ...TRIP_FARM_ART,
  ...TRIP_SHOP_ART,
  ...TRIP_PARK_ART,
  ...TRIP_SPACE_ART,
  ...TRIP_ZOO_ART,
  ...TRIP_AQUA_ART,
};
