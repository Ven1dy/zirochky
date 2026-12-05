/** Album stickers: Canyon, Kingdom (ids from config/stickers.ts). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, petal, rot, rrp, smooth, W, type Fn } from '../stickerKit';

const hat: Fn = (d) => {
  // crown with a dent
  d.poly(smooth([-20, 10, -23, -12, -15, -28, -5, -22, 0, -20, 5, -22, 15, -28, 23, -12, 20, 10], 6), 0xc98a4b);
  d.hl(-14, -14, 4, 9, W, 0.4);
  d.det([0, -20, 0, -8], 0x8f5a2a, 2);
  // band
  d.poly([-21, 0, 21, 0, 21.5, 10, -21.5, 10], 0xd9453b);
  d.star(0, 5, 6, 0xffd23f);
  // brim
  d.poly(smooth([-43, -6, -34, 12, -14, 20, 0, 21, 14, 20, 34, 12, 43, -6, 36, 4, 20, 10, 0, 12, -20, 10, -36, 4], 5), 0xe0a360);
  d.hl(-22, 14, 10, 2.5, W, 0.45);
  d.det([-34, 8, -16, 14, 0, 16, 16, 14, 34, 8], 0xb97a3c, 1.6);
};

const camel: Fn = (d) => {
  // back legs then front legs
  d.poly(rrp(-26, 14, 11, 26, 4), 0xd9a45c);
  d.poly(rrp(8, 14, 11, 26, 4), 0xd9a45c);
  d.poly(rrp(-12, 16, 11, 24, 4), 0xe9b86c);
  d.poly(rrp(22, 16, 11, 24, 4), 0xe9b86c);
  // tail
  d.path([-30, 4, -38, 12, -36, 24], 0xd9a45c, 4);
  d.grp(() => {
    d.c(-12, -12, 11, 0xe9b86c);
    d.c(8, -14, 11, 0xe9b86c);
    d.e(0, 6, 30, 17, 0xe9b86c);
    d.poly(smooth([18, 2, 22, -12, 26, -20, 36, -20, 34, -8, 34, 8], 5), 0xe9b86c);
  });
  d.hl(-14, -18, 4, 3, W, 0.5);
  d.hl(6, -20, 4, 3, W, 0.5);
  // blanket
  d.poly(smooth([-22, -2, 20, -4, 22, 10, -20, 14], 4), 0xe0475b);
  d.det([-18, 4, 18, 3], 0xffd23f, 2);
  // head
  d.poly(ep(24, -34, 3.5, 6, -0.3), 0xe9b86c);
  d.e(32, -26, 11, 9, 0xe9b86c);
  d.e(38, -22, 6, 6, 0xf6d8a0);
  d.dot(40, -24, 1.3, INK);
  d.eye(30, -29, 2.8);
  d.smile(37, -18, 3, 1.6);
  d.blush(31, -22, 0, 3);
};

const nugget: Fn = (d) => {
  d.poly(smooth([-34, 6, -28, -14, -10, -28, 12, -30, 30, -18, 38, 2, 30, 22, 8, 32, -16, 30, -30, 22], 2), 0xffc72c);
  d.fill(smooth([-8, -26, 12, -28, 28, -16, 14, -6, -4, -10], 5), 0xffe27a);
  d.fill(smooth([-28, 8, -12, 0, 6, 10, 2, 26, -16, 28, -28, 20], 5), 0xf0a81c);
  d.det([-10, 0, 6, 10, 28, 4], 0xd98a10, 2);
  d.hl(-8, -20, 7, 3, W, 0.7);
  d.sparkle(30, -34, 10);
  d.sparkle(-34, -22, 7);
  d.sparkle(-26, 34, 5);
  d.sparkle(34, 28, 6);
};

const feather: Fn = (d) => {
  d.poly(petal(-16, 32, 0.5, 78, 22), 0xe6445a);
  d.poly(petal(-16, 32, 0.5, 64, 16), 0xff9a2e);
  d.poly(petal(-16, 32, 0.5, 50, 11), 0xffd23f);
  d.poly(petal(-16, 32, 0.5, 34, 6.5), 0x33b8c9);
  d.hl(-2, -4, 3, 10, W, 0.45);
  d.det([-22, 40, -16, 32, 4, 2, 14, -22], 0x9a5b2a, 2.4);
  d.line(-22, 40, -16, 32, 0x9a5b2a, 3);
  d.sparkle(-34, -22, 6);
  d.sparkle(32, 22, 5);
};

const snake: Fn = (d) => {
  const body: number[] = [];
  for (let i = 0; i <= 40; i++) body.push(24 * Math.sin(i * 0.3 + 0.2), 36 - i * 1.5);
  const hx = body[body.length - 2], hy = body[body.length - 1];
  d.path(body, 0x5fcf4a, 15);
  d.det(body, 0xa8ee7a, 4);
  for (let i = 3; i < 40; i += 5) d.dot(body[i * 2], body[i * 2 + 1], 3, 0xffd23f);
  // tongue
  d.det([hx, hy - 8, hx, hy - 16, hx - 4, hy - 20], 0xff3b5c, 2.2);
  d.det([hx, hy - 16, hx + 4, hy - 20], 0xff3b5c, 2.2);
  d.e(hx, hy, 15, 12, 0x5fcf4a);
  d.hl(hx - 7, hy - 6, 5, 2.5, W, 0.55);
  d.eyes(hx, hy - 2, 7, 3.4);
  d.smile(hx, hy + 2, 4, 2);
  d.blush(hx, hy + 3, 12, 2.6);
};

const castle: Fn = (d) => {
  const stone = 0xe4dcf2, roof = 0xe5484d;
  // side towers + roofs
  for (const s of [-1, 1]) {
    d.poly(rrp(s * 29 - 10, 0, 20, 35, 2), stone);
    d.poly([s * 29 - 13, 0, s * 29, -22, s * 29 + 13, 0], roof);
    d.line(s * 29, -22, s * 29, -34, INK, 1.6);
    d.poly([s * 29, -34, s * 29 + s * 10, -30, s * 29, -26], 0xffd23f);
    d.poly(rrp(s * 29 - 2.5, 10, 5, 9, 2), 0x5a4a8a);
  }
  // keep
  d.poly(rrp(-15, -8, 30, 43, 2), 0xf1ebfb);
  d.poly([-19, -8, 0, -32, 19, -8], roof);
  d.line(0, -32, 0, -43, INK, 1.6);
  d.poly([0, -43, 11, -38, 0, -33], 0x4aa8ff);
  d.hl(-9, 4, 2.5, 12, W, 0.5);
  d.poly(rrp(-3.5, -4, 7, 11, 3), 0x5a4a8a);
  // gate
  d.poly([...arcp(0, 18, 8, Math.PI, Math.PI * 2, 10), 8, 35, -8, 35], 0x8a5a33);
  d.det([0, 10, 0, 35], 0x5e3a1d, 1.6);
  d.dot(4, 26, 1.2, 0xffd23f);
  // ground
  d.poly(rrp(-42, 33, 84, 8, 4), 0x7fcf62);
};

const dragon: Fn = (d) => {
  const g = 0x56d36a;
  // wings
  d.poly(smooth([-14, 4, -34, -14, -42, -4, -36, 4, -38, 14, -22, 18], 5), 0xffa43a);
  d.poly(smooth([14, 4, 34, -14, 42, -4, 36, 4, 38, 14, 22, 18], 5), 0xffa43a);
  // tail
  d.path([18, 34, 34, 36, 40, 22], g, 7);
  d.poly([37, 14, 46, 22, 36, 26], 0xffa43a);
  // body + feet
  d.e(0, 22, 23, 20, g);
  d.e(0, 26, 14, 14, 0xfff0a8);
  d.det([-10, 20, 10, 20], 0xe7cf6a, 1.6);
  d.det([-9, 27, 9, 27], 0xe7cf6a, 1.6);
  d.e(-13, 40, 8, 4.5, g);
  d.e(13, 40, 8, 4.5, g);
  // horns + spikes
  d.poly([-15, -20, -20, -38, -7, -26], 0xfff0c8);
  d.poly([15, -20, 20, -38, 7, -26], 0xfff0c8);
  d.poly([-5, -30, 0, -40, 5, -30], 0xffa43a);
  // head
  d.c(0, -8, 22, g);
  d.hl(-10, -22, 7, 3.5, W, 0.5);
  d.e(0, 2, 12, 9, 0xb6f09a);
  d.dot(-4, 1, 1.6, 0x2f8f48);
  d.dot(4, 1, 1.6, 0x2f8f48);
  d.eyes(0, -12, 9, 3.6);
  d.smile(0, 3, 4, 2);
  d.blush(0, -3, 17, 3.4);
};

function shieldPts(sx: number, sy: number): number[] {
  const o: number[] = [-30 * sx, -34 * sy, 30 * sx, -34 * sy];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    o.push(30 * sx * Math.cos(a), (-4 + 44 * Math.sin(a)) * sy);
  }
  for (let i = 9; i >= 0; i--) {
    const a = (i / 10) * (Math.PI / 2);
    o.push(-30 * sx * Math.cos(a), (-4 + 44 * Math.sin(a)) * sy);
  }
  return o;
}

const shield: Fn = (d) => {
  // crossed swords behind
  for (const s of [-1, 1]) {
    d.line(s * 36, -34, -s * 14, 30, 0xdfe8f2, 6);
    d.line(s * 40, -38, s * 32, -30, 0xb5651d, 5);
  }
  d.poly(shieldPts(1, 1), 0xffc72c);
  d.poly(shieldPts(0.8, 0.82), 0xd9344a);
  d.fill(rot([-24, -26, 0, -26, 0, 0, -24, 0], 0), 0x3b7be0);
  d.fill([0, 0, 24, 0, 22, 8, 12, 24, 0, 31], 0x3b7be0);
  d.hl(-14, -18, 3, 8, W, 0.45);
  d.star(0, -2, 15, 0xffd23f);
  d.dot(-4, -6, 2, W, 0.7);
  for (const [x, y] of [[-24, -29], [24, -29]]) d.dot(x, y, 2, 0xfff0a8);
};

const key: Fn = (d) => {
  const a = 0.7;
  const t = (x: number, y: number): [number, number] => {
    const r = rot([x, y], a);
    return [r[0], r[1]];
  };
  const gold = 0xffc72c;
  d.grp(() => {
    d.poly(rot(rrp(-5.5, -14, 11, 54, 4), a), gold);
    d.poly(rot([5, 20, 18, 20, 18, 28, 5, 28], a), gold);
    d.poly(rot([5, 31, 14, 31, 14, 38, 5, 38], a), gold);
    for (const [x, y] of [[0, -22], [-13, -30], [13, -30], [0, -38]]) {
      const [px, py] = t(x, y);
      d.c(px, py, x === 0 && y === -22 ? 14 : 9, gold);
    }
  });
  const [cx, cy] = t(0, -28);
  d.c(cx, cy, 7, 0xfff3c4);
  const [c2x, c2y] = t(0, -10);
  d.e(c2x, c2y, 7, 3.5, 0xffe27a);
  const [hx, hy] = t(-12, -34);
  d.hl(hx, hy, 4, 2.5, W, 0.7);
  d.sparkle(-32, 22, 8);
  d.sparkle(32, 28, 6);
  d.sparkle(-30, -34, 5);
};

const potion: Fn = (d) => {
  // neck + cork
  d.poly(rrp(-8, -30, 16, 28, 3), 0xe8f6ff);
  d.poly(rrp(-10, -42, 20, 14, 4), 0xb5651d);
  d.det([-4, -37, -4, -30], 0x8a4a12, 1.6);
  // glass body
  d.c(0, 18, 27, 0xe8f6ff);
  d.fill(arcp(0, 18, 25, -0.1, Math.PI + 0.1, 24), 0xb05cff);
  d.fill(arcp(0, 18, 25, 0.4, Math.PI - 0.4, 16), 0xd68cff);
  d.hl(-15, 10, 3.5, 10, W, 0.6);
  d.det([-10, 14, -4, 12, 2, 15, 8, 13, 14, 15], 0xe9c4ff, 2);
  // bubbles
  d.c(-6, 28, 3.6, 0xf0d4ff);
  d.c(10, 24, 2.6, 0xf0d4ff);
  d.c(4, 4, 3, 0xf0d4ff);
  d.c(-3, -8, 2.4, 0xf0d4ff);
  d.sparkle(30, -22, 8, 0xffd23f);
  d.sparkle(-34, -18, 6, 0xffd23f);
  d.sparkle(34, 30, 5);
};

export const CANYON_KINGDOM_ART: ArtRegistry = {
  'st:hat': badge(0xffe8c4, hat),
  'st:camel': badge(0xffeab8, camel),
  'st:nugget': badge(0xfff3c4, nugget),
  'st:feather': badge(0xd8f3f2, feather),
  'st:snake': badge(0xe3f7cf, snake),
  'st:castle': badge(0xe3e0fb, castle),
  'st:dragon': badge(0xd9f7d9, dragon),
  'st:shield': badge(0xdbe9fb, shield),
  'st:key': badge(0xfff3c4, key),
  'st:potion': badge(0xf1e0fb, potion),
};
