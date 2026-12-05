/** Album stickers: «Подорож» gifts for the 'grandma' destination (ids from config/stickers.ts, trip: 'grandma'). Kit: ../stickerKit.ts. */

import { TAU } from '../../../../core/math';
import type { ArtRegistry } from '../../types';
import { arcp, badge, petal, rrp, smooth, W, type Fn } from '../stickerKit';

const pie: Fn = (d) => {
  d.e(0, 8, 38, 28, 0xd8892f);
  d.e(0, 4, 34, 24, 0xf2b653);
  // crimped edge
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    d.dot(Math.cos(a) * 33, 4 + Math.sin(a) * 23, 2.2, 0xd8892f);
  }
  d.hl(-14, -10, 12, 4, W, 0.55);
  // steam slits
  for (const x of [-12, 0, 12]) d.det([x - 3, -6, x + 3, 2], 0xb8742a, 3);
  d.dot(-22, 6, 1.6, 0xfff0c2, 0.8);
  d.dot(22, 6, 1.6, 0xfff0c2, 0.8);
  d.face(0, 10, 8, 2.8);
  d.blush(0, 16, 16, 3.4);
};

const yarn: Fn = (d) => {
  // needles
  d.line(-34, 36, 30, -34, 0xc9a26a, 4);
  d.line(-30, -34, 34, 36, 0xe0b878, 4);
  d.dot(30, -34, 3.2, 0xff6f8f);
  d.dot(-30, -34, 3.2, 0x3b9be0);
  // ball
  d.c(-2, 4, 27, 0xff7f9a);
  d.det(arcp(-2, 4, 20, 3.6, 5.8, 12), 0xffb3c1, 3.2);
  d.det(arcp(-2, 4, 14, 0.2, 2.6, 12), 0xe0506f, 3);
  d.det([-22, 10, -10, 22, 8, 26, 22, 20], 0xe0506f, 3);
  d.det([-20, -6, -4, -14, 14, -10, 24, 0], 0xffb3c1, 3);
  d.hl(-14, -12, 8, 4, W, 0.55);
  // loose thread
  d.path([20, 26, 28, 34, 36, 30], 0xff7f9a, 3);
  d.face(-2, 6, 8, 3);
  d.blush(-2, 12, 15, 3.6);
};

const glasses: Fn = (d) => {
  // temple arms
  d.path([-36, -2, -42, -8], 0x8a5a3a, 3.4);
  d.path([36, -2, 42, -8], 0x8a5a3a, 3.4);
  // bridge
  d.path([-6, -2, 0, -6, 6, -2], 0xc9701f, 3.4);
  for (const s of [-1, 1]) {
    d.c(s * 20, 2, 17, 0xb07a3a);
    d.c(s * 20, 2, 12.5, 0xd8f1ff);
    d.hl(s * 20 - 5, -4, 5, 2.6, W, 0.9);
    d.eye(s * 20 + s * 1, 4, 4.2);
  }
  d.smile(0, 20, 5);
  d.blush(0, 17, 26, 4);
  d.sparkle(-30, -26, 5);
  d.sparkle(30, -28, 4);
};

const varenyk: Fn = (d) => {
  const body = smooth(
    [-38, 10, -32, -8, -16, -22, 0, -26, 16, -22, 32, -8, 38, 10, 28, 24, 0, 28, -28, 24],
    6,
  );
  d.poly(body, 0xfff1d0);
  // crimped edge along the top
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const a = Math.PI * (1.08 + t * 0.84);
    d.dot(Math.cos(a) * 34, 10 + Math.sin(a) * 33, 2.8, 0xf3d9a2);
    d.det([Math.cos(a) * 30, 10 + Math.sin(a) * 29, Math.cos(a) * 36, 10 + Math.sin(a) * 35], 0xd9b673, 1.6);
  }
  d.hl(-14, -8, 10, 3.5, W, 0.7);
  d.face(0, 6, 9, 3.2);
  d.blush(0, 13, 19, 4);
  // sour cream dollop + dill
  d.poly(smooth([-8, -26, 0, -34, 10, -28, 8, -22, -4, -21], 4), W);
  d.path([12, -28, 18, -33], 0x3fae5a, 2.6);
  d.path([12, -28, 20, -27], 0x3fae5a, 2.6);
};

const teapot: Fn = (d) => {
  const B = 0x3b9be0;
  // steam
  d.det(smooth([-4, -26, 2, -32, -4, -38, 2, -42], 3).slice(0, 0).concat([-4, -28, 2, -33, -4, -38, 1, -43]), 0x9cc3e6, 3);
  d.det([8, -28, 13, -33, 8, -38], 0x9cc3e6, 3);
  // handle
  d.path([26, -4, 40, -2, 40, 14, 28, 18], 0xffd23f, 5);
  // spout
  d.poly([-24, 8, -42, -12, -36, -16, -20, -2], B);
  d.grp(() => {
    d.e(0, 8, 31, 25, B);
  });
  // lid
  d.poly(smooth([-16, -12, -8, -20, 8, -20, 16, -12, 0, -9], 4), 0xffd23f);
  d.c(0, -23, 4, 0xe0303a);
  // dots + band
  d.hl(-18, -2, 8, 4, W, 0.55);
  for (const x of [-20, 20]) d.dot(x, 18, 2.2, 0xffd23f);
  d.dot(0, 28, 2.2, 0xffd23f);
  d.face(0, 6, 9, 3.2);
  d.blush(0, 12, 19, 4);
  // base
  d.poly(rrp(-18, 29, 36, 6, 3), 0x2f7fd8);
};

const jam: Fn = (d) => {
  // jar
  d.poly(rrp(-26, -14, 52, 52, 12), 0xd8f1ff);
  d.poly(rrp(-23, -4, 46, 39, 10), 0xd62a4a);
  d.hl(-15, 6, 3, 10, W, 0.55);
  // label
  d.poly(rrp(-17, 10, 34, 20, 5), 0xfff8ea);
  d.eyes(0, 16, 6, 2.4);
  d.smile(0, 19, 3.4, 2);
  d.blush(0, 20, 11, 2.6);
  // cloth lid, scalloped
  d.poly(smooth([-34, -14, -26, -26, -10, -24, 0, -30, 10, -24, 26, -26, 34, -14, 26, -10, -26, -10], 4), 0xff7f9a);
  for (const [x, y] of [[-20, -18], [-6, -20], [8, -20], [20, -17]]) d.dot(x, y, 2.2, W);
  // string + bow
  d.line(-26, -11, 26, -11, 0xd8a24a, 3);
  d.poly(smooth([0, -11, -10, -19, -10, -5], 3), 0xd8a24a);
  d.poly(smooth([0, -11, 10, -19, 10, -5], 3), 0xd8a24a);
  d.c(0, -11, 2.6, 0xb8742a);
  d.hl(-8, -27, 8, 2.4, W, 0.5);
};

const socks: Fn = (d) => {
  const sock = (ox: number, oy: number, a: number, main: number, alt: number): void => {
    const pts = (p: number[]): number[] => {
      const o: number[] = [];
      const c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i < p.length; i += 2) o.push(ox + p[i] * c - p[i + 1] * s, oy + p[i] * s + p[i + 1] * c);
      return o;
    };
    // leg + foot
    d.poly(pts(smooth([-9, -26, 9, -26, 10, 2, 26, 8, 28, 22, 12, 26, -10, 24, -10, 6], 5)), main);
    // cuff
    d.poly(pts(rrp(-12, -32, 24, 10, 3)), alt);
    // stripes
    d.fill(pts([-9.5, -14, 9.5, -14, 9.8, -9, -9.5, -9]), alt);
    d.fill(pts([-9.5, -4, 9.8, -4, 10, 1, -9.5, 1]), alt);
    // toe + heel
    d.fill(pts(smooth([20, 12, 28, 14, 28, 22, 20, 24], 3)), alt);
    // knit lines
    d.det(pts([-6, -30, -6, -26]), W, 1.6);
    d.det(pts([0, -30, 0, -26]), W, 1.6);
    d.det(pts([6, -30, 6, -26]), W, 1.6);
    d.dot(...(pts([-3, 10]) as [number, number]), 1.8, W, 0.8);
    d.dot(...(pts([3, 16]) as [number, number]), 1.8, W, 0.8);
  };
  sock(-16, -2, -0.1, 0x7ccf5a, 0xe0303a);
  sock(18, 4, 0.1, 0x3b9be0, 0xffd23f);
  d.eyes(-15, 8, 4, 2.2);
  d.smile(-15, 12, 3, 2);
  d.eyes(19, 14, 4, 2.2);
  d.smile(19, 18, 3, 2);
  d.hl(-22, -18, 2.2, 6, W, 0.5);
};

const bouquet: Fn = (d) => {
  // stems
  for (const x of [-12, 0, 12]) d.line(x, -8, x * 0.2, 20, 0x3fae5a, 3.4);
  // leaves
  d.poly(petal(-4, 0, -1.2, 18, 6), 0x5cc46a);
  d.poly(petal(4, 0, 1.2, 18, 6), 0x5cc46a);
  // flowers
  const flower = (x: number, y: number, r: number, col: number, mid: number): void => {
    d.grp(() => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        d.c(x + Math.sin(a) * r * 0.85, y - Math.cos(a) * r * 0.85, r * 0.62, col);
      }
    });
    d.c(x, y, r * 0.5, mid);
    d.dot(x - r * 0.15, y - r * 0.2, r * 0.15, W, 0.8);
  };
  flower(-17, -24, 11, 0xff6f8f, 0xffd23f);
  flower(17, -24, 11, 0xffffff, 0xffd23f);
  flower(0, -34, 10, 0xffd23f, 0xe08a20);
  flower(-2, -16, 9, 0xb07af0, 0xffd23f);
  // wrapping cone
  d.poly(smooth([-26, 2, 26, 2, 8, 40, -8, 40], 3), 0xfff0d2);
  d.poly([-26, 2, 0, 12, 26, 2, 22, 8, 0, 18, -22, 8], 0xffb3c1);
  d.hl(-14, 14, 3, 8, W, 0.5);
  // ribbon bow
  d.poly(smooth([0, 22, -12, 14, -12, 30], 3), 0xe0303a);
  d.poly(smooth([0, 22, 12, 14, 12, 30], 3), 0xe0303a);
  d.c(0, 22, 3.4, 0xb82030);
  d.eyes(0, 32, 4, 1.8);
  d.sparkle(-34, -4, 4);
  d.sparkle(34, -6, 4);
};

export const TRIP_GRANDMA_ART: ArtRegistry = {
  'st:pie': badge(0xfff0cf, pie),
  'st:yarn': badge(0xffe4ec, yarn),
  'st:glasses': badge(0xe3f2ff, glasses),
  'st:varenyk': badge(0xfff6dd, varenyk),
  'st:teapot': badge(0xe3f4ff, teapot),
  'st:jam': badge(0xffe3e6, jam),
  'st:socks': badge(0xe8f7dc, socks),
  'st:bouquet': badge(0xf3e8ff, bouquet),
};

