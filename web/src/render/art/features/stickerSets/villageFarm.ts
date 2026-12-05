/** Album stickers: Village, Farm (ids from config/stickers.ts). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import { TAU } from '../../../../core/math';
import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, petal, rrp, smooth, W, type Fn } from '../stickerKit';

const kitten: Fn = (d) => {
  d.path([22, 34, 40, 28, 42, 10], 0xf2a24a, 8);
  d.det([40, 24, 42, 14], 0xfff0d2, 3);
  d.e(0, 26, 22, 17, 0xf2a24a);
  d.e(0, 28, 11, 11, 0xfff0d2);
  d.grp(() => {
    d.poly([-30, -8, -32, -38, -10, -24], 0xf2a24a);
    d.poly([30, -8, 32, -38, 10, -24], 0xf2a24a);
  });
  d.poly([-27, -14, -28, -31, -15, -23], 0xffb3c1);
  d.poly([27, -14, 28, -31, 15, -23], 0xffb3c1);
  d.e(0, -6, 31, 25, 0xf2a24a);
  d.e(0, 2, 15, 11, 0xfff0d2);
  for (const s of [-1, 1]) {
    d.det([s * 4, -28, s * 4, -20], 0xc9701f, 2.4);
    d.det([s * 12, -26, s * 11, -19], 0xc9701f, 2.4);
    d.det([s * 29, -4, s * 22, -3], 0xc9701f, 2.2);
    d.det([s * 29, 2, s * 22, 0], 0xc9701f, 2.2);
  }
  d.hl(-14, -22, 8, 3.5, W, 0.5);
  d.eyes(0, -8, 12, 3.8);
  d.poly([-3.5, -1, 3.5, -1, 0, 3.5], 0xff7f9a);
  d.det([0, 3.5, 0, 6], EYE_INK, 1.6);
  d.det(arcp(-3, 6, 3.4, 0.2, Math.PI - 0.2, 6), EYE_INK, 1.8);
  d.det(arcp(3, 6, 3.4, 0.2, Math.PI - 0.2, 6), EYE_INK, 1.8);
  d.blush(0, 0, 19, 4);
};
const EYE_INK = 0x3b2a2a;

const bread: Fn = (d) => {
  // rushnyk towel with embroidery
  d.poly(rrp(-42, 10, 84, 30, 4), 0xfff8ea);
  d.fill(rrp(-40, 15, 80, 4, 1), 0xe0303a);
  d.fill(rrp(-40, 31, 80, 4, 1), 0xe0303a);
  for (let i = 0; i < 8; i++) {
    const x = -34 + i * 9.7;
    d.poly([x, 23, x + 3.5, 20, x + 7, 23, x + 3.5, 26], 0x2a2a2a);
    d.dot(x + 3.5, 23, 1.3, 0xe0303a);
  }
  // loaf
  d.e(0, -2, 36, 28, 0xe8a64a);
  d.e(0, -4, 31, 22, 0xf5bf64);
  d.hl(-14, -18, 12, 4, W, 0.5);
  // scoring cuts
  for (const x of [-16, 0, 16]) d.det([x - 6, -12, x + 6, -2], 0xb8742a, 3);
  d.det([-14, 8, 14, 8], 0xd8903a, 2);
  // little wheat grains
  d.dot(-24, 4, 1.8, 0xfff0c2, 0.8);
  d.dot(24, 4, 1.8, 0xfff0c2, 0.8);
  d.dot(0, 12, 1.8, 0xfff0c2, 0.8);
  d.face(0, 8, 8, 2.6);
  d.blush(0, 14, 15, 3.2);
};

const hut: Fn = (d) => {
  // ground + flowers
  d.e(0, 38, 40, 5, 0x7ccf5a);
  // walls
  d.poly([-30, -4, 30, -4, 30, 36, -30, 36], 0xfffaf0);
  d.det([-30, 30, 30, 30], 0xe9ddc8, 2);
  // door
  d.poly(smooth(arcp(14, 18, 7, Math.PI, Math.PI * 2, 5).concat([21, 36, 7, 36]), 1), 0xb06a3a);
  d.dot(18, 26, 1.5, 0xffd23f);
  // window with shutters
  d.poly([-22, 6, -2, 6, -2, 24, -22, 24], 0x8fd8ff);
  d.det([-12, 6, -12, 24], INK, 1.8);
  d.det([-22, 15, -2, 15], INK, 1.8);
  d.poly([-28, 6, -22, 6, -22, 24, -28, 24], 0x3b9be0);
  d.poly([-2, 6, 4, 6, 4, 24, -2, 24], 0x3b9be0);
  d.hl(-18, 10, 2.5, 2, W, 0.8);
  // thatched roof
  d.poly(smooth([-42, -2, -30, -14, -16, -30, 0, -40, 16, -30, 30, -14, 42, -2, 36, 2, 0, -2, -36, 2], 4), 0xe8c34a);
  for (let i = -3; i <= 3; i++) d.det([i * 9 - 2, -22 + Math.abs(i) * 3, i * 10 - 3, -3], 0xc19a2a, 1.8);
  d.det([-32, -4, 32, -4], 0xc19a2a, 2);
  d.hl(-10, -26, 8, 3, W, 0.45);
  // chimney heart + sunflower
  d.dot(0, -16, 4, 0xff4b5c);
  d.dot(0, -16, 1.6, W, 0.7);
  d.dot(-36, 30, 3, 0xff6f8f);
  d.dot(-36, 30, 1.2, 0xffd23f);
  d.dot(36, 30, 3, 0xffd23f);
  d.dot(36, 30, 1.2, 0xe08a20);
};

const stork: Fn = (d) => {
  const T = (a: number[]): number[] => a.map((v, i) => (i % 2 ? v * 0.9 + 6 : v * 0.9 - 6));
  const R = 0xe8352f, K = 0x2a2a3a;
  d.path(T([2, 12, 2, 40, 12, 40]), R, 3.4);
  d.path(T([-8, 12, -12, 28, -3, 31]), R, 3.4);
  d.poly(T([-26, 4, -46, 20, -28, 17, -22, 14]), K);
  d.grp(() => {
    d.poly(T(smooth([-28, 0, -16, -8, 4, -10, 18, -20, 20, -36, 28, -40, 36, -32, 30, -24, 30, -12, 22, 8, 4, 18, -18, 14], 5)), W);
  });
  d.poly(T(smooth([-24, -2, -6, -10, 12, -2, 6, 10, -14, 14], 5)), 0xfdfdfd);
  d.poly(T([-22, 8, -4, 12, 10, 4, 4, 14, -16, 18]), K);
  d.hl(...(T([-6, -6]) as [number, number]), 7, 2.5, 0xdfe9f2, 0.9);
  d.poly(T([34, -34, 56, -29, 34, -25]), R);
  d.eye(...(T([30, -33]) as [number, number]), 3);
  d.dot(...(T([29, -26]) as [number, number]), 3, 0xff6f8f, 0.45);
};

const pysanka: Fn = (d) => {
  const R = 0xe0303a, Y = 0xffd23f, B = 0x2f7fd8, G = 0x3fae5a, K = 0x2a2a2a;
  const egg = smooth([0, -42, 20, -30, 30, -6, 26, 20, 12, 38, 0, 42, -12, 38, -26, 20, -30, -6, -20, -30], 6);
  d.poly(egg, 0xfff3d6);
  // bands (clipped by hand to egg width)
  const w = (y: number): number => 30 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 0) / 43, 2))) + 1;
  const band = (y0: number, y1: number, col: number): void => {
    const pts: number[] = [];
    for (let i = 0; i <= 8; i++) { const y = y0 + ((y1 - y0) * i) / 8; pts.push(w(y) * 0.96, y); }
    for (let i = 8; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / 8; pts.push(-w(y) * 0.96, y); }
    d.fill(pts, col);
  };
  band(-34, -22, R);
  band(-10, 10, B);
  band(22, 34, R);
  band(-22, -19, K);
  band(-13, -10, Y);
  band(10, 13, Y);
  band(19, 22, K);
  // zigzag in middle band
  const zz: number[] = [];
  for (let i = 0; i <= 8; i++) zz.push(-27 + i * 6.75, i % 2 ? 4 : -4);
  d.det(zz, Y, 2.2);
  // central star
  d.fill([0, -9, 2.6, -3, 9, -3, 4, 1, 6, 8, 0, 4, -6, 8, -4, 1, -9, -3, -2.6, -3], Y);
  d.dot(0, -1, 1.6, R);
  // top & bottom petals
  for (let i = -1; i <= 1; i++) {
    d.dot(i * 9, -28, 2.2, Y);
    d.dot(i * 9, 28, 2.2, Y);
  }
  d.fill([0, -41, 5, -35, 0, -30, -5, -35], G);
  d.fill([0, 40, 5, 35, 0, 31, -5, 35], G);
  // outline again over bands
  d.det(egg, INK, 2.4, true);
  d.hl(-16, -14, 3, 8, W, 0.65);
  d.sparkle(30, -30, 6);
};

const piglet: Fn = (d) => {
  d.poly([-32, -6, -36, -34, -12, -26], 0xff9fb8);
  d.poly([32, -6, 36, -34, 12, -26], 0xff9fb8);
  d.poly([-29, -12, -30, -27, -17, -23], 0xf06a8f);
  d.poly([29, -12, 30, -27, 17, -23], 0xf06a8f);
  d.e(0, 0, 38, 34, 0xffb3c8);
  d.hl(-18, -20, 11, 5, W, 0.5);
  d.eyes(0, -10, 16, 3.6);
  d.blush(0, -2, 24, 5);
  d.e(0, 10, 17, 13, 0xff8fae);
  d.e(-6, 10, 3.2, 4.8, 0xc2476b);
  d.e(6, 10, 3.2, 4.8, 0xc2476b);
  d.det(arcp(0, 19, 6, 0.4, Math.PI - 0.4, 8), EYE_INK, 2);
};

const cow: Fn = (d) => {
  // horns
  d.poly([-18, -22, -30, -40, -26, -22], 0xfff0c8);
  d.poly([18, -22, 30, -40, 26, -22], 0xfff0c8);
  // ears
  d.poly(ep(-34, -14, 12, 7, 0.4), 0xf5f5f5);
  d.poly(ep(34, -14, 12, 7, -0.4), 0xf5f5f5);
  d.poly(ep(-33, -14, 7, 3.5, 0.4), 0xffb3c1);
  d.poly(ep(33, -14, 7, 3.5, -0.4), 0xffb3c1);
  // head
  d.poly(smooth([-26, -26, 0, -30, 26, -26, 28, -4, 22, 20, 0, 30, -22, 20, -28, -4], 6), 0xfafafa);
  // black patch
  d.fill(smooth([8, -28, 24, -24, 26, -8, 16, -4, 10, -14], 5), 0x3a3a48);
  d.fill(smooth([-26, -4, -20, -8, -14, 0, -20, 6], 4), 0x3a3a48);
  d.hl(-12, -22, 8, 3.5, W, 0.7);
  d.eyes(0, -10, 14, 3.4);
  // muzzle
  d.e(0, 16, 22, 15, 0xffb3c1);
  d.e(-8, 15, 3, 4.5, 0xc2476b);
  d.e(8, 15, 3, 4.5, 0xc2476b);
  d.det(arcp(0, 20, 5, 0.4, Math.PI - 0.4, 8), EYE_INK, 2);
  d.blush(0, 2, 22, 4);
  // tuft
  d.poly(smooth([-6, -28, 0, -38, 6, -28, 0, -26], 4), 0xc9701f);
};

const tractor: Fn = (d) => {
  const R = 0xe8352f;
  // exhaust
  d.poly([-24, -22, -18, -22, -18, -34, -24, -34], 0x555a66);
  d.dot(-24, -38, 4, W, 0.8);
  d.dot(-30, -43, 3, W, 0.6);
  // cab
  d.poly(rrp(2, -30, 32, 36, 5), R);
  d.poly(rrp(7, -25, 22, 18, 3), 0x9fe0ff);
  d.hl(12, -21, 3, 6, W, 0.7);
  d.line(0, -32, 36, -32, 0x2f5fa8, 5);
  // hood
  d.poly(rrp(-40, -14, 44, 24, 6), R);
  d.det([-34, -4, -6, -4], 0xb01f1a, 2);
  d.det([-34, 2, -6, 2], 0xb01f1a, 2);
  d.dot(-39, -3, 3.4, 0xffe27a);
  // big rear wheel
  d.c(20, 18, 22, 0x33343c);
  d.c(20, 18, 11, 0xffd23f);
  d.dot(20, 18, 3.4, 0x33343c);
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8;
    d.dot(20 + Math.cos(a) * 18, 18 + Math.sin(a) * 18, 2, 0x5a5c68);
  }
  // front wheel
  d.c(-26, 26, 13, 0x33343c);
  d.c(-26, 26, 6.5, 0xffd23f);
  d.dot(-26, 26, 2, 0x33343c);
  d.hl(8, 8, 4, 2, W, 0.4);
  d.det([-38, 4, -8, 4], R, 0.1);
  // smile on hood
  d.eyes(-20, -8, 7, 2.8);
  d.smile(-20, -4, 4.5, 2);
};

const chick: Fn = (d) => {
  d.e(0, 32, 30, 8, 0x5fa0d8);
  d.grp(() => {
    d.e(0, 4, 32, 30, 0xffd84a);
  });
  d.hl(-14, -16, 10, 5, W, 0.55);
  // tuft
  d.path([-2, -26, -4, -38], 0xffd84a, 4);
  d.path([4, -26, 8, -36], 0xffd84a, 4);
  // wings
  d.poly(ep(-30, 6, 8, 13, 0.3), 0xffc21f);
  d.poly(ep(30, 6, 8, 13, -0.3), 0xffc21f);
  d.eyes(0, -6, 12, 3.8);
  d.poly([-6, 2, 6, 2, 0, 10], 0xff8a3d);
  d.blush(0, 4, 20, 4);
  // egg shell bottom
  const shell: number[] = [-34, 18];
  for (let i = 0; i <= 6; i++) shell.push(-34 + i * (68 / 6), i % 2 ? 26 : 16);
  shell.push(34, 18);
  d.poly([...shell.slice(2), 28, 40, 0, 44, -28, 40, -34, 18], 0xfff8ea);
  d.det([-20, 34, -8, 36], 0xe2d6bd, 2);
  // feet
  d.line(-8, 26, -8, 30, 0xff8a3d, 2.4);
  d.line(8, 26, 8, 30, 0xff8a3d, 2.4);
};

const pumpkin: Fn = (d) => {
  // stem + leaf + curl
  d.poly([-5, -22, 5, -22, 8, -38, -2, -38], 0x5aa83a);
  d.poly(petal(8, -30, 1.1, 18, 7), 0x6fc46a);
  d.path([-4, -32, -14, -38, -22, -32, -16, -28], 0x4a9a3a, 2.2);
  d.grp(() => {
    d.e(-22, 4, 17, 28, 0xff8a1f);
    d.e(22, 4, 17, 28, 0xff8a1f);
    d.e(0, 4, 18, 31, 0xff9c33);
  });
  d.det(arcp(0, 4, 18, -2.2, -0.9, 6), 0xd96a10, 2);
  d.det([-14, -20, -9, 4, -14, 28], 0xe0700f, 2, false);
  d.det([14, -20, 9, 4, 14, 28], 0xe0700f, 2, false);
  d.hl(-26, -6, 4, 12, W, 0.45);
  d.hl(-26, -6, 4, 12, W, 0.0);
  d.face(0, 2, 11, 3.4);
  d.blush(0, 10, 20, 4.2);
};

export const VILLAGE_FARM_ART: ArtRegistry = {
  'st:kitten': badge(0xfff0d9, kitten),
  'st:bread': badge(0xffeccf, bread),
  'st:hut': badge(0xd9f0ff, hut),
  'st:stork': badge(0xe3f4ff, stork),
  'st:pysanka': badge(0xe6f7e0, pysanka),
  'st:piglet': badge(0xffe3ec, piglet),
  'st:cow': badge(0xe2f6dc, cow),
  'st:tractor': badge(0xfff4cc, tractor),
  'st:chick': badge(0xe0f1ff, chick),
  'st:pumpkin': badge(0xfff0d0, pumpkin),
};
