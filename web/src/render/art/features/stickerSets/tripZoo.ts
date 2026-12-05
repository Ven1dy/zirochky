/** Album stickers: «Подорож» gifts for the 'zoo' destination (ids from config/stickers.ts, trip: 'zoo'). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import { TAU } from '../../../../core/math';
import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, smooth, W, type Fn } from '../stickerKit';

const NOSE = 0x3b2a2a;

const lionCub: Fn = (d) => {
  d.grp(() => {
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12;
      d.c(Math.cos(a) * 28, Math.sin(a) * 28 + 2, 11, 0xc8741e);
    }
  });
  d.c(0, 2, 30, 0xe08a2a);
  d.c(-21, -22, 7, 0xffc65a);
  d.c(21, -22, 7, 0xffc65a);
  d.c(-21, -22, 3.5, 0xffa5b4);
  d.c(21, -22, 3.5, 0xffa5b4);
  d.c(0, 4, 24, 0xffc65a);
  d.hl(-10, -12, 7, 3, W, 0.6);
  d.e(0, 15, 11, 8, 0xfff0cf);
  d.eyes(0, -3, 10, 3.4);
  d.poly(smooth([-5, 6, 5, 6, 0, 12], 4), NOSE);
  d.det([0, 12, 0, 16], INK, 1.6);
  d.det(arcp(-4, 16, 4, 0.2, Math.PI - 0.2, 8), INK, 1.8);
  d.det(arcp(4, 16, 4, 0.2, Math.PI - 0.2, 8), INK, 1.8);
  d.blush(0, 10, 18, 3.4);
};

const giraffe: Fn = (d) => {
  // neck
  d.poly(smooth([-14, 44, -12, 14, 12, 14, 14, 44], 4), 0xffcf4a);
  d.c(-5, 30, 3.5, 0xc47a2a);
  d.c(6, 38, 3, 0xc47a2a);
  d.c(5, 22, 2.6, 0xc47a2a);
  // horns
  d.line(-9, -22, -11, -36, 0xc47a2a, 3);
  d.line(9, -22, 11, -36, 0xc47a2a, 3);
  d.c(-11, -37, 4, 0xc47a2a);
  d.c(11, -37, 4, 0xc47a2a);
  // ears
  d.e(-22, -14, 8, 4.5, 0xffcf4a);
  d.e(22, -14, 8, 4.5, 0xffcf4a);
  d.e(-22, -14, 4, 2, 0xffa5b4);
  d.e(22, -14, 4, 2, 0xffa5b4);
  // head
  d.e(0, -6, 19, 17, 0xffcf4a);
  d.c(-10, -17, 3, 0xc47a2a);
  d.c(12, -15, 2.4, 0xc47a2a);
  d.hl(-8, -15, 5, 2.4, W, 0.6);
  // muzzle
  d.e(0, 6, 13, 9, 0xfff0cf);
  d.eyes(0, -6, 9, 3);
  d.dot(-4, 5, 1.6, NOSE);
  d.dot(4, 5, 1.6, NOSE);
  d.smile(0, 7, 3.4, 1.8);
  d.blush(0, 2, 15, 3);
};

const elephant: Fn = (d) => {
  d.c(-27, -4, 17, 0x9fb4cc);
  d.c(27, -4, 17, 0x9fb4cc);
  d.c(-27, -4, 10, 0xffb7c5);
  d.c(27, -4, 10, 0xffb7c5);
  // trunk
  d.path([0, 8, 0, 26, 8, 36, 16, 32], 0xb4c7dc, 12);
  d.det([-3, 18, 3, 18], 0x8499b2, 1.6);
  d.det([-2, 25, 4, 26], 0x8499b2, 1.6);
  d.c(0, -6, 25, 0xb4c7dc);
  d.hl(-10, -17, 8, 3.5, W, 0.55);
  d.eyes(0, -6, 11, 3.2);
  d.blush(0, 4, 18, 3.4);
  d.poly(smooth([-8, 8, -4, 14, -10, 18], 3), W);
  d.poly(smooth([8, 8, 4, 14, 10, 18], 3), W);
  d.path([0, 8, 0, 26, 8, 36, 16, 32], 0xb4c7dc, 12);
  d.det([-3, 18, 3, 18], 0x8499b2, 1.6);
  d.det([-2, 25, 4, 26], 0x8499b2, 1.6);
};

const zebra: Fn = (d) => {
  d.poly(smooth([-24, -10, -24, -36, -8, -26], 4), 0x2b2433);
  d.poly(smooth([24, -10, 24, -36, 8, -26], 4), 0x2b2433);
  d.poly(smooth([-8, -26, 0, -42, 8, -26], 4), 0x2b2433);
  d.poly(smooth([-24, -22, 24, -22, 26, 12, 21, 36, -21, 36, -26, 12], 6), W);
  d.fill(smooth([-22, -22, -22, -32, -12, -24], 3), 0xffa5b4);
  const dark = 0x2b2433;
  // side stripes
  for (const s of [-1, 1]) {
    d.fill([s * 25, -14, s * 13, -12, s * 25, -6], dark);
    d.fill([s * 25, -2, s * 12, 1, s * 25, 7], dark);
    d.fill([s * 24, 12, s * 14, 14, s * 22, 20], dark);
  }
  // forehead stripes
  d.fill(smooth([-3, -22, 3, -22, 2, -10, -2, -10], 3), dark);
  d.fill(smooth([-14, -20, -8, -21, -7, -14, -12, -13], 3), dark);
  d.fill(smooth([14, -20, 8, -21, 7, -14, 12, -13], 3), dark);
  d.hl(-14, -14, 4, 2, W, 0.8);
  d.e(0, 22, 15, 11, 0x9a96ae);
  d.dot(-5, 20, 2, dark);
  d.dot(5, 20, 2, dark);
  d.eyes(0, -3, 11, 3.6);
  d.smile(0, 26, 3.4, 1.8);
  d.blush(0, 10, 19, 3);
};

const monkey: Fn = (d) => {
  d.c(-28, -2, 10, 0x8a5a3a);
  d.c(28, -2, 10, 0x8a5a3a);
  d.c(-28, -2, 5.5, 0xffc9a0);
  d.c(28, -2, 5.5, 0xffc9a0);
  d.c(0, -2, 27, 0x8a5a3a);
  d.hl(-12, -20, 8, 3, W, 0.4);
  d.fill(smooth([-18, -4, -9, -12, 0, -6, 9, -12, 18, -4, 16, 10, 8, 22, 0, 24, -8, 22, -16, 10], 6), 0xffdcb4);
  d.det(smooth([-18, -4, -9, -12, 0, -6, 9, -12, 18, -4, 16, 10, 8, 22, 0, 24, -8, 22, -16, 10], 6), 0xd9a574, 1, true);
  d.eyes(0, -3, 8, 3.2);
  d.dot(-2, 8, 1.4, NOSE);
  d.dot(2, 8, 1.4, NOSE);
  d.smile(0, 11, 5, 2);
  d.blush(0, 8, 14, 3);
};

const panda: Fn = (d) => {
  d.c(-22, -22, 10, 0x2b2433);
  d.c(22, -22, 10, 0x2b2433);
  d.c(0, 2, 33, W);
  d.hl(-12, -16, 8, 3, 0xffffff, 0.9);
  d.dot(-13, -2, 0, 0);
  d.fill(ep(-13, -1, 8, 10, 0.5), 0x2b2433);
  d.fill(ep(13, -1, 8, 10, -0.5), 0x2b2433);
  d.eye(-13, -2, 3.4);
  d.eye(13, -2, 3.4);
  d.dot(-14.5, -3.5, 1.2, W);
  d.e(0, 12, 6, 4.5, W);
  d.poly(smooth([-3.5, 9, 3.5, 9, 0, 13], 4), NOSE);
  d.smile(0, 14, 4, 1.8);
  d.blush(0, 12, 22, 3.4);
};

const penguin: Fn = (d) => {
  d.e(-9, 40, 8, 4, 0xffa43a);
  d.e(9, 40, 8, 4, 0xffa43a);
  d.e(-26, 10, 6, 15, 0x2e3a5c);
  d.e(26, 10, 6, 15, 0x2e3a5c);
  d.e(0, 8, 24, 33, 0x2e3a5c);
  d.fill(smooth([0, -8, 14, -2, 18, 14, 12, 34, 0, 38, -12, 34, -18, 14, -14, -2], 6), W);
  d.hl(-12, -14, 6, 3, W, 0.35);
  d.eyes(0, -7, 8, 3.2);
  d.poly(smooth([-6, -2, 6, -2, 0, 8], 4), 0xffa43a);
  d.blush(0, 0, 14, 3);
  d.dot(0, 20, 2, 0xd8dff0);
};

const flamingo: Fn = (d) => {
  d.line(-2, 22, -2, 42, 0xff7fa6, 2.8);
  d.line(-2, 42, 7, 42, 0xff7fa6, 2.8);
  d.grp(() => {
    d.e(-2, 16, 24, 14, 0xff8fb2);
    d.path([10, 12, 22, 2, 8, -14, 14, -26], 0xff8fb2, 9);
    d.c(14, -28, 12, 0xff8fb2);
  });
  d.poly(smooth([-10, 16, 10, 12, 22, 16, 6, 26, -12, 24], 5), 0xff6f9a);
  d.hl(-12, 8, 7, 3, W, 0.55);
  d.poly(smooth([22, -34, 40, -26, 34, -16, 24, -20], 4), 0xfff0cf);
  d.poly(smooth([31, -30, 40, -26, 34, -16, 28, -20], 4), 0x2b2433);
  d.eye(13, -31, 3.4);
  d.blush(20, -23, 0, 3);
  d.hl(9, -38, 4, 2, W, 0.6);
};

export const TRIP_ZOO_ART: ArtRegistry = {
  'st:lion_cub': badge(0xfff0cf, lionCub),
  'st:giraffe': badge(0xfff4cc, giraffe),
  'st:elephant': badge(0xdcecfa, elephant),
  'st:zebra': badge(0xe7e4f6, zebra),
  'st:monkey': badge(0xffe6d0, monkey),
  'st:panda': badge(0xdff3dc, panda),
  'st:penguin': badge(0xd9f0ff, penguin),
  'st:flamingo': badge(0xffe4ee, flamingo),
};
