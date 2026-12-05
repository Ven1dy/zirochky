/** Album stickers: «Подорож» gifts for the 'farm' destination (ids from config/stickers.ts, trip: 'farm'). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import type { ArtRegistry } from '../../types';
import { EYE } from '../../Pen';
import { arcp, badge, ep, rot, rrp, smooth, W, type Fn } from '../stickerKit';

const sheep: Fn = (d) => {
  const DK = 0x5b4a56;
  // legs
  d.line(-14, 26, -14, 38, DK, 6);
  d.line(14, 26, 14, 38, DK, 6);
  // fluffy wool
  d.grp(() => {
    for (const [x, y, r] of [[-26, 2, 13], [26, 2, 13], [-22, -16, 13], [22, -16, 13], [-12, 18, 14], [12, 18, 14], [0, -22, 14], [-28, 18, 10], [28, 18, 10], [0, 8, 24]]) d.c(x, y, r, 0xfffaf0);
  });
  d.hl(-22, -20, 6, 3, W, 0.9);
  d.hl(-26, 0, 5, 2.5, W, 0.9);
  // ears
  d.poly(ep(-26, -4, 10, 5, 0.5), DK);
  d.poly(ep(26, -4, 10, 5, -0.5), DK);
  // face
  d.e(0, 2, 17, 20, DK);
  d.hl(-7, -10, 5, 2.5, W, 0.35);
  // fringe of wool
  d.grp(() => {
    for (const [x, y, r] of [[-10, -14, 8], [0, -17, 9], [10, -14, 8]]) d.c(x, y, r, 0xfffaf0);
  });
  d.eyes(0, 0, 8, 3.6);
  d.e(0, 11, 6, 4.5, 0xffb3c1);
  d.det(arcp(0, 11, 3.5, 0.5, Math.PI - 0.5, 6), EYE, 1.8);
  d.blush(0, 7, 12, 3);
};

const horse: Fn = (d) => {
  const B = 0xb86a34, M = 0x4a2a1a;
  // ears
  d.poly([-18, -22, -20, -42, -8, -28], B);
  d.poly([18, -22, 20, -42, 8, -28], B);
  d.poly([-17, -26, -18, -37, -11, -29], 0xffb3c1);
  d.poly([17, -26, 18, -37, 11, -29], 0xffb3c1);
  // mane behind
  d.poly(smooth([-22, -30, -30, -10, -26, 16, -18, 6, -14, -20], 5), M);
  d.poly(smooth([22, -30, 30, -10, 26, 16, 18, 6, 14, -20], 5), M);
  // head
  d.poly(smooth([-20, -28, 0, -32, 20, -28, 22, -6, 16, 22, 0, 40, -16, 22, -22, -6], 6), B);
  d.hl(-12, -20, 6, 3, W, 0.5);
  // blaze
  d.fill(smooth([-4, -30, 4, -30, 5, -8, 3, 8, -3, 8, -5, -8], 4), 0xfff4e2);
  // forelock
  d.poly(smooth([-14, -32, 0, -38, 14, -32, 6, -20, 0, -26, -6, -18], 4), M);
  d.eyes(0, -8, 12, 3.8);
  // muzzle
  d.e(0, 26, 13, 11, 0xf3c9a4);
  d.e(-5, 26, 2.2, 3.6, 0x8a4a3a);
  d.e(5, 26, 2.2, 3.6, 0x8a4a3a);
  d.det(arcp(0, 30, 4, 0.4, Math.PI - 0.4, 6), EYE, 1.8);
  d.blush(0, 8, 15, 3.6);
};

const goose: Fn = (d) => {
  const O = 0xff9a2e;
  // feet
  d.path([-8, 30, -10, 40, -2, 40], O, 3.4);
  d.path([8, 30, 6, 40, 14, 40], O, 3.4);
  // tail + body + neck
  d.grp(() => {
    d.poly([-24, 8, -42, 0, -34, 18], W);
    d.e(-2, 16, 28, 18, W);
    d.path([14, 8, 22, -8, 14, -22], W, 13);
    d.c(14, -24, 11, W);
  });
  // wing
  d.poly(smooth([-22, 8, -4, 2, 12, 12, 2, 28, -16, 26], 5), 0xe6eef6);
  d.det([-14, 12, 0, 16], 0xc2d0de, 2);
  d.det([-12, 19, 2, 21], 0xc2d0de, 2);
  d.hl(-8, 8, 6, 2.5, W, 0.9);
  // beak
  d.poly([22, -26, 38, -22, 22, -16], O);
  d.hl(28, -23, 4, 1.5, W, 0.5);
  d.eye(16, -28, 3);
  d.dot(17, -17, 3.2, 0xff6f8f, 0.45);
};

const hay: Fn = (d) => {
  const Y = 0xf0c24a, YD = 0xc99a22;
  // straw tufts on top
  d.poly(smooth([-30, -14, -22, -34, -14, -18, -4, -38, 4, -18, 14, -36, 20, -18, 30, -30, 32, -14], 3), Y);
  // bale
  d.poly(rrp(-38, -18, 76, 54, 8), Y);
  d.hl(-22, -10, 12, 3.5, W, 0.55);
  // straw texture
  for (const [x, y] of [[-30, -6], [-18, 26], [24, -8], [30, 24], [-6, 30], [8, -12]]) d.det([x, y, x + 8, y + 2], YD, 2);
  // twine bands
  d.fill(rrp(-20, -18, 6, 54, 1), 0xc2562f);
  d.fill(rrp(14, -18, 6, 54, 1), 0xc2562f);
  d.det([-17, -16, -17, 34], 0xe88a5a, 1.2);
  d.det([17, -16, 17, 34], 0xe88a5a, 1.2);
  d.face(0, 8, 8, 3);
  d.blush(0, 14, 15, 3.6);
};

const windmill: Fn = (d) => {
  // ground
  d.e(0, 40, 36, 5, 0x7ccf5a);
  // tower
  d.poly([-17, 40, 17, 40, 10, -8, -10, -8], 0xfff0d8);
  d.det([-14, 24, 14, 24], 0xe3cfa8, 2);
  d.det([-11, 8, 11, 8], 0xe3cfa8, 2);
  d.hl(-8, 14, 2, 10, W, 0.8);
  // door
  d.poly(smooth([-6, 40, -6, 30, 0, 25, 6, 30, 6, 40], 3), 0xb06a3a);
  // window
  d.poly(rrp(-4, 8, 8, 9, 2), 0x8fd8ff);
  // cap
  d.poly(smooth([-14, -6, -10, -20, 0, -28, 10, -20, 14, -6], 5), 0xe8352f);
  d.hl(-5, -19, 4, 2, W, 0.6);
  // sails
  const hubX = 0, hubY = -12;
  for (let i = 0; i < 4; i++) {
    const a = 0.45 + (i * Math.PI) / 2;
    const arm = rot([hubX, hubY - 4, hubX, hubY - 38], a, hubX, hubY);
    d.path(arm, 0xa8723a, 3);
    const sail = rot([hubX + 2, hubY - 12, hubX + 12, hubY - 12, hubX + 12, hubY - 36, hubX + 2, hubY - 36], a, hubX, hubY);
    d.poly(sail, 0xfffaf0);
    d.det(rot([hubX + 7, hubY - 12, hubX + 7, hubY - 36], a, hubX, hubY), 0xd8cbb0, 1.6);
  }
  d.c(hubX, hubY, 5, 0xffd23f);
  d.dot(hubX - 1, hubY - 1, 1.6, W, 0.8);
  d.blush(0, 20, 8, 3);
};

const scarecrow: Fn = (d) => {
  const ST = 0xf0c24a;
  // pole
  d.line(0, -2, 0, 40, 0x8a5a2e, 5);
  // arms
  d.path([-36, 4, 0, 6, 36, 4], 0xc2562f, 8);
  for (const s of [-1, 1]) {
    d.poly([s * 34, 4, s * 44, -2, s * 42, 4, s * 46, 8, s * 40, 9], ST);
  }
  // body with patches
  d.poly(rrp(-15, 6, 30, 32, 6), 0x3f8fd8);
  d.fill(rrp(-10, 14, 9, 9, 1.5), 0xe8352f);
  d.det([-10, 18.5, -1, 18.5], 0xffd0c8, 1.2);
  d.fill(rrp(2, 26, 9, 8, 1.5), 0xffd23f);
  d.dot(-4, 31, 1.4, 0xfff0c2);
  d.dot(-4, 8, 1.4, 0xfff0c2);
  // straw at the hem
  for (let i = -1; i <= 1; i++) d.det([i * 8, 38, i * 10, 44], ST, 3);
  // head
  d.c(0, -12, 15, 0xffd9b0);
  d.hl(-6, -20, 4, 2, W, 0.6);
  d.eyes(0, -13, 6, 2.8);
  d.smile(0, -7, 3.6, 2);
  d.blush(0, -8, 10, 2.8);
  // stitches
  d.dot(0, -9.5, 0.001, EYE);
  // hat
  d.e(0, -23, 26, 6, 0xe8c34a);
  d.poly(smooth([-14, -23, -12, -38, 0, -42, 12, -38, 14, -23], 5), 0xe8c34a);
  d.fill(rrp(-14, -29, 28, 5, 1.5), 0xc2562f);
  d.det([-22, -22, -14, -20], 0xc19a2a, 1.6);
  d.det([22, -22, 14, -20], 0xc19a2a, 1.6);
  d.hl(-6, -35, 4, 2, W, 0.5);
  d.poly([12, -24, 18, -26, 16, -20], 0xff6f8f);
};

const milkCan: Fn = (d) => {
  const M = 0xb9c4d2;
  // handles
  d.path(arcp(-17, -2, 9, Math.PI * 0.5, Math.PI * 1.5, 8), M, 3.6);
  d.path(arcp(17, -2, 9, -Math.PI * 0.5, Math.PI * 0.5, 8), M, 3.6);
  // body
  d.grp(() => {
    d.poly(smooth([-14, -22, 14, -22, 16, -10, 24, 12, 22, 38, -22, 38, -24, 12, -16, -10], 4), M);
  });
  d.poly(rrp(-12, -28, 24, 8, 3), 0xdfe6ee);
  // lid
  d.poly(smooth([-13, -28, -9, -37, 0, -40, 9, -37, 13, -28], 4), M);
  d.dot(0, -42, 3, 0xe8352f);
  // bands
  d.det([-17, -10, 17, -10], 0x8e9aab, 2.4);
  d.det([-23, 30, 23, 30], 0x8e9aab, 2.4);
  d.hl(-14, 8, 3, 14, W, 0.7);
  // label
  d.poly(ep(0, 14, 14, 11, 0), W);
  d.fill(smooth([0, 4, 5, 11, 4, 17, 0, 20, -4, 17, -5, 11], 4), 0x6fb8ff);
  d.hl(-1.5, 11, 1.4, 2.6, W, 0.9);
  d.eyes(0, 25, 7, 2.6);
  d.blush(0, 27.5, 12, 2.6);
  // milk splash
  d.grp(() => {
    d.c(-8, -44, 4, W);
    d.c(0, -48, 4.4, W);
    d.c(9, -44, 4, W);
  });
  d.dot(18, -34, 2.6, W);
  d.det(arcp(18, -34, 2.6, 0, 6.3, 8), INK, 1.2, true);
  d.dot(-18, -36, 2, W);
  d.det(arcp(-18, -36, 2, 0, 6.3, 8), INK, 1.2, true);
};

const puppy: Fn = (d) => {
  const B = 0xd89a5a, DB = 0x8a5230;
  // ears
  d.poly(smooth([-18, -22, -36, -26, -40, -2, -30, 12, -20, -6], 5), DB);
  d.poly(smooth([18, -22, 36, -26, 40, -2, 30, 12, 20, -6], 5), DB);
  // head
  d.e(0, -2, 30, 28, B);
  d.hl(-14, -20, 9, 3.5, W, 0.5);
  // eye patch
  d.fill(ep(-13, -8, 9, 9, 0), DB);
  // muzzle
  d.e(0, 12, 16, 12, 0xfff0d8);
  d.eyes(0, -8, 13, 3.8);
  d.poly(smooth([-5, 4, 5, 4, 5, 8, 0, 11, -5, 8], 3), 0x3a2a2a);
  d.hl(-1.5, 5.5, 1.6, 1, W, 0.8);
  d.det([0, 10, 0, 14], EYE, 1.8);
  d.det(arcp(-4, 14, 4, 0.2, Math.PI - 0.2, 6), EYE, 1.8);
  d.det(arcp(4, 14, 4, 0.2, Math.PI - 0.2, 6), EYE, 1.8);
  // tongue
  d.poly(smooth([-4, 18, 4, 18, 5, 28, 0, 32, -5, 28], 4), 0xff7f9a);
  d.det([0, 19, 0, 27], 0xd9506e, 1.6);
  d.blush(0, 6, 25, 4);
  // bone collar tag
  d.dot(0, 38, 0.001, W);
};

export const TRIP_FARM_ART: ArtRegistry = {
  'st:sheep': badge(0xe3f4d6, sheep),
  'st:horse': badge(0xfbe6cf, horse),
  'st:goose': badge(0xd9eefb, goose),
  'st:hay': badge(0xfdf1c8, hay),
  'st:windmill': badge(0xd6ecff, windmill),
  'st:scarecrow': badge(0xfde3d2, scarecrow),
  'st:milk_can': badge(0xe3ecf7, milkCan),
  'st:puppy': badge(0xf6e7d6, puppy),
};
