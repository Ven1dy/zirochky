/** Album stickers: «Подорож» gifts for the 'park' destination (ids from config/stickers.ts, trip: 'park'). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, rrp, W, type Fn } from '../stickerKit';

const carousel: Fn = (d) => {
  // base platform
  d.poly(rrp(-38, 28, 76, 11, 5), 0xff6f8f);
  d.hl(-24, 31, 12, 1.8, W, 0.5);
  // poles
  d.line(-27, -14, -27, 30, 0xffd23f, 4);
  d.line(27, -14, 27, 30, 0xffd23f, 4);
  d.line(0, -14, 0, 28, 0xffd23f, 3);
  // horse
  d.line(-11, 16, -13, 28, 0xb97a35, 4.5);
  d.line(9, 16, 11, 28, 0xb97a35, 4.5);
  d.grp(() => {
    d.e(-1, 10, 17, 10, 0xfff4e0);
    d.poly([8, 8, 17, -8, 27, -4, 18, 14], 0xfff4e0);
    d.e(24, -4, 9, 7, 0xfff4e0);
  });
  d.poly([-14, 3, -24, 8, -19, 16, -13, 12], 0xff6f8f);
  d.poly([9, 2, 14, -12, 20, -10, 17, 4], 0xff6f8f);
  d.eye(25, -6, 2.4);
  d.dot(30, -2, 1.3, 0xb97a35);
  d.blush(22, 0, 4, 1.8);
  d.hl(-6, 6, 8, 2.4, W, 0.6);
  // roof
  d.grp(() => {
    d.poly([0, -42, 38, -16, -38, -16], 0xff4b5c);
  });
  d.fill([0, -42, 11, -16, -11, -16], W);
  d.det([0, -42, 11, -16], INK, 1.2);
  d.det([0, -42, -11, -16], INK, 1.2);
  for (let i = 0; i < 5; i++) d.c(-30 + i * 15, -15, 5, i % 2 ? W : 0xffd23f);
  d.hl(-18, -26, 2.6, 6, W, 0.5);
  d.line(0, -42, 0, -47, INK, 2);
  d.star(0, -45, 5, 0xffd23f);
};

const ferris_wheel: Fn = (d) => {
  // stand
  d.line(0, 2, -18, 38, 0x7d8aa6, 4);
  d.line(0, 2, 18, 38, 0x7d8aa6, 4);
  d.poly(rrp(-26, 36, 52, 6, 3), 0x8a93a6);
  // rim
  d.path(arcp(0, -6, 28, 0, Math.PI * 2, 36), 0xff6f8f, 4);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    d.det([Math.cos(a) * 28, -6 + Math.sin(a) * 28, -Math.cos(a) * 28, -6 - Math.sin(a) * 28], 0xffd23f, 2);
  }
  // cabins
  const cols = [0xff4b5c, 0xffd23f, 0x3fb0ff, 0x6fc46a, 0xff8a3d, 0xb36bff, 0xff6f8f, 0x4cd0c0];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const x = Math.cos(a) * 28, y = -6 + Math.sin(a) * 28;
    d.c(x, y + 3, 5, cols[i]);
    d.dot(x - 1.5, y + 1.5, 1.4, W, 0.7);
  }
  // hub with face
  d.c(0, -6, 9, 0xffd23f);
  d.hl(-3, -9, 3, 2, W, 0.7);
  d.eyes(0, -7, 3.4, 1.7);
  d.smile(0, -4, 2.6, 1.6);
};

const coaster: Fn = (d) => {
  // supports
  for (const x of [-30, -16, 16, 30]) d.line(x, 20, x, 38, 0x8a93a6, 3);
  d.line(-40, 38, 40, 38, 0x8a93a6, 3);
  // loop on top
  d.path(arcp(0, -18, 17, 0, Math.PI * 2, 32), 0xff4b5c, 4);
  d.det(arcp(0, -18, 17, 3.6, 5.0, 8), W, 1.4);
  d.line(0, 0, 0, 24, 0x8a93a6, 3);
  // ramps and valley
  d.path([-42, -10, -36, 10, -26, 26, -12, 33, 12, 33, 26, 26, 36, 10, 42, -10], 0xff4b5c, 4);
  // cart with face
  d.grp(() => {
    d.poly(rrp(-14, 10, 28, 16, 6), 0xffd23f);
  });
  d.fill(rrp(-14, 20, 28, 3.4, 0), 0xff8a3d);
  d.c(-7, 29, 3.4, 0x3b2f4a);
  d.c(7, 29, 3.4, 0x3b2f4a);
  d.hl(-9, 13, 5, 1.6, W, 0.7);
  d.eyes(0, 16, 4.4, 1.9);
  d.smile(0, 18, 2.8, 1.6);
  // rider heads
  d.c(-6, 6, 4.5, 0xffd8b0);
  d.c(7, 6, 4.5, 0xffb0c0);
  d.dot(-6, 4.8, 1, INK);
  d.dot(7, 4.8, 1, INK);
  d.sparkle(-32, -34, 6);
  d.sparkle(32, -34, 5);
};

const ticket: Fn = (d) => {
  // ticket body with notches
  d.poly(rrp(-40, -20, 80, 40, 5), 0xffd23f);
  d.fill(rrp(-36, -16, 72, 32, 3), 0xffe27a);
  d.c(-40, 0, 6, 0xfff0ef);
  d.c(40, 0, 6, 0xfff0ef);
  d.dot(-40, 0, 8.5, 0xfff0ef);
  d.dot(40, 0, 8.5, 0xfff0ef);
  d.det(arcp(-40, 0, 7.5, -Math.PI / 2, Math.PI / 2, 10), INK, 2.4);
  d.det(arcp(40, 0, 7.5, Math.PI / 2, Math.PI * 1.5, 10), INK, 2.4);
  // perforation
  for (let y = -14; y <= 14; y += 6) d.dot(14, y, 1.6, 0xb97a35);
  // star
  d.star(-12, -2, 15, 0xff4b5c);
  d.hl(-17, -8, 3.5, 2, W, 0.6);
  d.eyes(-12, -3, 3.6, 1.6);
  d.smile(-12, -1, 2.6, 1.5);
  // stub lines
  d.det([22, -8, 34, -8], 0xb97a35, 2.4);
  d.det([22, 0, 34, 0], 0xb97a35, 2.4);
  d.det([22, 8, 30, 8], 0xb97a35, 2.4);
  d.sparkle(-34, -30, 6);
  d.sparkle(34, 30, 6);
};

const popcorn: Fn = (d) => {
  // puffs
  const puffs: [number, number, number][] = [[-20, -16, 10], [-4, -26, 11], [14, -20, 11], [26, -8, 9], [-28, -4, 8], [4, -10, 11]];
  for (const [x, y, r] of puffs) {
    d.c(x, y, r, 0xfff4c2);
    d.dot(x - r * 0.3, y - r * 0.3, r * 0.35, W, 0.8);
    d.dot(x + r * 0.35, y + r * 0.25, r * 0.25, 0xffd23f, 0.7);
  }
  // box
  d.grp(() => {
    d.poly([-30, -6, 30, -6, 24, 40, -24, 40], 0xffffff);
  });
  d.fill([-30, -6, -20, -6, -16, 40, -24, 40], 0xff4b5c);
  d.fill([-10, -6, 0, -6, 0, 40, -8, 40], 0xff4b5c);
  d.fill([10, -6, 20, -6, 16, 40, 8, 40], 0xff4b5c);
  d.fill([-30, -6, 30, -6, 30, -2, -30, -2], 0xff4b5c);
  d.hl(-22, 8, 2, 8, W, 0.5);
  // label patch with face
  d.c(0, 20, 12, 0xfff4c2);
  d.face(0, 17, 4.6, 2);
  d.blush(0, 23, 8, 2.2);
};

const clown: Fn = (d) => {
  // hair puffs
  d.c(-28, -4, 11, 0x3fb0ff);
  d.c(28, -4, 11, 0xff8a3d);
  d.c(-24, 10, 8, 0x6fc46a);
  d.c(24, 10, 8, 0xb36bff);
  // hat
  d.poly([-12, -22, 12, -22, 0, -46], 0xff4b5c);
  d.fill([-6, -30, 6, -30, 8, -22, -8, -22], 0xffd23f);
  d.c(0, -46, 4, W);
  // face
  d.c(0, 2, 24, 0xfff0df);
  d.hl(-10, -14, 8, 3, W, 0.6);
  // eyes with colourful brows
  d.e(-9, -6, 5, 6, W);
  d.e(9, -6, 5, 6, W);
  d.eyes(0, -5, 9, 2.8);
  d.det([-14, -16, -9, -18, -4, -16], 0x3fb0ff, 2.4);
  d.det([4, -16, 9, -18, 14, -16], 0x3fb0ff, 2.4);
  // nose
  d.c(0, 3, 6, 0xff4b5c);
  d.dot(-1.8, 1, 2, W, 0.8);
  d.blush(0, 8, 15, 4);
  // big smile
  d.det(arcp(0, 7, 12, 0.5, Math.PI - 0.5, 12), 0xff4b5c, 3.4);
  // bow tie
  d.poly([0, 32, -12, 26, -12, 40], 0xffd23f);
  d.poly([0, 32, 12, 26, 12, 40], 0xffd23f);
  d.c(0, 33, 3.4, 0xff4b5c);
};

const bubbles: Fn = (d) => {
  // bottle
  d.grp(() => {
    d.poly(rrp(-16, 10, 32, 30, 8), 0x3fb0ff);
    d.poly(rrp(-8, 4, 16, 10, 3), 0xffd23f);
  });
  d.hl(-10, 22, 2.4, 8, W, 0.5);
  d.face(2, 24, 5, 2);
  d.blush(2, 29, 9, 2.4);
  // wand
  d.line(10, 4, 20, -14, 0xff6f8f, 3);
  d.c(24, -22, 9, 0xff6f8f);
  d.dot(24, -22, 5.6, 0xeaf7ff);
  d.dot(24, -22, 5.6, 0xbfe6ff, 0.5);
  // bubbles
  const bs: [number, number, number][] = [[-22, -22, 13], [-4, -38, 7], [-30, 2, 6], [34, -2, 6], [33, -31, 5]];
  for (const [x, y, r] of bs) {
    d.dot(x, y, r, 0xbfe6ff, 0.45);
    d.det(ep(x, y, r, r, 0, 24), INK, 2.2, true);
    d.hl(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.18, W, 0.95);
    d.dot(x + r * 0.35, y + r * 0.35, r * 0.15, 0xff6f8f, 0.7);
  }
  d.eyes(-22, -22, 4, 1.7);
  d.smile(-22, -20, 2.8, 1.6);
};

const teddy: Fn = (d) => {
  const BR = 0xc98a4b, LT = 0xf0c48a;
  // body, arms, legs
  d.grp(() => {
    d.e(0, 24, 18, 17, BR);
    d.e(-24, 18, 7, 9, BR);
    d.e(24, 18, 7, 9, BR);
    d.e(-12, 38, 9, 5, BR);
    d.e(12, 38, 9, 5, BR);
  });
  d.e(0, 26, 11, 11, LT);
  d.c(-12, 38, 3, LT);
  d.c(12, 38, 3, LT);
  // ears + head
  d.c(-20, -26, 9, BR);
  d.c(20, -26, 9, BR);
  d.c(-20, -26, 4.4, LT);
  d.c(20, -26, 4.4, LT);
  d.c(0, -8, 24, BR);
  d.hl(-12, -22, 7, 3, W, 0.4);
  // muzzle
  d.e(0, 0, 11, 8.5, LT);
  d.e(0, -3, 3.8, 2.8, 0x5a3b2a);
  d.dot(-1, -4, 1, W, 0.8);
  d.eyes(0, -14, 10, 2.8);
  d.smile(0, 1, 3.4, 1.8);
  d.blush(0, -4, 17, 3.4);
  // bow
  d.poly([0, 14, -13, 8, -13, 20], 0xff4b5c);
  d.poly([0, 14, 13, 8, 13, 20], 0xff4b5c);
  d.c(0, 14, 3.6, 0xff8a96);
  d.sparkle(-34, -30, 6);
  d.sparkle(34, -2, 5);
};

export const TRIP_PARK_ART: ArtRegistry = {
  'st:carousel': badge(0xffe0ec, carousel),
  'st:ferris_wheel': badge(0xdff3ff, ferris_wheel),
  'st:coaster': badge(0xfff1d0, coaster),
  'st:ticket': badge(0xfff0ef, ticket),
  'st:popcorn': badge(0xfff6cf, popcorn),
  'st:clown': badge(0xe9e2ff, clown),
  'st:bubbles': badge(0xe3f7ff, bubbles),
  'st:teddy': badge(0xe6f6dc, teddy),
};
