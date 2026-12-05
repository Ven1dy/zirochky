/** Album stickers: Meadow, Forest (ids from config/stickers.ts). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import { TAU } from '../../../../core/math';
import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, petal, rot, smooth, W, type Fn } from '../stickerKit';

const butterfly: Fn = (d) => {
  d.line(-3, -18, -12, -38, INK, 2.2);
  d.line(3, -18, 12, -38, INK, 2.2);
  d.c(-12, -38, 2.8, INK);
  d.c(12, -38, 2.8, INK);
  d.grp(() => {
    d.poly(smooth([-4, -4, -16, -30, -34, -34, -42, -16, -34, 0], 6), 0xff8fc4);
    d.poly(smooth([4, -4, 16, -30, 34, -34, 42, -16, 34, 0], 6), 0xff8fc4);
    d.poly(smooth([-4, 2, -34, 6, -38, 22, -24, 36, -8, 24], 6), 0xb08cff);
    d.poly(smooth([4, 2, 34, 6, 38, 22, 24, 36, 8, 24], 6), 0xb08cff);
  });
  d.c(-26, -18, 6, W);
  d.c(26, -18, 6, W);
  d.c(-24, 20, 5, 0xffd23f);
  d.c(24, 20, 5, 0xffd23f);
  d.hl(-24, -26, 7, 3, W, 0.55);
  d.hl(24, -26, 7, 3, W, 0.55);
  d.e(0, 6, 6, 26, 0x6b4a8a);
  d.c(0, -12, 8, 0xffe0f0);
  d.eyes(0, -13, 3.4, 1.8);
  d.smile(0, -10, 2.6, 1.6);
};

const snail: Fn = (d) => {
  d.line(24, -6, 28, -30, 0xc9a06a, 4);
  d.line(34, -4, 42, -26, 0xc9a06a, 4);
  d.c(28, -32, 4.5, W);
  d.c(42, -28, 4.5, W);
  d.dot(29, -31, 2.4, 0x241a33);
  d.dot(43, -27, 2.4, 0x241a33);
  d.poly(smooth([-40, 30, -36, 20, 10, 18, 30, 8, 42, 0, 48, 14, 42, 30, 30, 34], 6), 0xe8c48a);
  d.hl(30, 12, 8, 2.5, W, 0.5);
  d.c(-4, 0, 30, 0xff9a3d);
  d.c(-4, 0, 21, 0xffc15e);
  d.c(-4, 0, 12, 0xff9a3d);
  d.c(-4, 0, 4.5, 0xffc15e);
  d.hl(-16, -16, 10, 4, W, 0.5);
  d.smile(36, 14, 4, 2);
  d.blush(30, 20, 0, 3);
};

const dandelion: Fn = (d) => {
  d.path([-2, 8, -4, 24, 2, 42], 0x3f9a4b, 4.5);
  d.poly(smooth([-3, 36, -20, 28, -26, 36, -18, 36, -22, 44, -8, 42], 3), 0x6fc46a);
  d.poly(smooth([0, 34, 16, 26, 24, 34, 15, 34, 20, 42, 6, 42], 3), 0x6fc46a);
  const seedCol = 0xaab2c4;
  const pts: number[] = [];
  for (let i = 0; i < 72; i++) {
    const a = (TAU * i) / 72, r = 30 + 3 * Math.cos(a * 18);
    pts.push(Math.cos(a) * r, -12 + Math.sin(a) * r);
  }
  d.poly(pts, 0xf1f4fa);
  for (let i = 0; i < 18; i++) {
    const a = (TAU * i) / 18, ca = Math.cos(a), sa = Math.sin(a);
    d.det([ca * 14, -12 + sa * 14, ca * 25, -12 + sa * 25], seedCol, 1.3);
    d.dot(ca * 27, -12 + sa * 27, 1.8, seedCol);
  }
  d.c(0, -12, 14, W);
  d.hl(-6, -20, 5, 3, W, 0.9);
  d.face(0, -13, 5.5, 2.6);
  d.blush(0, -7, 9, 2.8);
  for (const [x, y, r] of [[34, -34, 0.5], [-36, -30, -0.4], [38, 6, 0.9]]) {
    d.det([x, y, x + 5 * Math.sin(r), y + 7], seedCol, 1.4);
    d.dot(x, y, 2.6, W);
    d.det(arcp(x, y, 2.6, 0, TAU, 8), INK, 1, true);
  }
};

const bunny: Fn = (d) => {
  d.poly(ep(-15, -26, 8, 19, -0.15), 0xf4f0f6);
  d.poly(ep(15, -26, 8, 19, 0.15), 0xf4f0f6);
  d.poly(ep(-15, -25, 3.8, 14, -0.15), 0xffb3c8);
  d.poly(ep(15, -25, 3.8, 14, 0.15), 0xffb3c8);
  d.e(-14, 36, 10, 6, 0xf4f0f6);
  d.e(14, 36, 10, 6, 0xf4f0f6);
  d.e(0, 20, 22, 20, 0xf4f0f6);
  d.e(0, 24, 12, 13, W);
  d.c(0, 0, 25, 0xf4f0f6);
  d.hl(-10, -10, 7, 4, W, 0.7);
  d.eyes(0, -3, 10, 3.4);
  d.p.dot(0, 5, 3.4, 0xff7a9a);
  d.smile(0, 6, 3.2, 1.8);
  d.blush(0, 6, 16, 3.6);
  d.det([-22, 3, -36, 0], INK, 1.4);
  d.det([-22, 7, -36, 9], INK, 1.4);
  d.det([22, 3, 36, 0], INK, 1.4);
  d.det([22, 7, 36, 9], INK, 1.4);
};

const clover: Fn = (d) => {
  d.path([4, 10, 8, 26, 20, 40], 0x3f9a4b, 5);
  d.grp(() => {
    const leaf = (a: number): number[] => {
      const base = [0, 0, -16, -12, -19, -28, -9, -33, 0, -24, 9, -33, 19, -28, 16, -12];
      return smooth(rot(base, a), 5);
    };
    for (let i = 0; i < 4; i++) d.poly(leaf((TAU * i) / 4 + Math.PI / 4), 0x3fc060);
  });
  for (let i = 0; i < 4; i++) {
    const a = (TAU * i) / 4 + Math.PI / 4;
    d.det([Math.sin(a) * 6, -Math.cos(a) * 6, Math.sin(a) * 26, -Math.cos(a) * 26], 0x8be39a, 2);
    d.hl(Math.sin(a) * 22 - 4, -Math.cos(a) * 22 - 4, 4, 2, W, 0.5);
  }
  d.dot(0, 0, 3, 0x2f9a4b);
  d.sparkle(-34, -30, 7);
  d.sparkle(34, 28, 5);
};

const hedgehog: Fn = (d) => {
  d.e(-14, 38, 8, 5, 0xe0b890);
  d.e(14, 38, 8, 5, 0xe0b890);
  d.grp(() => {
    const spikes: number[] = [];
    for (let i = 0; i < 16; i++) {
      const a = Math.PI * 0.95 + (Math.PI * 1.2 * i) / 15;
      const r = i % 2 ? 40 : 30;
      spikes.push(Math.cos(a) * r - 4, 8 + Math.sin(a) * r * 0.95);
    }
    d.poly([...spikes, 34, 24, 10, 34, -30, 34], 0x8a5a3a);
  });
  d.e(-6, 14, 30, 20, 0x8a5a3a);
  for (const [x, y] of [[-26, -8], [-14, -22], [2, -26], [18, -20], [-30, 8], [-18, 2]]) d.det([x, y, x + 3, y + 8], 0x5e3a1d, 2);
  d.poly(smooth([10, -6, 34, 12, 30, 30, 10, 34, -4, 20], 6), 0xf3d2a8);
  d.c(36, 17, 4.2, INK);
  d.hl(35, 15.5, 1.3, 1.3, W, 0.9);
  d.poly(ep(12, -4, 6, 5, 0, 12), 0xe0b890);
  d.eye(25, 10, 3);
  d.smile(24, 22, 4, 1.8);
  d.blush(14, 20, 0, 3);
};

const owl: Fn = (d) => {
  d.line(-10, 36, -10, 44, 0xffa43a, 4);
  d.line(10, 36, 10, 44, 0xffa43a, 4);
  d.poly([-26, -24, -30, -42, -12, -32], 0x9a6b44);
  d.poly([26, -24, 30, -42, 12, -32], 0x9a6b44);
  d.e(0, 8, 31, 33, 0xb07f52);
  d.e(0, 18, 18, 18, 0xf6e0b8);
  for (const y of [10, 20, 30]) d.det([-8, y, -4, y + 4, 0, y, 4, y + 4, 8, y], 0xd2b080, 2);
  d.poly(ep(-27, 8, 9, 18, 0.25), 0x8a5a36);
  d.poly(ep(27, 8, 9, 18, -0.25), 0x8a5a36);
  d.c(-13, -6, 13, 0xfff6e0);
  d.c(13, -6, 13, 0xfff6e0);
  d.dot(-13, -5, 7, EYEC);
  d.dot(13, -5, 7, EYEC);
  d.dot(-16, -8, 2.6, W);
  d.dot(10, -8, 2.6, W);
  d.poly([-4, 0, 4, 0, 0, 9], 0xffa43a);
  d.blush(0, 6, 22, 3.5);
};
const EYEC = 0x241a33;

const pinecone: Fn = (d) => {
  d.path([0, -30, 3, -42], 0x6b4426, 5);
  d.poly(smooth([0, -36, 22, -26, 30, -2, 24, 24, 0, 42, -24, 24, -30, -2, -22, -26], 6), 0xb87a45);
  for (let r = 0; r < 5; r++) {
    const y = -22 + r * 12;
    const hw = [12, 20, 24, 20, 10][r];
    for (let x = -hw; x <= hw + 0.1; x += 12) d.det(arcp(x, y, 8, 0.15, Math.PI - 0.15, 8), 0x7a4a24, 2.4);
  }
  d.hl(-14, -8, 3, 9, W, 0.35);
  d.eyes(0, 10, 7, 3);
  d.smile(0, 15, 4, 2);
  d.blush(0, 19, 13, 3);
};

const fox: Fn = (d) => {
  d.poly([-34, -4, -38, -38, -12, -22], 0xff8a2a);
  d.poly([34, -4, 38, -38, 12, -22], 0xff8a2a);
  d.poly([-31, -10, -33, -30, -18, -20], 0x3b2f4a);
  d.poly([31, -10, 33, -30, 18, -20], 0x3b2f4a);
  d.poly(smooth([-36, -8, -22, -26, 0, -22, 22, -26, 36, -8, 30, 14, 12, 34, 0, 40, -12, 34, -30, 14], 6), 0xff8a2a);
  d.poly(smooth([-34, 8, -16, 2, 0, 18, 16, 2, 34, 8, 14, 34, 0, 41, -14, 34], 6), W);
  d.hl(-14, -16, 7, 3, W, 0.5);
  d.eyes(0, -4, 14, 3.4);
  d.c(0, 20, 4.5, INK);
  d.hl(-1.5, 18.5, 1.5, 1.2, W, 0.8);
  d.p.stroke(arcp(-4, 24, 4, 0.2, Math.PI - 0.2, 8), EYEC, 1.8);
  d.p.stroke(arcp(4, 24, 4, 0.2, Math.PI - 0.2, 8), EYEC, 1.8);
  d.blush(0, 8, 21, 3.6);
};

const strawberry: Fn = (d) => {
  d.poly(smooth([0, -16, 30, -18, 40, 4, 28, 30, 0, 44, -28, 30, -40, 4, -30, -18], 6), 0xff3d5a);
  d.hl(-24, 4, 4, 9, W, 0.45);
  for (const [x, y] of [[-28, 8], [-22, 24], [28, 8], [22, 24], [-10, 36], [10, 36], [0, 40], [-30, -4], [30, -4]]) d.e(x, y, 1.6, 2.4, 0xffe27a);
  d.face(0, 14, 7, 3);
  d.blush(0, 21, 15, 3.2);
  d.grp(() => {
    for (const a of [-1.3, 1.3, -0.65, 0.65, 0]) d.poly(petal(0, -14, a + Math.PI, 18, 7), 0x4fc05a);
  });
  d.path([0, -16, 2, -36], 0x3f9a4b, 4.5);
};

export const MEADOW_FOREST_ART: ArtRegistry = {
  'st:butterfly': badge(0xe6f4ff, butterfly),
  'st:snail': badge(0xdff3d0, snail),
  'st:dandelion': badge(0xe3f6d6, dandelion),
  'st:bunny': badge(0xffeaf1, bunny),
  'st:clover': badge(0xdcf5de, clover),
  'st:hedgehog': badge(0xfff0dc, hedgehog),
  'st:owl': badge(0xe8e2f6, owl),
  'st:pinecone': badge(0xfdeed8, pinecone),
  'st:fox': badge(0xe2f2d8, fox),
  'st:strawberry': badge(0xffe6e6, strawberry),
};
