/** Album stickers: Mount, Lake (ids from config/stickers.ts). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import { EYE } from '../../Pen';
import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, rrp, smooth, W, type Fn } from '../stickerKit';

const eagle: Fn = (d) => {
  // wings behind
  d.grp(() => {
    d.poly(smooth([-26, -4, -42, 10, -40, 32, -30, 38, -20, 24], 5), 0x8a5a32);
    d.poly(smooth([26, -4, 42, 10, 40, 32, 30, 38, 20, 24], 5), 0x8a5a32);
  });
  d.e(0, 16, 26, 26, 0xa8703c);
  d.e(0, 24, 15, 15, 0xf3d9ae);
  for (const x of [-7, 0, 7]) d.det(arcp(x, 22, 4, 0.3, Math.PI - 0.3, 6), 0xc99a62, 1.8);
  // feet
  for (const s of [-1, 1]) d.e(s * 9, 41, 6, 3, 0xffc933);
  // head
  d.c(0, -14, 21, 0xfff4e2);
  d.poly(smooth([-20, -22, -12, -36, -4, -28, 0, -38, 4, -28, 12, -36, 20, -22], 4), 0xfff4e2);
  d.eyes(0, -16, 9, 4.2);
  d.poly(smooth([-8, -10, 8, -10, 0, 6], 5), 0xffc933);
  d.det([-6, -6, 6, -6], 0xe39a12, 1.6);
  d.blush(0, -7, 16, 3.5);
  d.hl(-8, 16, 6, 3, W, 0.4);
};

const peak: Fn = (d) => {
  d.poly([-44, 38, -22, 6, -6, 24, 8, 38], 0x7fa6c8);
  d.poly([-34, 38, 4, -26, 44, 38], 0x6f8fb6);
  d.poly([-9, 0, 4, -26, 17, -4, 10, -9, 4, -2, -2, -8], W);
  d.fill([22, 6, 30, 22, 14, 14], 0x587aa0);
  d.fill([4, -26, 44, 38, 22, 38], 0x5b7ea6);
  d.poly([-9, 0, 4, -26, 17, -4, 10, -9, 4, -2, -2, -8], W);
  d.hl(-3, -8, 2.5, 8, 0xdceaf8, 0.7);
  // flag
  d.line(4, -26, 4, -44, INK, 2);
  d.poly([4, -44, 18, -39, 4, -33], 0xff4a5a);
  d.star(30, -26, 4, 0xffe36b);
  d.e(-24, 36, 16, 3, 0x6cc84e);
};

const backpack: Fn = (d) => {
  d.c(0, -34, 6, 0xd8453a);
  d.e(0, -35, 4, 3, 0x8a2b24);
  d.poly(rrp(-30, -22, 60, 62, 16), 0xf0883a);
  d.poly(rrp(-34, 8, 14, 22, 5), 0xd8453a);
  d.poly(rrp(20, 8, 14, 22, 5), 0xd8453a);
  d.poly(rrp(-20, -2, 40, 38, 9), 0xffb25a);
  d.det([-20, 8, 20, 8], 0xd8782a, 2);
  d.poly(rrp(-8, 14, 16, 12, 3), 0xffe36b);
  d.dot(0, 20, 2, INK);
  d.det([-28, -10, 28, -10], 0xd8782a, 2.2);
  d.hl(-18, -14, 4, 6, W, 0.55);
  // roll
  d.poly(rrp(-26, 36, 52, 10, 5), 0x4aa6e8);
  d.hl(-14, 39, 8, 2, W, 0.5);
  d.line(-16, -22, -16, -8, 0xffe36b, 3);
  d.line(16, -22, 16, -8, 0xffe36b, 3);
};

const marmot: Fn = (d) => {
  // tall upright body, paws on chest
  d.e(-13, 40, 11, 5, 0x8f7a60);
  d.e(13, 40, 11, 5, 0x8f7a60);
  d.e(0, 14, 24, 30, 0xb09a78);
  d.e(0, 22, 14, 20, 0xefe0c0);
  d.e(-14, 14, 6, 11, 0x9c8665);
  d.e(14, 14, 6, 11, 0x9c8665);
  d.c(-9, 8, 4, 0x8f7a60);
  d.c(9, 8, 4, 0x8f7a60);
  // small round ears + head
  d.c(-17, -26, 6, 0x9c8665);
  d.c(17, -26, 6, 0x9c8665);
  d.e(0, -10, 24, 21, 0xc4ad88);
  d.e(0, -22, 14, 6, 0x9c8665);
  d.e(0, -4, 14, 9, 0xf3e6c8);
  d.eyes(0, -12, 10, 3.6);
  d.p.dot(0, -5, 3.4, EYE);
  d.dot(-1, -6, 1.1, W);
  d.poly(rrp(-4, 0, 8, 8, 2), W);
  d.det([0, 1, 0, 8], 0xaaa, 1.2);
  d.blush(0, -4, 17, 3.5);
  d.hl(-9, -22, 6, 2.5, W, 0.4);
};

const cowbell: Fn = (d) => {
  // strap
  const ring = ep(0, -26, 30, 15, 0, 20);
  d.path([...ring, ring[0], ring[1]], 0xb0702f, 7);
  d.det([...ep(0, -27, 30, 15, 0, 20)], 0xd89a52, 1.8, true);
  d.poly(rrp(-6, -46, 12, 8, 3), 0xffe36b);
  // bell
  d.poly(smooth([-14, -30, 14, -30, 30, 28, 34, 36, -34, 36, -30, 28], 5), 0xffc933);
  d.e(0, 36, 34, 6, 0xe3a312);
  d.e(0, 36, 26, 3.4, 0x6a4a10);
  d.c(0, 43, 6, 0xb0702f);
  d.hl(-12, -2, 4, 18, W, 0.55);
  d.hl(14, 22, 2.5, 8, 0xfff0b0, 0.5);
  d.det([-16, -16, 16, -16], 0xe3a312, 2);
  d.sparkle(-34, -18, 6, 0xfff7c0);
  d.sparkle(36, 2, 5, 0xfff7c0);
};

const duckling: Fn = (d) => {
  d.e(0, 34, 40, 6, 0x5fc1f0);
  d.grp(() => {
    d.e(0, 20, 28, 20, 0xffe14a);
    d.poly(smooth([22, 14, 36, 10, 30, 22], 4), 0xffd21f);
  });
  d.e(-4, 22, 14, 9, 0xffd21f);
  d.hl(-12, 12, 6, 3, W, 0.55);
  d.c(0, -10, 21, 0xffe96a);
  d.poly(smooth([-4, -30, 0, -40, 4, -30], 4), 0xffd21f);
  d.eyes(0, -14, 9, 4);
  d.poly(smooth([-9, -6, 9, -6, 10, 0, 0, 5, -10, 0], 5), 0xff9a2a);
  d.det([-6, -2, 6, -2], 0xc86a10, 1.4);
  d.blush(0, -7, 15, 3.5);
  d.hl(-10, -22, 5, 2.5, W, 0.55);
};

const dragonfly: Fn = (d) => {
  // wings
  for (const s of [-1, 1]) {
    d.poly(smooth([s * 4, -8, s * 40, -30, s * 44, -18, s * 8, -4], 5), 0xc9f0ff);
    d.poly(smooth([s * 4, -2, s * 42, -2, s * 40, 10, s * 8, 4], 5), 0xb8e6fb);
    d.det([s * 8, -8, s * 36, -24], 0x7fc6e8, 1.4);
    d.det([s * 8, 0, s * 36, 4], 0x7fc6e8, 1.4);
    d.hl(s * 28, -22, 8, 2.4, W, 0.7);
  }
  // body
  d.grp(() => {
    d.poly(smooth([-4, 0, 4, 0, 3, 40, 0, 44, -3, 40], 5), 0x2fb8a8);
  });
  for (const y of [14, 22, 30]) d.det([-3.2, y, 3.2, y], 0xffe36b, 2.2);
  d.e(0, -2, 8, 12, 0x2fb8a8);
  d.c(0, -18, 11, 0x2fb8a8);
  d.c(-8, -20, 6, 0xff5d8f);
  d.c(8, -20, 6, 0xff5d8f);
  d.dot(-8, -20, 2.6, EYE);
  d.dot(8, -20, 2.6, EYE);
  d.dot(-9, -21, 1, W);
  d.dot(7, -21, 1, W);
  d.det(arcp(0, -15, 4, 0.4, Math.PI - 0.4, 6), EYE, 1.8);
  d.hl(-3, -6, 2, 5, W, 0.5);
};

const boat: Fn = (d) => {
  // sail
  d.line(0, -40, 0, 10, 0xa0622d, 3);
  d.poly([3, -38, 28, 4, 3, 4], 0xfff4e2);
  d.poly([-3, -30, -22, 4, -3, 4], 0xff6b6b);
  d.star(0, -42, 3, 0xffe36b);
  // hull
  d.poly(smooth([-32, 6, 32, 6, 22, 26, -22, 26], 4), 0xf0883a);
  d.det([-28, 12, 28, 12], 0xffd9a0, 3);
  d.hl(-14, 18, 6, 2, W, 0.5);
  d.c(-8, 17, 3, 0xffe36b);
  d.c(6, 17, 3, 0xffe36b);
  // waves
  d.path(arcp(-26, 30, 12, Math.PI, Math.PI * 2, 8), 0x4aa6e8, 6);
  d.path(arcp(-2, 30, 12, Math.PI, Math.PI * 2, 8), 0x62b9f2, 6);
  d.path(arcp(22, 30, 12, Math.PI, Math.PI * 2, 8), 0x4aa6e8, 6);
  d.e(0, 40, 38, 5, 0x4aa6e8);
  d.det([-20, 40, -6, 40], W, 2, false);
  d.det([8, 41, 22, 41], W, 2, false);
};

const beaver: Fn = (d) => {
  // big flat tail
  d.poly(smooth(ep(30, 36, 14, 7, -0.5, 14), 3), 0x6a4a30);
  d.det([24, 38, 36, 32], 0x4a3220, 1.4);
  d.e(0, 18, 27, 22, 0xa8703c);
  d.e(0, 24, 14, 12, 0xe3b887);
  d.c(-22, -22, 7, 0x8a5a32);
  d.c(22, -22, 7, 0x8a5a32);
  d.e(0, -8, 27, 22, 0xb98250);
  d.e(0, 2, 15, 10, 0xf0d2a6);
  d.eyes(0, -14, 11, 4);
  d.e(0, -3, 5, 3.4, EYE);
  d.dot(-1.5, -4, 1.2, W);
  d.poly(rrp(-5, 2, 10, 12, 3), W);
  d.det([0, 3, 0, 13], 0xaaa, 1.2);
  d.blush(0, -6, 20, 4);
  d.hl(-12, -24, 7, 3, W, 0.4);
  // log held in paws
  d.poly(rrp(-30, 24, 60, 14, 6), 0xc58a50);
  d.e(-30, 31, 4, 7, 0xe8c48c);
  d.det([-18, 28, 20, 28], 0x9a6a38, 1.6);
  d.det([-8, 34, 28, 34], 0x9a6a38, 1.6);
  d.e(-16, 24, 6, 5, 0x8a5a32);
  d.e(16, 24, 6, 5, 0x8a5a32);
};

const turtle: Fn = (d) => {
  // legs + tail
  d.poly(smooth([-34, 22, -44, 24, -34, 28], 4), 0x8fd16a);
  d.e(-18, 34, 9, 6, 0x8fd16a);
  d.e(14, 34, 9, 6, 0x8fd16a);
  // head (right)
  d.e(30, 4, 14, 13, 0x8fd16a);
  d.e(27, 16, 8, 8, 0x8fd16a);
  d.eye(35, 0, 3.6);
  d.smile(35, 8, 4);
  d.blush(26, 7, 0, 3);
  d.hl(27, -6, 5, 2, W, 0.55);
  // shell dome
  d.poly(smooth([-36, 26, -32, 6, -18, -10, 0, -16, 18, -10, 30, 6, 32, 26, 0, 30], 5), 0x4aa855);
  d.e(0, 28, 34, 5, 0xd9c27a);
  d.poly([-6, -12, 8, -12, 12, 2, 0, 8, -10, 2], 0x8fd16a);
  d.poly([-26, 6, -14, -4, -10, 4, -14, 16, -26, 16], 0x6fc274);
  d.poly([14, -4, 26, 6, 26, 16, 14, 16, 10, 4], 0x6fc274);
  d.poly([-8, 12, 10, 12, 8, 24, -8, 24], 0x6fc274);
  d.hl(-18, -2, 7, 3, W, 0.5);
};

export const MOUNT_LAKE_ART: ArtRegistry = {
  'st:eagle': badge(0xd6ecff, eagle),
  'st:peak': badge(0xdff0ff, peak),
  'st:backpack': badge(0xe4f2d0, backpack),
  'st:marmot': badge(0xf2e6cf, marmot),
  'st:cowbell': badge(0xe8f1da, cowbell),
  'st:duckling': badge(0xc9ecff, duckling),
  'st:dragonfly': badge(0xd3f1e8, dragonfly),
  'st:boat': badge(0xc4e8ff, boat),
  'st:beaver': badge(0xcfeef0, beaver),
  'st:turtle': badge(0xd0f0dc, turtle),
};
