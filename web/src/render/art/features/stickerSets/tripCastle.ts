/** Album stickers: «Подорож» gifts for the 'castle' destination (ids from config/stickers.ts, trip: 'castle'). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, petal, rot, rrp, smooth, W, type Fn } from '../stickerKit';

const GOLD = 0xffd23f, GOLD_D = 0xe0a21c;

const sword: Fn = (d) => {
  const a = 0.7;
  const S = 1.18;
  const R = (p: number[]): number[] => rot(p.map((v) => v * S), a, 0, 0).map((v, i) => (i % 2 ? v + 4 : v - 2));
  const pt = (x: number, y: number): number[] => R([x, y]);
  // grip + pommel
  d.poly(R(rrp(-3.5, 0, 7, 18, 2)), 0x9a5b2a);
  const [px, py] = pt(0, 22);
  d.c(px, py, 5.5 * S, GOLD);
  // blade
  d.poly(R(smooth([-7, -4, -7, -30, 0, -44, 7, -30, 7, -4], 3)), 0xdfe9f5);
  d.fill(R([0, -6, 0, -40, 7, -30, 7, -4]), 0xb9c9de);
  d.hl(...(pt(-3.5, -22) as [number, number]), 2, 14, W, 0.8);
  d.det(R([0, -6, 0, -36]), 0x9fb2cc, 1.4);
  // guard
  d.poly(R(rrp(-18, -6, 36, 8, 4)), GOLD);
  d.hl(...(pt(-8, -3) as [number, number]), 5, 1.4, W, 0.7);
  const [gx, gy] = pt(0, -2);
  d.c(gx, gy, 4.4, 0xe5484d);
  d.sparkle(-28, -26, 8);
  d.sparkle(30, 26, 6);
  d.sparkle(-30, 18, 5, 0xfff3a8);
};

const flag: Fn = (d) => {
  // grass mound
  d.poly(smooth([-38, 40, -30, 28, -10, 24, 10, 26, 30, 30, 38, 40], 5), 0x7fcf62);
  d.hl(-18, 31, 8, 2, W, 0.45);
  // pole
  d.line(-16, 30, -16, -34, 0xf3ead2, 4);
  d.c(-16, -37, 4.5, GOLD);
  // pennant (swallow tail)
  d.poly(smooth([-14, -30, 4, -33, 22, -29, 38, -31, 28, -17, 38, -3, 20, -5, 2, -1, -14, -4], 3), 0xe5484d);
  d.det([-12, -29, 4, -31, 22, -27], 0xff8a8f, 2.4);
  d.star(0, -17, 6, GOLD);
  d.eyes(14, -19, 3.6, 1.8);
  d.smile(14, -16.5, 2.6, 1.6);
  d.blush(14, -14.5, 6.5, 1.6);
  d.sparkle(32, 14, 7);
  d.sparkle(-32, -10, 5);
};

const helmet: Fn = (d) => {
  const steel = 0xb8c7dc, steelL = 0xdfe9f5;
  // plume
  d.poly(smooth([-2, -22, -10, -34, 0, -43, 16, -41, 30, -30, 24, -34, 18, -24, 10, -20], 4), 0xe5484d);
  d.hl(10, -35, 8, 2.2, W, 0.5);
  // helmet shell
  d.grp(() => {
    d.poly([...arcp(0, 0, 27, Math.PI, Math.PI * 2, 14), 27, 22, 20, 33, -20, 33, -27, 22], steel);
  });
  d.fill([-27, 4, 27, 4, 27, 22, 20, 33, -20, 33, -27, 22], 0xa3b3ca);
  d.hl(-14, -12, 4, 10, W, 0.6);
  // crest band
  d.poly(rrp(-3.5, -27, 7, 26, 2), GOLD);
  // visor
  d.poly(smooth([-21, -2, 21, -2, 21, 14, -21, 14], 3), 0x39446b);
  d.line(-18, 4, 18, 4, 0x5a6aa0, 1.2);
  d.eyes(0, 6, 8, 2.8);
  d.smile(0, 9, 3.4, 1.8);
  // nose guard + rivets
  d.poly(rrp(-3, -4, 6, 20, 2), steelL);
  d.dot(-23, 22, 1.6, GOLD_D);
  d.dot(23, 22, 1.6, GOLD_D);
  d.blush(0, 22, 13, 2.8);
  d.sparkle(-33, -26, 6);
};

const carriage: Fn = (d) => {
  const pump = 0xff9a2e;
  // pole + horse-bar
  d.line(22, 18, 40, 22, 0x9a5b2a, 4);
  // far wheel
  d.c(-16, 27, 11, 0xffd23f);
  // body
  d.grp(() => {
    d.e(0, 4, 29, 22, pump);
  });
  d.fill(smooth([-8, -16, -12, 4, -8, 24, -2, 25, -5, 4, -2, -17], 3), 0xff8a1f);
  d.fill(smooth([8, -16, 12, 4, 8, 24, 2, 25, 5, 4, 2, -17], 3), 0xff8a1f);
  d.hl(-18, -8, 4, 7, W, 0.5);
  // window w/ face
  d.poly(smooth([-10, -6, 10, -6, 10, 10, -10, 10], 3), 0xc9ecff);
  d.hl(-5, -2, 2, 4, W, 0.8);
  d.eyes(0, 1, 4, 1.8);
  d.smile(0, 3, 2.6, 1.5);
  d.blush(0, 5.5, 8, 1.7);
  // stem / crown on top
  d.poly([-5, -16, -3, -24, 0, -20, 3, -24, 5, -16], 0x4fb85a);
  d.poly([-9, -26, -7, -34, -3, -29, 0, -36, 3, -29, 7, -34, 9, -26], GOLD);
  d.dot(0, -36, 1.8, 0xe5484d);
  // front wheel
  d.c(18, 28, 12, 0xffd23f);
  d.c(18, 28, 4, 0xe5484d);
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 4;
    d.det([18 - Math.cos(t) * 11, 28 - Math.sin(t) * 11, 18 + Math.cos(t) * 11, 28 + Math.sin(t) * 11], INK, 1.6);
  }
  d.dot(18, 28, 3, 0xe5484d);
  d.sparkle(-34, -22, 6);
  d.sparkle(34, -10, 5);
};

const chest: Fn = (d) => {
  const wood = 0xb5703a, woodD = 0x8a4f26;
  // open lid (back)
  d.poly(smooth([-28, -4, -26, -26, -14, -36, 14, -36, 26, -26, 28, -4], 3), woodD);
  d.det([-22, -8, -20, -24, -10, -31, 10, -31], 0xd89a5c, 2);
  // coins + gems heap
  d.e(0, -4, 25, 11, GOLD);
  d.c(-14, -12, 6, GOLD);
  d.c(2, -17, 6.5, GOLD);
  d.c(15, -11, 6, GOLD);
  d.det([-14, -12, -14, -12], GOLD_D, 2);
  d.hl(-16, -14, 2, 2, W, 0.8);
  d.hl(0, -19, 2.6, 2.6, W, 0.8);
  d.poly([-4, -8, 0, -14, 4, -8, 0, -4], 0xff5c8a);
  d.poly([14, -12, 18, -17, 22, -12, 18, -8], 0x4fd0ff);
  d.poly([-24, -6, -20, -11, -16, -6, -20, -2], 0x6fe07a);
  // body
  d.poly(rrp(-30, -4, 60, 38, 6), wood);
  d.fill([-30, 12, 30, 12, 30, 15, -30, 15], woodD);
  d.hl(-18, 4, 9, 2, W, 0.4);
  // iron bands
  d.poly(rrp(-22, -4, 7, 38, 2), 0xd9a02a);
  d.poly(rrp(15, -4, 7, 38, 2), 0xd9a02a);
  // lock
  d.poly(rrp(-6, 10, 12, 12, 3), GOLD);
  d.dot(0, 15, 2, INK);
  d.eyes(0, 25, 4, 1.6);
  d.sparkle(-34, -30, 7);
  d.sparkle(34, -22, 6);
  d.sparkle(30, 6, 4);
};

const throne: Fn = (d) => {
  const red = 0xe5484d;
  // legs
  d.poly(rrp(-24, 28, 8, 12, 3), GOLD);
  d.poly(rrp(16, 28, 8, 12, 3), GOLD);
  // back
  d.poly(smooth([-22, 26, -26, -10, -20, -30, -8, -30, 0, -40, 8, -30, 20, -30, 26, -10, 22, 26], 3), GOLD);
  d.hl(-18, -12, 2.6, 12, W, 0.55);
  d.poly(smooth([-15, 18, -17, -8, -11, -22, 0, -26, 11, -22, 17, -8, 15, 18], 3), 0xc23a56);
  d.star(0, -33, 4, 0xe5484d);
  // face on back cushion
  d.eyes(0, -6, 6, 2.6);
  d.smile(0, -3, 4, 2);
  d.blush(0, -1, 11, 2.6);
  // arms
  d.poly(rrp(-32, 8, 12, 22, 5), GOLD_D);
  d.poly(rrp(20, 8, 12, 22, 5), GOLD_D);
  d.hl(-28, 14, 1.6, 5, W, 0.5);
  d.hl(24, 14, 1.6, 5, W, 0.5);
  // seat cushion
  d.poly(smooth([-22, 18, 22, 18, 24, 28, 0, 31, -24, 28], 3), red);
  d.hl(-10, 21, 8, 1.8, W, 0.55);
  d.dot(-22, 32, 2, GOLD);
  d.dot(22, 32, 2, GOLD);
  d.sparkle(-36, -28, 6);
  d.sparkle(35, -22, 5);
};

const trumpet: Fn = (d) => {
  const a = -0.5;
  const T = (x: number, y: number): number[] => rot([x, y], a);
  // banner hanging
  d.line(-4, 6, -4, 10, INK, 1.6);
  d.poly([-17, 9, 9, 9, 9, 32, -4, 26, -17, 32], 0xe5484d);
  d.det([-15, 12, 7, 12], 0xff8a8f, 1.6);
  d.star(-4, 18, 5, GOLD);
  // long tube (straight) rotated
  d.path(rot([-36, 0, 12, 0], a), GOLD, 7);
  d.det(rot([-34, -1.5, 10, -1.5], a), 0xfff3a8, 1.6);
  // mouthpiece
  const m = T(-38, 0);
  d.c(m[0], m[1], 4.5, GOLD_D);
  // bell
  d.poly(rot(smooth([8, -4, 22, -18, 32, -20, 32, 22, 22, 20, 8, 4], 3), a), GOLD);
  d.poly(rot(ep(32, 1, 4.5, 20, 0, 16), a), 0x9a5b2a);
  d.hl(...(T(20, -12) as [number, number]), 6, 1.6, W, 0.7);
  // rings
  const r1 = T(-16, 0), r2 = T(2, 0);
  d.c(r1[0], r1[1], 4.2, 0xe5484d);
  d.c(r2[0], r2[1], 4.2, 0xe5484d);
  // face on bell side
  const fc = T(21, 0);
  d.eyes(fc[0], fc[1] - 1, 5, 2.2);
  d.smile(fc[0], fc[1] + 3, 3.4, 1.8);
  // sound notes
  d.sparkle(34, -22, 7);
  d.sparkle(24, -34, 5);
  d.sparkle(-30, 24, 5);
};

const mirror: Fn = (d) => {
  // handle
  d.grp(() => {
    d.poly(smooth([-4, 18, 4, 18, 5, 38, 0, 42, -5, 38], 3), GOLD);
  });
  d.hl(-1.5, 30, 1.2, 6, W, 0.6);
  d.c(0, 40, 3, 0xe5484d);
  // frame + glass
  d.e(0, -6, 27, 29, GOLD);
  d.dot(-22, -26, 3.4, 0xff5c8a);
  d.dot(22, -26, 3.4, 0xff5c8a);
  d.dot(0, -36, 3.4, 0x4fd0ff);
  d.dot(0, 24, 3.4, 0x6fe07a);
  d.e(0, -6, 21, 23, 0xc9f0ff);
  d.fill(ep(0, 2, 16, 16, 0, 20), 0xaee3fa);
  d.hl(-9, -18, 3, 8, W, 0.85);
  d.hl(-12, -8, 1.8, 2.4, W, 0.85);
  // little face in the glass
  d.eyes(0, -4, 7, 2.8);
  d.smile(0, 1, 4.5, 2);
  d.blush(0, 4, 12, 3);
  d.sparkle(-34, -30, 9);
  d.sparkle(34, -4, 7);
  d.sparkle(30, 30, 5);
};

export const TRIP_CASTLE_ART: ArtRegistry = {
  'st:sword': badge(0xe3ecff, sword),
  'st:flag': badge(0xdcf3ff, flag),
  'st:helmet': badge(0xe8ebf7, helmet),
  'st:carriage': badge(0xffe9cf, carriage),
  'st:chest': badge(0xfff0c8, chest),
  'st:throne': badge(0xf6e1f5, throne),
  'st:trumpet': badge(0xfff6cf, trumpet),
  'st:mirror': badge(0xe2f7f4, mirror),
};

void petal;
void W;
