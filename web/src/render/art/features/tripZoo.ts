/** «Подорож» destination: the zoo at the end of the road (key 'dest:zoo'). Drawn with Pen, origin = ground point, Y down. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { EYE, SNOW } from '../Pen';
import type { ArtCtx } from '../types';

const SHADE = 0x2a2140;
const WHITE = 0xffffff;
const GRASS = 0x8fdc6a;
const LEAF = 0x4fc76a;
const LEAF_D = 0x2f9e55;
const WOODC = 0xc58a52;
const WOODD = 0x8a5a33;
const YELLOW = 0xffd23f;
const ORANGE = 0xff9a3c;
const PINK = 0xff6fa5;
const RED = 0xff5a5a;
const GIR = 0xffc94a;
const GIR_SPOT = 0xc77d2a;
const ELE = 0x9fb4d6;
const ELE_D = 0x7f95bb;

function palm(p: Pen, x: number, h: number, lean: number, frame: number): void {
  const sw = frame === 0 ? 1 : -1;
  const tx = x + lean;
  const ty = -h;
  p.line(x, 0, tx - lean * 0.2, -h * 0.5, 0xa4713f, 20);
  p.line(tx - lean * 0.2, -h * 0.5, tx, ty, 0xa4713f, 16);
  const fr = [
    [-78, -6],
    [-62, -44],
    [-26, -66],
    [26, -66],
    [62, -44],
    [78, -6],
  ];
  for (const f of fr) {
    p.cap(tx, ty, tx + f[0] + sw * 4, ty + f[1] + 10 + sw * 3, 11, LEAF);
  }
  p.c(tx, ty, 14, LEAF_D);
  p.c(tx - 7, ty + 10, 8, 0x8a5a33);
  p.c(tx + 8, ty + 12, 8, 0x8a5a33);
  if (p.inkPass) return;
  for (const f of fr) {
    p.stroke([tx, ty - 2, tx + (f[0] + sw * 4) * 0.55, ty + (f[1] + 10 + sw * 3) * 0.55 - 4], 0x8fe58a, 3, 0.8);
  }
  p.oval(tx - 3, ty - 4, 7, 4, WHITE, 0.4);
}

function bamboo(p: Pen, x: number): void {
  const hs = [210, 270, 170];
  for (let i = 0; i < 3; i++) {
    const bx = x + i * 16 - 16;
    p.rrect(bx - 7, -hs[i], 14, hs[i], 6, 0x9bd65a);
  }
  if (p.inkPass) return;
  for (let i = 0; i < 3; i++) {
    const bx = x + i * 16 - 16;
    for (let y = -hs[i] + 34; y < -10; y += 46) p.rect(bx - 8, y, 16, 4, 0x5f9a35);
    p.rect(bx - 4, -hs[i] + 6, 3, hs[i] - 14, WHITE, 0.4);
  }
}

function giraffe(p: Pen, c: ArtCtx, x: number): void {
  const f = c.frame;
  const nx = x + 20 + f * 10;
  const hx = nx + 8 + f * 8;
  const hy = -312 + f * 6;
  // body + legs (legs hidden mostly by fence)
  p.cap(x - 30, -60, x - 30, -4, 9, GIR);
  p.cap(x + 28, -60, x + 28, -4, 9, GIR);
  p.ell(x - 4, -78, 62, 38, GIR);
  p.cap(x - 56, -84, x - 78, -60, 7, GIR);
  // neck
  p.cap(x + 20, -94, nx, -280, 20, GIR);
  // head
  p.ell(hx, hy, 28, 21, GIR);
  p.ell(hx + 22, hy + 9, 19, 14, 0xffe3a3);
  p.ell(hx - 20, hy - 6, 10, 6, GIR);
  p.line(hx - 8, hy - 18, hx - 12, hy - 38, GIR, 6);
  p.c(hx - 12, hy - 40, 6, GIR_SPOT);
  p.line(hx + 8, hy - 18, hx + 8, hy - 38, GIR, 6);
  p.c(hx + 8, hy - 40, 6, GIR_SPOT);
  if (p.inkPass) return;
  // spots
  const sp = [
    [x - 30, -92, 9],
    [x + 8, -70, 11],
    [x - 8, -104, 7],
    [x + 40, -88, 8],
    [x - 52, -72, 6],
  ];
  for (const s of sp) p.dot(s[0], s[1], s[2], GIR_SPOT);
  const k = (nx - (x + 20)) / 186;
  for (let i = 0; i < 5; i++) {
    const t = 0.18 + i * 0.17;
    const sx = x + 20 + (nx - x - 20) * t + (i % 2 ? 6 : -6);
    const sy = -94 + (-280 + 94) * t;
    p.dot(sx, sy, 6 + (i % 2) * 2, GIR_SPOT);
  }
  void k;
  p.oval(hx + 22, hy + 14, 10, 4, SHADE, 0.12);
  p.dot(hx + 32, hy + 7, 2.4, EYE);
  p.dot(hx + 40, hy + 8, 2.4, EYE);
  // eye + lashes
  p.dot(hx + 6, hy - 5, 6, WHITE);
  p.dot(hx + 7.5, hy - 4.5, 3.6, EYE);
  p.dot(hx + 6, hy - 6, 1.4, WHITE);
  p.dot(hx + 20, hy + 2, 5, 0xff7389, 0.4);
  p.arc(hx + 28, hy + 9, 8, 0.3, 2.3, EYE, 1.8, 0.85);
  p.oval(hx - 20, hy - 6, 5, 3, 0xff9ab0, 0.8);
  p.oval(nx - 8, -230, 4, 60, WHITE, 0.3);
  // mane
}

function elephant(p: Pen, c: ArtCtx, x: number): void {
  const up = c.frame === 1;
  // legs
  p.cap(x + 8, -50, x + 8, -6, 17, ELE);
  p.cap(x + 62, -50, x + 62, -6, 17, ELE);
  // body
  p.ell(x + 36, -78, 76, 56, ELE);
  p.c(x + 108, -66, 8, ELE_D);
  // head
  p.c(x - 30, -108, 46, ELE);
  // ear
  p.ell(x + 2, -104, 28, 42, 0xb9c9e6);
  // trunk
  if (up) {
    p.cap(x - 52, -92, x - 76, -112, 14, ELE);
    p.cap(x - 76, -112, x - 82, -168, 12, ELE);
    p.cap(x - 82, -168, x - 70, -196, 11, ELE);
  } else {
    p.cap(x - 56, -88, x - 70, -52, 14, ELE);
    p.cap(x - 70, -52, x - 78, -16, 12, ELE);
    p.cap(x - 78, -16, x - 64, -6, 10, ELE);
  }
  p.poly([x - 52, -80, x - 68, -66, x - 46, -62], WHITE);
  if (p.inkPass) return;
  // ear inner
  p.ell(x + 4, -102, 17, 30, PINK, 0.4);
  p.oval(x + 56, -60, 40, 14, SHADE, 0.12);
  // eye
  p.dot(x - 40, -120, 8, WHITE);
  p.dot(x - 41, -119, 4.6, EYE);
  p.dot(x - 42.5, -121, 1.8, WHITE);
  p.dot(x - 22, -108, 6, 0xff7389, 0.45);
  p.dot(x - 56, -126, 10, WHITE, 0.3);
  p.arc(x - 44, -92, 8, 0.4, 2.2, EYE, 1.8, 0.7);
  // trunk wrinkles
  if (up) {
    for (const y of [-130, -148]) p.stroke([x - 87, y, x - 77, y + 3], ELE_D, 2.2);
    // water spray
    const s = [
      [-62, -214, 6],
      [-48, -232, 5],
      [-32, -238, 5],
      [-16, -226, 4],
      [-76, -226, 4],
      [-36, -212, 3.4],
    ];
    for (const d of s) p.dot(x + d[0], d[1], d[2], 0x7fd6ff, 0.85);
  } else {
    for (const y of [-50, -34]) p.stroke([x - 76, y, x - 66, y + 2], ELE_D, 2.2);
    p.dot(x - 60, -2, 3, 0x7fd6ff, 0.8);
  }
  p.stroke([x - 60, -60, x - 50, -40], ELE_D, 2.2, 0);
}

function fence(p: Pen, x0: number, x1: number): void {
  // rails first, then pickets
  p.rrect(x0, -58, x1 - x0, 11, 4, WOODC);
  p.rrect(x0, -26, x1 - x0, 11, 4, WOODC);
  for (let x = x0 + 8; x < x1 - 8; x += 26) {
    p.rrect(x, -82, 15, 80, 6, WOODC);
  }
  if (p.inkPass) return;
  for (let x = x0 + 8; x < x1 - 8; x += 26) {
    p.rect(x + 10, -76, 4, 72, WOODD, 0.35);
    p.rect(x + 2, -76, 3, 40, WHITE, 0.35);
  }
}

function pillar(p: Pen, c: ArtCtx, x: number): void {
  p.rrect(x - 10, -10, 76, 16, 5, 0xa4713f);
  p.rrect(x, -236, 56, 232, 10, WOODC);
  p.rrect(x - 6, -250, 68, 22, 8, LEAF);
  // lantern
  p.line(x + 28, -226, x + 28, -208, WOODD, 4);
  p.rrect(x + 14, -210, 28, 32, 9, YELLOW);
  if (p.inkPass) return;
  for (let y = -212; y < -30; y += 44) {
    p.rect(x, y, 56, 5, WOODD, 0.35);
    p.stroke([x + 8, y + 20, x + 20, y + 26, x + 32, y + 20], WOODD, 2.2, 0.6);
  }
  p.rect(x + 40, -228, 14, 218, SHADE, 0.13);
  p.rect(x + 6, -228, 5, 210, WHITE, 0.4);
  p.rect(x - 4, -246, 64, 4, WHITE, 0.4);
  // leaf notches
  for (let i = 0; i < 4; i++) p.dot(x + 4 + i * 16, -226, 6, LEAF_D);
  p.rrect(x + 19, -205, 18, 22, 6, c.night ? 0xfff3b0 : 0xfff0a8);
  if (c.night) {
    p.glow(x + 28, -194, 70, 0xffd668, 0.5);
    p.glow(x + 28, -194, 26, 0xffffff, 0.4);
  }
}

function board(p: Pen, c: ArtCtx): void {
  p.rrect(-170, -312, 340, 82, 26, LEAF_D);
  p.rrect(-154, -298, 308, 54, 18, 0xffe9a0);
  // paw print on the sign
  p.ell(0, -262, 20, 15, ORANGE);
  p.c(-24, -284, 7, ORANGE);
  p.c(-9, -292, 7, ORANGE);
  p.c(9, -292, 7, ORANGE);
  p.c(24, -284, 7, ORANGE);
  // side icons
  p.star(-118, -271, 21, 0.5, YELLOW);
  p.star(118, -271, 21, 0.5, YELLOW);
  if (p.inkPass) return;
  p.rect(-150, -252, 300, 5, SHADE, 0.12);
  p.oval(-80, -292, 30, 4, WHITE, 0.6);
  p.oval(80, -292, 30, 4, WHITE, 0.6);
  p.dot(-118, -277, 3, WHITE, 0.8);
  p.dot(118, -277, 3, WHITE, 0.8);
  // paw shading
  p.oval(6, -258, 12, 6, WHITE, 0.35);
  // vine bulbs along the sign edge
  for (let i = -8; i <= 8; i++) {
    p.dot(i * 19, -236, 3.4, i % 2 ? WHITE : 0xff8fb7);
    if (c.night) p.glow(i * 19, -236, 13, 0xffd668, 0.5);
  }
}

function vines(p: Pen, c: ArtCtx): void {
  const sw = c.frame === 0 ? 1 : -1;
  const strands = [
    [-150, 52, 5],
    [-118, 34, -4],
    [112, 46, 4],
    [146, 62, -5],
  ];
  for (const s of strands) {
    p.line(s[0], -232, s[0] + s[2] * sw, -232 + s[1], LEAF, 6);
    p.c(s[0] + s[2] * sw, -228 + s[1], 9, LEAF);
  }
  if (p.inkPass) return;
  for (const s of strands) p.dot(s[0] + s[2] * sw - 2, -232 + s[1] - 2, 3, 0x8fe58a);
}

function lion(p: Pen, c: ArtCtx): void {
  const cy = -372;
  const w = c.frame === 0 ? 0 : 3;
  // mane
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n;
    const r = 52 + (i % 2 === 0 ? w : -w * 0.6);
    p.c(Math.cos(a) * r, cy + Math.sin(a) * r, 22, ORANGE);
  }
  p.c(0, cy, 54, ORANGE);
  // ears
  p.c(-38, cy - 40, 13, 0xffb64a);
  p.c(38, cy - 40, 13, 0xffb64a);
  // face
  p.c(0, cy + 2, 42, 0xffd36b);
  p.ell(0, cy + 18, 26, 19, 0xfff1c9);
  p.ell(0, cy + 6, 9, 6, 0xff7389);
  if (p.inkPass) return;
  // mane shading (darker tufts)
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n + 0.2;
    p.dot(Math.cos(a) * 60, cy + Math.sin(a) * 60, 8, 0xe5701e, 0.6);
  }
  p.dot(-38, cy - 40, 7, PINK, 0.7);
  p.dot(38, cy - 40, 7, PINK, 0.7);
  p.oval(-20, cy - 26, 12, 4, WHITE, 0.55);
  // eyes
  for (const sx of [-1, 1]) {
    const ex = sx * 17;
    p.dot(ex, cy - 6, 8, WHITE);
    p.dot(ex + sx * -0.5, cy - 5, 5, EYE);
    p.dot(ex - 2, cy - 8, 2, WHITE);
    p.dot(sx * 31, cy + 12, 7, 0xff7389, 0.42);
  }
  p.stroke([0, cy + 12, 0, cy + 20], EYE, 2.2, 0.85);
  p.arc(-8, cy + 19, 8, 0.2, Math.PI - 0.5, EYE, 2.4, 0.85);
  p.arc(8, cy + 19, 8, 0.5, Math.PI - 0.2, EYE, 2.4, 0.85);
  p.dot(-14, cy + 20, 1.2, EYE, 0.7);
  p.dot(14, cy + 20, 1.2, EYE, 0.7);
  p.dot(-3, cy + 4, 2, WHITE, 0.8);
  if (c.night) p.glow(0, cy, 90, 0xffd668, 0.22);
}

function monkey(p: Pen, c: ArtCtx, x: number): void {
  const s = c.frame === 0 ? -6 : 6;
  const mx = x + s;
  p.line(x + 10, -232, mx + 8, -178, 0x9b6a43, 8);
  p.arc(mx - 22, -152, 14, -1.2, 2.6, 0x9b6a43, 6);
  p.ell(mx, -152, 17, 22, 0x9b6a43);
  p.c(mx, -190, 19, 0x9b6a43);
  p.c(mx - 19, -190, 8, 0x9b6a43);
  p.c(mx + 19, -190, 8, 0x9b6a43);
  p.ell(mx, -186, 13, 12, 0xf3d0a0);
  p.cap(mx - 10, -134, mx - 12, -118, 6, 0x9b6a43);
  p.cap(mx + 10, -134, mx + 12, -118, 6, 0x9b6a43);
  if (p.inkPass) return;
  p.dot(mx - 19, -190, 4, 0xf3d0a0);
  p.dot(mx + 19, -190, 4, 0xf3d0a0);
  p.ell(mx, -148, 10, 14, 0xf3d0a0, 0.9);
  for (const sx of [-1, 1]) {
    p.dot(mx + sx * 6, -195, 4.2, WHITE);
    p.dot(mx + sx * 6, -194.5, 2.6, EYE);
  }
  p.arc(mx, -186, 6, 0.4, Math.PI - 0.4, EYE, 1.8, 0.85);
  p.dot(mx, -190, 1.4, EYE, 0.7);
}

function parrot(p: Pen, c: ArtCtx, x: number, y: number): void {
  const t = c.frame === 0 ? 0 : -3;
  p.poly([x - 8, y, x - 24, y + 26, x - 12, y + 26, x - 2, y + 10], 0x3d8bff);
  p.ell(x, y - 4, 16, 20, RED);
  p.c(x + 4, y - 30 + t, 13, RED);
  p.poly([x + 14, y - 32 + t, x + 28, y - 26 + t, x + 14, y - 20 + t], YELLOW);
  p.ell(x - 6, y - 2, 8, 13, 0x3d8bff);
  if (p.inkPass) return;
  p.dot(x + 6, y - 34 + t, 4.2, WHITE);
  p.dot(x + 7, y - 33.5 + t, 2.4, EYE);
  p.dot(x + 12, y - 40 + t, 3, YELLOW);
  p.dot(x + 2, y - 36 + t, 2.4, 0xffffff, 0.6);
}

export function drawZoo(p: Pen, c: ArtCtx): void {
  // ground: grass tufts and a path
  p.oval(-250, 6, 190, 18, GRASS, 0.7);
  p.oval(260, 6, 190, 18, GRASS, 0.7);
  p.oval(0, 10, 150, 20, 0xe6c79a);

  // back row
  palm(p, -326, 300, 10, c.frame);
  palm(p, 330, 270, -14, c.frame ? 0 : 1);
  bamboo(p, 292);
  giraffe(p, c, -232);
  elephant(p, c, 242);
  fence(p, -304, -112);
  fence(p, 112, 304);

  // front: gate
  pillar(p, c, -150);
  pillar(p, c, 94);
  board(p, c);
  vines(p, c);
  monkey(p, c, -52);
  lion(p, c);
  parrot(p, c, 122, -252);

  if (p.inkPass) return;
  // flowers and tufts in front
  p.dot(-70, 5, 4, YELLOW);
  p.dot(66, 6, 4, PINK);
  p.dot(-32, 7, 3, 0x4db8ff);
  p.dot(100, 7, 3, YELLOW);
  p.dot(-100, 6, 3, SNOW);
  p.dot(-190, 8, 3.4, PINK);
  p.dot(190, 8, 3.4, YELLOW);
  if (c.night) p.glow(0, -60, 90, 0xffd668, 0.2);
}
