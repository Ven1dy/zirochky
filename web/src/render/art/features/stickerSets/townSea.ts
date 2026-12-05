/** Album stickers: Town, Sea (ids from config/stickers.ts). Kit: ../stickerKit.ts. */

import { INK } from '../../../../config/constants';
import type { ArtRegistry } from '../../types';
import { arcp, badge, ep, petal, rrp, smooth, W, type Fn } from '../stickerKit';

const bus: Fn = (d) => {
  // wheels peeking under the body
  d.e(-20, 36, 8, 6, 0x3b2f4a);
  d.e(20, 36, 8, 6, 0x3b2f4a);
  // destination sign
  d.poly(rrp(-14, -42, 28, 9, 3), 0xfff4c2);
  d.dot(-6, -37.5, 1.6, 0xff6f3c);
  d.dot(0, -37.5, 1.6, 0xff6f3c);
  d.dot(6, -37.5, 1.6, 0xff6f3c);
  // body
  d.poly(rrp(-34, -34, 68, 70, 12), 0xffc933);
  d.hl(-26, -8, 3, 16, W, 0.4);
  // windscreen
  d.poly(rrp(-27, -28, 54, 30, 8), 0xcdeefc);
  d.hl(-16, -22, 9, 3, W, 0.7);
  d.face(0, -16, 11, 3);
  d.blush(0, -6, 20, 3);
  // stripe
  d.fill(rrp(-34, 6, 68, 5, 0), 0xff6f3c);
  // headlights, grille
  d.c(-22, 20, 6, 0xfff4c2);
  d.c(22, 20, 6, 0xfff4c2);
  d.hl(-23.5, 18.5, 2, 2, W, 0.9);
  d.hl(20.5, 18.5, 2, 2, W, 0.9);
  d.poly(rrp(-10, 16, 20, 10, 4), 0x8a93a6);
  d.det([-5, 18, -5, 24], W, 1.4);
  d.det([0, 18, 0, 24], W, 1.4);
  d.det([5, 18, 5, 24], W, 1.4);
  // mirrors
  d.c(-38, -14, 3.5, 0x3b2f4a);
  d.c(38, -14, 3.5, 0x3b2f4a);
};

const pizza: Fn = (d) => {
  // slice pointing down-left slightly
  d.poly(smooth([-36, -26, 36, -26, 4, 40], 1), 0xffc933);
  // cheese drips edge
  d.poly([-34, -24, 34, -24, 3, 36], 0xffd84a);
  d.hl(-10, -10, 10, 4, W, 0.45);
  // crust
  d.poly(rrp(-40, -38, 80, 16, 8), 0xe0a85a);
  d.hl(-22, -33, 12, 2.6, W, 0.5);
  d.dot(20, -30, 1.6, 0xb97a35);
  d.dot(-4, -29, 1.6, 0xb97a35);
  // toppings
  d.c(-17, -12, 7, 0xff4b5c);
  d.dot(-19, -14, 2, 0xff8a96, 0.8);
  d.c(17, -12, 7, 0xff4b5c);
  d.dot(15, -14, 2, 0xff8a96, 0.8);
  d.c(2, 14, 6, 0xff4b5c);
  d.dot(0.5, 12.5, 1.8, 0xff8a96, 0.8);
  d.dot(-5, -2, 2.4, 0x4caf50);
  d.dot(10, 2, 2.4, 0x4caf50);
  // face
  d.face(0, 0, 7, 2.8);
  d.blush(0, 6, 13, 2.8);
};

const kite: Fn = (d) => {
  // tail
  const tail = [4, 20, 10, 28, 2, 34, -8, 38, -2, 44];
  d.path(tail, 0x3b2f4a, 1.6);
  d.poly([4, 26, 16, 22, 14, 34], 0xff4b5c);
  d.poly([4, 26, -8, 22, -6, 34], 0xff4b5c);
  d.c(4, 27, 2.6, 0xffd23f);
  d.poly([-6, 34, -18, 32, -16, 44], 0x6fc46a);
  d.poly([-6, 34, 4, 28, 6, 40], 0x6fc46a);
  // kite body quarters
  d.grp(() => {
    d.poly([0, -40, 26, -8, 0, 22, -26, -8], 0xffd23f);
  });
  d.fill([0, -40, 26, -8, 0, -8], 0xff4b5c);
  d.fill([0, -8, -26, -8, 0, 22], 0x3fb0ff);
  d.fill([0, -8, 26, -8, 0, 22], 0x6fc46a);
  d.det([0, -40, 0, 22], INK, 2);
  d.det([-26, -8, 26, -8], INK, 2);
  d.hl(-8, -22, 4, 8, W, 0.5);
  d.face(0, -4, 6, 2.2);
  d.sparkle(30, -32, 7, 0xffffff);
};

const scooter: Fn = (d) => {
  // ground shadow
  d.hl(0, 40, 36, 3, 0x000000, 0.12);
  // deck
  d.poly(rrp(-32, 18, 56, 8, 4), 0x3fb0ff);
  d.hl(-18, 20, 10, 1.6, W, 0.6);
  // rear fender / back wheel
  d.c(-30, 30, 10, 0x3b2f4a);
  d.c(-30, 30, 4.5, 0xdfe6f2);
  // front stem and handlebar
  d.line(24, 24, 16, -30, 0xff4b5c, 5);
  d.line(8, -32, 28, -32, INK, 5);
  d.line(8, -32, 8, -26, 0xffd23f, 6);
  d.line(28, -32, 28, -26, 0xffd23f, 6);
  // front wheel
  d.c(28, 30, 10, 0x3b2f4a);
  d.c(28, 30, 4.5, 0xdfe6f2);
  d.dot(28, 30, 1.6, INK);
  d.dot(-30, 30, 1.6, INK);
  // bell with happy sparkles
  d.c(18, -38, 3.6, 0xffd23f);
  d.sparkle(-14, -24, 8);
  d.sparkle(-26, -8, 5);
  d.sparkle(-8, -4, 4);
};

const pigeon: Fn = (d) => {
  // feet
  d.line(-3, 30, -3, 40, 0xff8a3d, 3);
  d.line(7, 30, 7, 40, 0xff8a3d, 3);
  d.line(-8, 40, 2, 40, 0xff8a3d, 3);
  d.line(2, 40, 12, 40, 0xff8a3d, 3);
  // tail
  d.poly(petal(-20, 18, -2.0, 30, 9), 0x7d8aa6);
  // body
  d.e(2, 12, 26, 21, 0xb7c0d4);
  d.e(2, 20, 15, 11, 0xdfe6f2);
  // wing
  d.poly(petal(-4, 6, -1.7, 28, 10), 0x7d8aa6);
  d.det([-12, 8, -28, 14], W, 1.6);
  // head
  d.c(16, -14, 14, 0xb7c0d4);
  // iridescent neck
  d.fill(ep(10, -3, 9, 5, 0.3), 0x6fd1a8);
  d.hl(12, -2, 5, 2, W, 0.5);
  // beak
  d.poly([28, -16, 41, -12, 28, -9], 0xffb23f);
  d.dot(33, -13.5, 1, 0xb97a35);
  // eye + blush
  d.eye(20, -17, 3.6);
  d.blush(18, -8, 6, 2.6);
  d.hl(2, 2, 8, 3, W, 0.35);
};

const crab: Fn = (d) => {
  // legs
  for (const s of [-1, 1]) {
    d.path([s * 22, 14, s * 34, 18, s * 38, 30], 0xff6a4a, 4.5);
    d.path([s * 18, 20, s * 28, 28, s * 30, 38], 0xff6a4a, 4.5);
  }
  // arms and claws
  for (const s of [-1, 1]) {
    d.path([s * 24, 2, s * 34, -10], 0xff6a4a, 5);
    d.grp(() => {
      d.c(s * 34, -20, 11, 0xff4b3a);
      d.poly([s * 28, -27, s * 34, -39, s * 40, -27], 0xff4b3a);
    });
    d.poly([s * 34, -20, s * 34, -36, s * 40, -27], 0xff4b3a);
    d.hl(s * 31, -22, 4, 6, W, 0.45);
  }
  // eye stalks
  for (const s of [-1, 1]) {
    d.line(s * 8, -12, s * 9, -24, 0xff6a4a, 3.5);
    d.c(s * 9, -27, 6, W);
    d.dot(s * 9, -26, 3.2, 0x2a1f3a);
    d.dot(s * 8, -27.6, 1.2, W);
  }
  // body
  d.e(0, 8, 28, 20, 0xff6a4a);
  d.hl(-10, -2, 9, 3.5, W, 0.5);
  d.smile(0, 8, 7, 2.6);
  d.blush(0, 10, 16, 3.4);
};

const octopus: Fn = (d) => {
  const col = 0xb77dff;
  // tentacles
  d.poly(smooth([-30, 8, -38, 30, -24, 40, -17, 30, -9, 42, 0, 32, 9, 42, 17, 30, 24, 40, 38, 30, 30, 8], 5), col);
  for (const x of [-26, -9, 9, 26]) d.dot(x, 33, 1.8, 0xe3c7ff);
  d.dot(-17, 38, 1.6, 0xe3c7ff);
  d.dot(17, 38, 1.6, 0xe3c7ff);
  // head
  d.poly(smooth([-28, 18, -32, -4, -22, -30, 0, -38, 22, -30, 32, -4, 28, 18, 0, 24], 6), col);
  d.hl(-12, -24, 9, 5, W, 0.5);
  d.dot(14, -20, 3, 0xe3c7ff);
  d.dot(22, -10, 2.2, 0xe3c7ff);
  d.face(0, -4, 11, 4.2);
  d.blush(0, 6, 20, 4);
};

const whale: Fn = (d) => {
  // water spout
  for (const s of [-1, 1]) {
    d.path([s * 2, -12, s * 8, -26, s * 18, -30], 0x7fd4ff, 4);
    d.dot(s * 20, -32, 3, 0x7fd4ff);
  }
  d.path([0, -12, 0, -34], 0x7fd4ff, 4);
  d.c(0, -38, 3.6, 0xcdeefc);
  // tail
  d.poly(smooth([26, 12, 36, 4, 38, -12, 30, -22, 34, -4, 22, 2, 18, 16], 4), 0x3a8fe0);
  // body
  d.grp(() => {
    d.e(-4, 10, 34, 24, 0x3a8fe0);
  });
  d.poly(smooth([-36, 14, -20, 30, 0, 32, 20, 24, 8, 20, -14, 22], 5), 0xdff1ff);
  d.hl(-14, -2, 12, 4, W, 0.4);
  // fin
  d.poly(petal(2, 20, 2.0, 18, 6), 0x2f7cc8);
  d.face(-16, 6, 6, 3.2);
  d.blush(-16, 13, 12, 3);
};

const lighthouse: Fn = (d) => {
  // light beams
  d.fill([-12, -22, -44, -34, -44, -16], 0xfff4a8);
  d.fill([12, -22, 44, -34, 44, -16], 0xfff4a8);
  // waves/rock
  d.e(0, 38, 34, 8, 0x8a93a6);
  d.hl(-12, 35, 9, 2.4, W, 0.4);
  // tower
  d.grp(() => {
    d.poly([-14, 36, -9, -16, 9, -16, 14, 36], W);
  });
  d.fill([-12.4, 8, 12.4, 8, 13.4, 22, -13.4, 22], 0xff4b5c);
  d.fill([-10.4, -12, 10.4, -12, 11.1, -2, -11.1, -2], 0xff4b5c);
  d.fill([-13.4, 22, 13.4, 22, 14, 36, -14, 36], 0xff4b5c);
  d.fill([-11.1, -2, 11.1, -2, 12.4, 8, -12.4, 8], W);
  d.hl(-6, 10, 2, 16, W, 0.35);
  // door
  d.poly(arcp(0, 36, 5, Math.PI, Math.PI * 2, 8), 0x6b4426);
  // gallery
  d.poly(rrp(-15, -20, 30, 6, 3), 0x3b2f4a);
  // lantern
  d.poly(rrp(-8, -32, 16, 13, 3), 0xffe66b);
  d.hl(-3, -28, 2, 4, W, 0.8);
  // roof
  d.poly([-11, -32, 0, -44, 11, -32], 0xff4b5c);
  d.c(0, -45, 2.4, 0xffd23f);
  d.sparkle(-34, -8, 6);
  d.sparkle(34, -6, 6);
};

const dolphin: Fn = (d) => {
  // water splash
  d.e(0, 40, 30, 5, 0x3fb0ff);
  d.hl(-10, 39, 8, 1.6, W, 0.6);
  d.dot(30, 24, 2.6, 0x7fd4ff);
  d.dot(36, 14, 2, 0x7fd4ff);
  // tail
  d.poly(smooth([-26, 22, -34, 28, -42, 20, -36, 30, -42, 38, -30, 34, -22, 28], 4), 0x4aa3e8);
  // body: arching, nose up-right
  d.grp(() => {
    d.poly(smooth([-28, 28, -30, 10, -18, -10, 2, -24, 22, -26, 38, -22, 40, -16, 22, -12, 16, 0, 12, 16, 0, 30, -14, 34], 5), 0x4aa3e8);
  });
  // belly
  d.poly(smooth([-26, 28, -12, 20, 4, 8, 14, -4, 22, -12, 16, 0, 12, 16, 0, 30, -14, 34], 4), 0xdff1ff);
  // dorsal fin
  d.poly([-8, -14, -4, -34, 8, -22], 0x2f7cc8);
  // flipper
  d.poly(petal(2, 8, -2.4, 18, 6), 0x2f7cc8);
  // beak
  d.poly(smooth([36, -22, 46, -18, 46, -14, 36, -14], 3), 0x4aa3e8);
  d.eye(24, -20, 3.2);
  d.smile(32, -13, 5, 2);
  d.blush(20, -12, 3, 2.6);
  d.hl(-8, -8, 10, 3, W, 0.4);
};

export const TOWN_SEA_ART: ArtRegistry = {
  'st:bus': badge(0xfff0b8, bus),
  'st:pizza': badge(0xffe2c4, pizza),
  'st:kite': badge(0xd6f0ff, kite),
  'st:scooter': badge(0xdff7d4, scooter),
  'st:pigeon': badge(0xe6e9f7, pigeon),
  'st:crab': badge(0xffdcd0, crab),
  'st:octopus': badge(0xe8dcff, octopus),
  'st:whale': badge(0xcdeeff, whale),
  'st:lighthouse': badge(0xd9f1ff, lighthouse),
  'st:dolphin': badge(0xc8f0f4, dolphin),
};
