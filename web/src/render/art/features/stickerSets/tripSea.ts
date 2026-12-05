/** Album stickers: «Подорож» gifts for the 'sea' destination (ids from config/stickers.ts, trip: 'sea'). Kit: ../stickerKit.ts. */

import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, rot, rrp, smooth, W, type Fn, type Pts } from '../stickerKit';

/** Rotate local points by `a` around the origin and move them to (dx, dy). */
function tr(pts: readonly number[], a: number, dx: number, dy: number): Pts {
  const r = rot(pts, a);
  const o: Pts = [];
  for (let i = 0; i < r.length; i += 2) o.push(r[i] + dx, r[i + 1] + dy);
  return o;
}

const bucket: Fn = (d) => {
  const bx = -5;
  // spade leaning on the right
  d.line(33, 6, 31, 28, 0xb97a35, 4);
  d.poly(ep(31, 33, 7.5, 9, 0.1), 0x3fb0ff);
  d.hl(28.5, 30, 2, 4, W, 0.6);
  d.line(29, 2, 36, 2, 0x8a5a2b, 4);
  // handle
  d.path([bx - 24, -22, bx - 22, -38, bx, -43, bx + 22, -38, bx + 24, -22], 0x8a93a6, 3.2);
  // pail body
  d.poly([bx - 27, -20, bx + 27, -20, bx + 21, 30, bx + 17, 34, bx - 17, 34, bx - 21, 30], 0xff6f3c);
  d.fill([bx - 25.7, -2, bx + 25.7, -2, bx + 24.2, 12, bx - 24.2, 12], 0xffd23f);
  d.hl(bx - 17, 2, 3, 22, W, 0.45);
  // rim
  d.poly(rrp(bx - 31, -27, 62, 10, 5), 0xff8a4a);
  d.hl(bx - 14, -24, 12, 1.8, W, 0.6);
  // face
  d.face(bx, -9, 9, 2.8);
  d.blush(bx, 0, 17, 3);
  d.sparkle(-34, -32, 6);
};

const beachUmbrella: Fn = (d) => {
  // sand mound
  d.e(0, 40, 30, 6, 0xf2c27a);
  // pole
  d.line(2, -4, 6, 38, 0xdfe6f2, 4);
  // canopy (flattened dome with a scalloped edge)
  const dome = (a0: number, a1: number, k: number, rx: number): Pts => {
    const o: Pts = [];
    for (let i = 0; i <= k; i++) {
      const a = a0 + ((a1 - a0) * i) / k;
      o.push(Math.cos(a) * rx, -8 + Math.sin(a) * 32);
    }
    return o;
  };
  const scal: Pts = [];
  for (const cx of [30, 10, -10, -30]) for (let i = 0; i <= 6; i++) scal.push(cx + Math.cos((Math.PI * i) / 6) * 10, -8 + Math.sin((Math.PI * i) / 6) * 7);
  d.grp(() => {
    d.poly([...dome(Math.PI, Math.PI * 2, 18, 40), ...scal], W);
  });
  for (let i = 0; i < 6; i += 2) {
    const a0 = Math.PI + (i * Math.PI) / 6, a1 = a0 + Math.PI / 6;
    d.fill([0, -8, ...dome(a0, a1, 6, 39.4)], 0xff4b5c);
  }
  d.hl(-16, -30, 8, 2.6, W, 0.55);
  d.c(0, -42, 2.6, 0xffd23f);
  d.face(0, -17, 8, 2.8);
  d.blush(0, -9, 15, 3);
  d.sparkle(-34, 22, 6);
  d.sparkle(34, 10, 5);
};

const swimRing: Fn = (d) => {
  const R = 35, r = 14;
  d.c(0, 0, R, W);
  for (let i = 1; i < 8; i += 2) {
    const a0 = -Math.PI / 2 - Math.PI / 8 + (i * Math.PI) / 4;
    const a1 = a0 + Math.PI / 4;
    d.fill([...arcp(0, 0, R, a0, a1, 6), ...arcp(0, 0, r, a1, a0, 6)], 0xff4b5c);
  }
  d.c(0, 0, r, 0xd6f0ff);
  d.hl(0, 0, r - 4, r - 4, W, 0.0);
  // gloss
  d.arc(0, 0, 25, Math.PI * 1.05, Math.PI * 1.35, W, 3);
  d.face(0, -26, 6, 2.2);
  d.sparkle(30, -32, 6);
  d.sparkle(-32, 30, 5);
};

const sandcastle: Fn = (d) => {
  const sand = 0xf2c27a, shade = 0xdca25a;
  d.e(0, 38, 38, 7, 0xe9b96c);
  // flag
  d.line(0, -40, 0, -26, 0x8a5a2b, 2.6);
  d.poly([1, -42, 15, -37, 1, -31], 0xff4b5c);
  d.grp(() => {
    // side towers with teeth
    for (const sx of [-1, 1]) {
      const x = sx < 0 ? -40 : 22;
      d.poly(rrp(x, -2, 18, 40, 2), sand);
      for (let k = 0; k < 3; k++) d.poly(rrp(x + k * 7, -8, 4, 8, 1), sand);
    }
    // keep
    d.poly(rrp(-18, -26, 36, 64, 2), sand);
    for (let k = 0; k < 3; k++) d.poly(rrp(-18 + k * 16, -33, 4, 9, 1), sand);
  });
  d.fill(rrp(-18, 20, 36, 4, 0), shade);
  d.fill(rrp(-40, 22, 18, 3, 0), shade);
  d.fill(rrp(22, 22, 18, 3, 0), shade);
  d.hl(-12, -8, 3, 14, W, 0.4);
  // windows on towers
  d.poly(arcp(-31, 8, 3.4, Math.PI, Math.PI * 2, 6), 0x6b4426);
  d.poly(arcp(31, 8, 3.4, Math.PI, Math.PI * 2, 6), 0x6b4426);
  d.fill(rrp(-34.4, 8, 6.8, 4, 0), 0x6b4426);
  d.fill(rrp(27.6, 8, 6.8, 4, 0), 0x6b4426);
  // door
  d.poly([-7, 38, -7, 28, ...arcp(0, 28, 7, Math.PI, Math.PI * 2, 8), 7, 38], 0x8a5a2b);
  // face
  d.face(0, -14, 7, 2.8);
  d.blush(0, -7, 12, 2.8);
  // shell decoration
  d.c(-28, 32, 2.6, 0xffb3c7);
  d.sparkle(-34, -26, 6);
  d.sparkle(36, -22, 5);
};

const seagull: Fn = (d) => {
  const tip = 0x56637d;
  // tail
  d.poly(smooth([-8, 24, 0, 40, 8, 24], 3), 0xdfe6f2);
  // wings
  for (const s of [-1, 1]) {
    d.grp(() => {
      d.poly(smooth([s * 6, 4, s * 18, -18, s * 36, -26, s * 42, -16, s * 32, -10, s * 38, -2, s * 26, 2, s * 28, 10, s * 12, 16], 4), W);
    });
    d.fill(smooth([s * 36, -25, s * 41, -16, s * 33, -10, s * 38, -2, s * 30, -2, s * 31, -14], 3), tip);
    d.hl(s * 17, -3, 8, 2.4, 0xcdeefc, 0.8);
  }
  // body
  d.e(0, 12, 17, 20, W);
  d.hl(-8, 10, 3, 9, 0xcdeefc, 0.7);
  // head
  d.c(0, -8, 15, W);
  d.hl(-7, -17, 5, 2.6, 0xcdeefc, 0.8);
  // beak
  d.poly([-5, -3, 5, -3, 0, 6], 0xffa62b);
  d.fill([-3, -2, 3, -2, 0, 0.5], 0xff7a1f);
  d.eyes(0, -11, 7, 3);
  d.blush(0, -4, 11, 2.6);
  // feet
  for (const s of [-1, 1]) d.line(s * 6, 30, s * 8, 40, 0xffa62b, 3);
};

const jellyfish: Fn = (d) => {
  const body = 0xff8fc7, light = 0xffc2e0;
  // tentacles
  const tent = (x: number, len: number, w: number, col: number): void => {
    const pts: Pts = [];
    for (let i = 0; i <= 8; i++) pts.push(x + Math.sin(i * 1.1 + (x > 0 ? 1 : 0)) * 2.6, -2 + (len * i) / 8);
    d.path(pts, col, w);
  };
  tent(-21, 36, 3, light);
  tent(21, 36, 3, light);
  tent(-10, 42, 4, body);
  tent(10, 42, 4, body);
  // bell
  d.poly(smooth([-31, -4, -28, -24, -14, -36, 0, -40, 14, -36, 28, -24, 31, -4, 22, 2, 11, -3, 0, 2, -11, -3, -22, 2], 5), body);
  d.hl(-14, -28, 9, 4, W, 0.55);
  d.dot(18, -22, 2.6, light);
  d.dot(24, -12, 2, light);
  d.dot(-24, -10, 2.2, light);
  d.face(0, -17, 9, 3.2);
  d.blush(0, -9, 17, 3.4);
  d.sparkle(-36, 20, 5);
  d.sparkle(36, 8, 6);
};

const flop = (d: Parameters<Fn>[0], cx: number, cy: number, a: number, sole: number, strap: number): void => {
  const soleLoc = ep(0, 0, 14, 31, 0, 28);
  d.poly(tr(soleLoc, a, cx, cy), sole);
  d.hl(...(tr([-8, -6], a, cx, cy) as [number, number]), 2.4, 10, W, 0.5);
  // strap: toe post to both sides
  d.path(tr([0, -14, -11, 2], a, cx, cy), strap, 4);
  d.path(tr([0, -14, 11, 2], a, cx, cy), strap, 4);
  const [kx, ky] = tr([0, -14], a, cx, cy);
  d.c(kx, ky, 3, strap);
  d.hl(kx - 1, ky - 1, 1.2, 1.2, W, 0.8);
  // face on the heel
  const [fx, fy] = tr([0, 16], a, cx, cy);
  d.eyes(fx, fy, 4.4, 1.9);
  d.smile(fx, fy + 2.5, 3.2, 2);
};

const flipflops: Fn = (d) => {
  flop(d, -17, 2, -0.22, 0x3fb0ff, 0xff4b8f);
  flop(d, 17, 2, 0.22, 0xffd23f, 0xff6f3c);
  d.sparkle(0, -36, 6);
  d.sparkle(-2, 38, 4);
};

const fin = (d: Parameters<Fn>[0], cx: number, cy: number, a: number, col: number, dark: number): void => {
  const blade = smooth([-8, -30, 8, -30, 10, -14, 18, 22, 13, 38, -13, 38, -18, 22, -10, -14], 4);
  d.poly(tr(blade, a, cx, cy), col);
  // foot pocket
  d.fill(tr(ep(0, -21, 6.2, 8, 0, 18), a, cx, cy), dark);
  d.hl(...(tr([-4, -23], a, cx, cy) as [number, number]), 1.6, 3.4, W, 0.6);
  // ribs
  for (const x of [-7, 0, 7]) d.det(tr([x * 0.8, -2, x * 1.4, 32], a, cx, cy), dark, 1.8);
  d.hl(...(tr([-12, 20], a, cx, cy) as [number, number]), 2.2, 8, W, 0.5);
  // face
  const [fx, fy] = tr([0, 8], a, cx, cy);
  d.eyes(fx, fy, 5, 2.1);
  d.smile(fx, fy + 3, 3.6, 2);
  d.blush(fx, fy + 4, 9, 2);
};

const flippers: Fn = (d) => {
  fin(d, -19, 2, 0.26, 0x3fb0ff, 0x2f7cc8);
  fin(d, 19, 2, -0.26, 0xff6f3c, 0xd94a24);
  d.dot(0, -34, 2, 0x7fd4ff);
  d.sparkle(-2, -38, 5);
};

export const TRIP_SEA_ART: ArtRegistry = {
  'st:bucket': badge(0xffe9c4, bucket),
  'st:beach_umbrella': badge(0xd6f0ff, beachUmbrella),
  'st:swim_ring': badge(0xdaf5f2, swimRing),
  'st:sandcastle': badge(0xd9f1ff, sandcastle),
  'st:seagull': badge(0xe3ecfb, seagull),
  'st:jellyfish': badge(0xe8dcff, jellyfish),
  'st:flipflops': badge(0xffe2ee, flipflops),
  'st:flippers': badge(0xd4f4e4, flippers),
};
