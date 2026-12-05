/** Album stickers: «Подорож» gifts for the 'shop' destination (ids from config/stickers.ts, trip: 'shop'). Kit: ../stickerKit.ts. */

import type { ArtRegistry } from '../../types';
import { badge, rot, rrp, smooth, W, type Fn } from '../stickerKit';

const cart: Fn = (d) => {
  // handle + frame
  d.path([-40, -24, -32, -24, -26, -2], 0x8a94a6, 3.6);
  // groceries peeking out
  d.c(-10, -14, 8, 0xff4f4f);
  d.hl(-13, -17, 2.5, 1.6, W, 0.7);
  d.poly(rrp(2, -32, 12, 22, 4), 0x4aa8f0);
  d.poly(rrp(3, -36, 10, 6, 2), 0xffd23f);
  d.poly(smooth([18, -8, 24, -26, 32, -8], 3), 0xffa030);
  d.poly(smooth([20, -24, 24, -32, 28, -24], 3), 0x4cc75a);
  // basket
  d.poly([-28, -6, 36, -6, 30, 18, -22, 18], 0xff8a3d);
  d.det([-24, 2, 33, 2], 0xe0661f, 2);
  d.det([-6, -4, -4, 16], 0xe0661f, 2);
  d.det([14, -4, 14, 16], 0xe0661f, 2);
  d.hl(-18, -1, 6, 1.8, W, 0.6);
  // wheels
  d.line(-22, 18, -18, 26, 0x8a94a6, 3);
  d.c(-16, 31, 6, 0x4a5568);
  d.dot(-16, 31, 2.2, 0xcbd5e1);
  d.c(24, 31, 6, 0x4a5568);
  d.dot(24, 31, 2.2, 0xcbd5e1);
  d.line(24, 18, 24, 26, 0x8a94a6, 3);
  d.eyes(5, 5, 7, 2.2);
  d.smile(5, 7, 3.2, 1.8);
  d.blush(5, 10, 12, 2.2);
};

const coin: Fn = (d) => {
  d.c(0, 0, 36, 0xffc928);
  d.c(0, 0, 27, 0xffdf5e);
  d.arc(0, 0, 31, 3.4, 4.9, W, 2.2);
  d.hl(-14, -17, 8, 3, W, 0.7);
  d.star(0, -14, 8, 0xffa81d);
  d.eyes(0, 0, 8, 2.8);
  d.smile(0, 4, 5, 2.2);
  d.blush(0, 8, 15, 3.2);
  d.sparkle(30, -30, 8);
  d.sparkle(-32, 26, 5);
};

const banana: Fn = (d) => {
  const body = smooth([-34, -14, -22, 14, 4, 32, 30, 20, 38, -6, 30, 4, 12, 16, -8, 10, -22, -6], 5);
  d.grp(() => {
    d.poly(body, 0xffe03a);
  });
  // stem and tip
  d.poly(rot(rrp(-40, -30, 10, 20, 3), -0.35, -34, -14), 0x8a6a2a);
  d.poly(smooth([36, -2, 42, -10, 41, 2, 38, 8], 3), 0x5a3a18);
  d.det([-26, 6, -8, 22, 14, 26], 0xe0b21a, 2);
  d.hl(-22, -2, 3, 8, W, 0.6);
  d.hl(14, 22, 6, 2.2, W, 0.6);
  d.eyes(6, 9, 6, 2.4);
  d.smile(6, 11, 3, 1.8);
  d.blush(6, 14, 11, 2.2);
};

const cheese: Fn = (d) => {
  // side face
  d.poly([-36, 4, 36, 4, 36, 28, -36, 28], 0xffc83a);
  // top face
  d.poly([-36, 4, 36, 4, 8, -24, -36, 4], 0xffe27a);
  d.hl(-18, 0, 8, 2, W, 0.6);
  // holes
  d.e(-26, 19, 4.5, 4, 0xe09a1a);
  d.e(26, 20, 4, 3.5, 0xe09a1a);
  d.e(-8, -6, 3.5, 3, 0xe9ac24);
  d.e(10, 4, 0, 0, 0xe9ac24);
  d.dot(-2, 12, 0.1, 0xffc83a);
  d.eyes(0, 14, 8, 2.6);
  d.smile(0, 17, 4, 2);
  d.blush(0, 21, 15, 3);
};

const apple: Fn = (d) => {
  d.grp(() => {
    d.c(-12, 4, 24, 0xff3b3b);
    d.c(12, 4, 24, 0xff3b3b);
    d.e(0, 12, 28, 22, 0xff3b3b);
  });
  d.det([0, -16, -2, -10], 0xc01f2a, 3);
  d.hl(-20, -6, 4, 8, W, 0.6);
  d.hl(-14, -14, 3, 2, W, 0.6);
  // stem and leaf
  d.line(0, -14, 3, -30, 0x7a4a24, 4);
  d.poly(smooth([5, -26, 16, -40, 32, -34, 22, -22], 4), 0x4cc75a);
  d.det([8, -27, 26, -33], 0x2f9a3e, 1.6);
  d.eyes(0, 8, 9, 2.8);
  d.smile(0, 12, 5, 2.2);
  d.blush(0, 15, 17, 3.4);
};

const juice: Fn = (d) => {
  // straw
  d.path([8, -24, 8, -40, 22, -40], 0xff4f9a, 3.5);
  // box
  d.poly(rrp(-22, -26, 44, 62, 5), 0xffa530);
  d.poly([-22, -26, -14, -34, 30, -34, 22, -26], 0xffd37a);
  d.poly([22, -26, 30, -34, 30, 28, 22, 36], 0xe8841a);
  d.hl(-16, -8, 3, 14, W, 0.5);
  // orange slice label
  d.c(0, -4, 11, 0xffffff);
  d.c(0, -4, 8, 0xff8a1d);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    d.det([-Math.cos(a) * 7, -4 - Math.sin(a) * 7, Math.cos(a) * 7, -4 + Math.sin(a) * 7], W, 1.2);
  }
  d.eyes(0, 16, 7, 2.4);
  d.smile(0, 18, 3.4, 1.8);
  d.blush(0, 21, 12, 2.4);
};

const shopBag: Fn = (d) => {
  // baguette and greens sticking out
  d.poly(rot(rrp(-4, -40, 11, 44, 5), 0.25, 0, 0), 0xe9a95c);
  d.det(rot([-2, -30, 6, -28], 0.25), 0xb9732a, 1.8);
  d.det(rot([-2, -20, 6, -18], 0.25), 0xb9732a, 1.8);
  d.poly(smooth([-22, -6, -30, -26, -22, -22, -18, -36, -12, -22, -6, -8], 3), 0x4cc75a);
  d.det([-18, -8, -18, -28], 0x2f9a3e, 1.6);
  // bag
  d.poly([-30, -6, 30, -6, 34, 36, -34, 36], 0xe9b872);
  d.det([-30, -2, 30, -2], 0xc98f4a, 2);
  d.arc(0, -6, 12, Math.PI, Math.PI * 2, 0xc98f4a, 3);
  d.hl(-24, 14, 3, 10, W, 0.45);
  d.c(0, 3, 0, 0xc98f4a);
  d.eyes(0, 14, 9, 3);
  d.smile(0, 18, 5, 2.2);
  d.blush(0, 22, 17, 3.4);
};

const broccoli: Fn = (d) => {
  // stem
  d.poly(smooth([-8, 6, 8, 6, 14, 34, 0, 38, -14, 34], 4), 0x9ad66a);
  d.grp(() => {
    d.c(-22, -8, 14, 0x2fae4a);
    d.c(22, -8, 14, 0x2fae4a);
    d.c(-10, -22, 15, 0x2fae4a);
    d.c(12, -22, 15, 0x2fae4a);
    d.c(0, -6, 18, 0x2fae4a);
  });
  d.hl(-14, -28, 6, 3, W, 0.5);
  for (const [x, y] of [[-24, -10], [22, -14], [-4, -30], [16, -2], [-12, 2]]) d.dot(x, y, 1.8, 0x6fd46a);
  d.eyes(0, 12, 6, 2.4);
  d.smile(0, 15, 3.2, 1.8);
  d.blush(0, 18, 10, 2.2);
};

export const TRIP_SHOP_ART: ArtRegistry = {
  'st:cart': badge(0xe2f1ff, cart),
  'st:coin': badge(0xfff2c4, coin),
  'st:banana': badge(0xfff6c8, banana),
  'st:cheese': badge(0xfff0cc, cheese),
  'st:apple': badge(0xffe3e3, apple),
  'st:juice': badge(0xffeed8, juice),
  'st:shop_bag': badge(0xf4ead8, shopBag),
  'st:broccoli': badge(0xe2f6dc, broccoli),
};
