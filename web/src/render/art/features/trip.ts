/** «Подорож» destinations: big landmarks at the end of the road (cottage, beach, castle, candy house, barn). Prefix keys with 'dest:'. Drawn with Pen, origin = ground point, Y down. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { arcPts, EYE, SKIN, WOOD } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';
import { drawPark } from './tripPark';
import { drawShop } from './tripShop';
import { drawSpace } from './tripSpace';
import { drawZoo } from './tripZoo';
import { drawAqua } from './tripAqua';

const SHADE = 0x2a2140;
const WHITE = 0xffffff;
const GRASS = 0x8fdc6a;

/** Row of pickets from x0 to x1 (colour pass of the rail on top). */
function pickets(p: Pen, x0: number, x1: number, h: number, col: number, step = 26): void {
  for (let x = x0; x <= x1; x += step) p.poly([x - 8, 0, x - 8, -h + 8, x, -h, x + 8, -h + 8, x + 8, 0], col);
  p.rect(x0 - 8, -h * 0.68, x1 - x0 + 16, 7, col);
  p.rect(x0 - 8, -h * 0.28, x1 - x0 + 16, 7, col);
  if (p.inkPass) return;
  p.rect(x0 - 8, -h * 0.28 + 4, x1 - x0 + 16, 3, SHADE, 0.15);
}

/** Flag on a pole: waves between the two frames. */
function flag(p: Pen, x: number, y: number, len: number, col: number, frame: number): void {
  const k = frame === 0 ? 1 : -1;
  p.poly([x + 2, y, x + len * 0.5, y + 4 * k - 2, x + len, y + 2 * k + 6, x + len * 0.5, y + 22 + 3 * k, x + 2, y + 24], col);
}

function seedWin(p: Pen, x: number, y: number, w: number, h: number, s: number): void {
  p.win(x, y, w, h, Math.min(w, h) * 0.3, s);
}

/**
 * Grandma in the open gate, right in front of the stopping car: red polka-dot headscarf, lavender dress,
 * white apron with flowers, glasses, both arms up waving (the frames swap the arm pose). `k` scales her
 * around her feet, so she reads as a person, not as a part of the house.
 */
function grandma(p: Pen, gx: number, frame: number, k: number): void {
  const X = (x: number): number => gx + x * k;
  const Y = (y: number): number => y * k;
  const P = (pts: readonly number[]): number[] => pts.map((v, i) => (i % 2 === 0 ? X(v) : Y(v)));
  const DRESS = 0x9b6bde;
  const SLEEVE = 0xc9a7ff;
  const SCARF = 0xe8445a;
  const HAIR = 0xe8e8f0;
  // arms: up in a wide wave, or a bit lower and further out
  const hands = frame === 0 ? [[-56, -176], [56, -176]] : [[-66, -150], [66, -150]];
  for (const [i, sx] of [-1, 1].entries()) {
    const [hx, hy] = hands[i];
    p.cap(X(18 * sx), Y(-106), X(hx), Y(hy), 7.5 * k, SLEEVE);
  }
  // shoes, skirt, bodice
  for (const sx of [-1, 1]) p.ell(X(13 * sx), Y(-4), 12 * k, 6 * k, 0x6b4a3a);
  p.poly(P([-40, -4, 40, -4, 25, -80, -25, -80]), DRESS);
  p.rrect(X(-23), Y(-122), 46 * k, 54 * k, 15 * k, SLEEVE);
  for (const [hx, hy] of hands) p.c(X(hx), Y(hy), 9.5 * k, SKIN);
  // headscarf behind the head, face, scarf front over the forehead
  p.ell(X(0), Y(-150), 31 * k, 29 * k, SCARF);
  p.c(X(0), Y(-142), 22 * k, SKIN);
  p.poly(P([...arcPts(0, -148, 30, 26, Math.PI, TAU, 13), 22, -150, -22, -150]), SCARF);
  // knot ends under the chin
  p.poly(P([-4, -122, -18, -108, -8, -104, 0, -118]), SCARF);
  p.poly(P([4, -122, 18, -108, 8, -104, 0, -118]), SCARF);
  if (p.inkPass) return;
  // apron with flowers, waist ribbon
  p.fill(P([-19, -6, 19, -6, 14, -76, -14, -76]), WHITE);
  p.stroke(P([-25, -78, 25, -78]), 0xdad2e8, 4 * k);
  for (const [x, y, col] of [[-6, -54, 0xff5d8f], [7, -36, 0xffd23f], [-5, -20, 0x6ba8ff]] as const) {
    for (let a = 0; a < 5; a++) p.dot(X(x + Math.cos((a * TAU) / 5) * 4), Y(y + Math.sin((a * TAU) / 5) * 4), 2.6 * k, col);
    p.dot(X(x), Y(y), 1.8 * k, WHITE);
  }
  p.rect(X(-40), Y(-12), 80 * k, 4 * k, SHADE, 0.12);
  // grey fringe under the scarf
  for (const sx of [-1, 1]) p.ell(X(11 * sx), Y(-152), 10 * k, 4.4 * k, HAIR);
  // polka dots on the scarf, the knot
  for (const [x, y] of [[-20, -160], [-6, -170], [10, -168], [22, -156], [-26, -146], [27, -142]]) p.dot(X(x), Y(y), 3 * k, WHITE, 0.9);
  p.c(X(0), Y(-118), 5 * k, 0xc93448);
  // face
  p.eyes(Y(-140), 9 * k, 4.8 * k, X(0));
  for (const sx of [-1, 1]) p.arc(X(9 * sx), Y(-140), 8 * k, 0, TAU, 0x7a5fa0, 1.8 * k, 0.9);
  p.stroke(P([-1.5, -141, 1.5, -141]), 0x7a5fa0, 1.6 * k, 0.9);
  p.smile(X(0), Y(-131), 8 * k, 2.6 * k);
  p.blush(Y(-130), 14 * k, 4.4 * k, X(0));
  p.dot(X(-12), Y(-108), 3 * k, WHITE, 0.6);
}

function drawGrandma(p: Pen, c: ArtCtx): void {
  // path, flower beds
  p.oval(0, 8, 70, 13, 0xe6c79a);
  p.oval(-250, 4, 130, 16, GRASS, 0.7);
  p.oval(280, 4, 120, 14, GRASS, 0.7);
  // tree on the left
  p.rect(-362, -118, 24, 118, 0x9b6a43);
  p.c(-350, -168, 58, 0x5fbf4d);
  p.c(-394, -132, 40, 0x4fae45);
  p.c(-306, -138, 42, 0x57b84a);
  // chimney, house
  p.rect(84, -336, 34, 90, 0xb4553d);
  p.rect(-170, -170, 340, 170, 0xfff1d6);
  p.poly([-224, -158, 224, -158, 142, -296, -142, -296], 0xd9534f);
  p.rrect(-152, -304, 304, 16, 7, 0xa13a37);
  p.rrect(-32, -108, 64, 108, 26, 0x9b6a43);
  seedWin(p, -142, -134, 62, 54, 3);
  seedWin(p, 80, -134, 62, 54, 4);
  p.rrect(-150, -78, 78, 16, 6, WOOD);
  p.rrect(72, -78, 78, 16, 6, WOOD);
  // fence with a gate opening
  pickets(p, -400, -102, 58, WHITE);
  pickets(p, 102, 400, 58, WHITE);
  p.rrect(-104, -76, 14, 76, 5, 0xe8d6b0);
  p.rrect(90, -76, 14, 76, 5, 0xe8d6b0);
  if (!p.inkPass) {
    p.stroke([-170, -158, -142, -296], 0xa13a37, 4, 0.5);
    p.rect(-170, -170, 340, 8, SHADE, 0.14);
    p.rect(118, -170, 52, 170, SHADE, 0.1);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) p.dot(-150 + r * 24 + i * 38, -178 - r * 38, 3, SHADE, 0.16);
    p.rect(-168, -168, 5, 164, WHITE, 0.4);
    // timber frame
    for (const x of [-170, -85, 85, 168]) p.rect(x - 3, -170, 6, 170, 0xa07a5a, 0.55);
    p.dot(18, -50, 3, 0xffd23f);
    p.rect(-32, -108, 64, 4, SHADE, 0.2);
    // shutters and flowers
    for (const [x, col] of [[-150, 0x4fae6a], [-80, 0x4fae6a], [76, 0x4fae6a], [146, 0x4fae6a]] as const) p.rrect(x, -130, 6, 46, 2, col);
    for (let i = 0; i < 6; i++) {
      p.dot(-142 + i * 13, -82 + (i % 2) * 2, 5, [0xff5d8f, 0xffd23f, 0xffffff][i % 3]);
      p.dot(80 + i * 13, -82 + (i % 2) * 2, 5, [0xffd23f, 0xff5d8f, 0xffffff][i % 3]);
    }
    // smoke from the chimney
    for (let i = 0; i < 3; i++) p.oval(104 + i * 14, -352 - i * 32, 15 + i * 5, 12 + i * 4, WHITE, 0.7 - i * 0.15);
    // flowers by the gate, apples
    for (let i = 0; i < 7; i++) p.dot(-64 + i * 20 + (i % 2) * 5, -8 - (i % 3) * 5, 4.5, [0xff5d8f, 0xffd23f, 0xff8a3d][i % 3]);
    for (const [x, y] of [[-370, -190], [-332, -160], [-388, -138], [-300, -156]]) p.dot(x, y, 5, 0xff4d5a);
    p.dot(-370, -202, 14, 0xffffff, 0.15);
    // sunflowers on the right
    for (let i = 0; i < 3; i++) {
      p.line(330 + i * 26, -10, 330 + i * 26, -70 - i * 12, 0x3fa34d, 5);
      p.dot(330 + i * 26, -76 - i * 12, 14, 0xffd23f);
      p.dot(330 + i * 26, -76 - i * 12, 6, 0x8a5a36);
    }
    if (c.night) p.glow(0, -60, 90, 0xffd668, 0.25);
  }
  grandma(p, 0, c.frame, 1.3);
}

function drawSea(p: Pen, c: ArtCtx): void {
  const k = c.frame === 0 ? 0 : 1;
  // the sea behind, the sand in front
  p.ell(0, -56, 440, 58, 0x4fb8ff);
  p.ell(0, -14, 450, 46, 0xffe2a8);
  // lighthouse on rocks (right)
  p.ell(250, -12, 86, 26, 0x9aa3b8);
  p.poly([224, -16, 276, -16, 264, -330, 236, -330], 0xfffaf0);
  p.rect(218, -342, 64, 14, 0x5b5f73);
  seedWin(p, 235, -376, 30, 34, -1);
  p.poly([230, -374, 270, -374, 250, -412], 0xff4d5a);
  p.c(250, -416, 5, 0x5b5f73);
  // umbrella (left)
  p.line(-170, 4, -170, -176, WOOD, 6);
  const dome: number[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI;
    dome.push(-170 + Math.cos(a) * 96, -172 + Math.sin(a) * 62);
  }
  p.poly(dome, 0xff4d5a);
  // sandcastle and bucket
  p.rect(10, -42, 74, 42, 0xf2c27a);
  p.rect(0, -66, 26, 66, 0xf2c27a);
  p.rect(68, -66, 26, 66, 0xf2c27a);
  p.poly([0, -66, 26, -66, 13, -92], 0xff8fab);
  p.poly([68, -66, 94, -66, 81, -92], 0x6ba8ff);
  p.rrect(-262, -4, 116, 22, 7, 0x4a90e2);
  p.c(-66, -26, 26, 0xffffff);
  if (p.inkPass) return;
  // sea shine and waves
  p.oval(0, -78, 360, 26, WHITE, 0.22);
  for (let i = 0; i < 6; i++) {
    const x = -380 + i * 150 + k * 24;
    p.stroke([x, -80, x + 14, -88, x + 30, -80, x + 44, -88, x + 60, -80], WHITE, 3.4, 0.7);
  }
  p.stroke([-440, -34, -340, -26, -240, -34, -120, -26, 0, -34, 140, -26, 260, -34, 360, -26, 440, -34], WHITE, 4, 0.7);
  // sailing boat
  p.poly([-330, -82, -270, -82, -280, -66, -320, -66], 0xff8a3d);
  p.fill([-300, -90, -300, -148, -262, -96], WHITE);
  p.fill([-306, -90, -306, -134, -332, -94], 0xffd23f);
  p.line(-302, -84, -302, -152, WOOD, 3);
  // sand speckles
  for (let i = 0; i < 18; i++) p.dot(-380 + ((i * 97) % 760), -4 + ((i * 53) % 34), 2.4, 0xd9b072, 0.7);
  // lighthouse stripes and light
  for (let b = 0; b < 4; b++) {
    const y0 = -40 - b * 74;
    const y1 = y0 - 38;
    const hw = (y: number): number => 26 - (14 * (-16 - y)) / 314;
    p.fill([250 - hw(y0), y0, 250 + hw(y0), y0, 250 + hw(y1), y1, 250 - hw(y1), y1], 0xff4d5a);
  }
  p.fill([258, -16, 276, -16, 264, -330, 254, -330], SHADE, 0.12);
  p.rrect(242, -52, 16, 34, 6, 0x6e4630);
  p.fill(k === 0 ? [250, -358, 640, -400, 640, -318] : [250, -358, -140, -400, -140, -318], 0xfff2b0, c.night ? 0.3 : 0.13);
  p.glow(250, -358, c.night ? 70 : 34, 0xfff2b0, c.night ? 0.6 : 0.3);
  // umbrella stripes
  for (let i = 0; i < 7; i += 2) {
    const a0 = Math.PI + (i / 7) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 7) * Math.PI;
    p.fill([-170, -172, -170 + Math.cos(a0) * 96, -172 + Math.sin(a0) * 62, -170 + Math.cos((a0 + a1) / 2) * 96, -172 + Math.sin((a0 + a1) / 2) * 62, -170 + Math.cos(a1) * 96, -172 + Math.sin(a1) * 62], WHITE);
  }
  p.dot(-170, -236, 5, 0xffd23f);
  // towel stripes, beach ball
  for (let i = 0; i < 4; i++) p.rect(-250 + i * 28, -2, 14, 18, WHITE, 0.55);
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4;
    p.fill([-66, -26, -66 + Math.cos(a) * 26, -26 + Math.sin(a) * 26, -66 + Math.cos(a + 0.8) * 26, -26 + Math.sin(a + 0.8) * 26], [0xff4d5a, 0x4a90e2][i % 2]);
  }
  // sandcastle windows / door
  p.rrect(36, -30, 20, 30, 8, 0xd9a35a);
  p.stroke([-4, -50, 30, -50], 0xd9a35a, 3);
  p.line(81, -92, 81, -108, WOOD, 2.4);
  p.fill([82, -108, 98, -103, 82, -98], 0xff4d5a);
  p.dot(4, 34, 4, 0xff8fab);
  p.dot(-110, 2, 5, 0xff8fab);
}

function tower(p: Pen, x: number, h: number, w: number, roofCol: number, wall: number): void {
  p.rect(x - w / 2, -h, w, h, wall);
  p.rect(x - w / 2 - 8, -h - 8, w + 16, 16, wall);
  p.poly([x - w / 2 - 14, -h - 6, x + w / 2 + 14, -h - 6, x, -h - 124], roofCol);
}

function drawCastle(p: Pen, c: ArtCtx): void {
  const wall = 0xe8defa;
  // curtain wall with battlements
  for (let x = -330; x < 320; x += 48) p.rect(x, -162, 28, 34, wall);
  p.rect(-330, -134, 660, 134, wall);
  // keep
  for (let x = -110; x < 100; x += 44) p.rect(x, -352, 28, 30, 0xffe3ef);
  p.rect(-114, -330, 228, 200, 0xffe3ef);
  p.poly([-100, -352, 100, -352, 0, -478], 0x6ba8ff);
  p.line(0, -476, 0, -510, WOOD, 4);
  // side towers
  tower(p, -250, 270, 92, 0xe65c9c, 0xdcd6f0);
  tower(p, 250, 270, 92, 0x9b6bde, 0xdcd6f0);
  // gate arch and drawbridge
  const arch: number[] = [-52, 0, -52, -72];
  for (let i = 1; i < 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    arch.push(Math.cos(a) * 52, -72 + Math.sin(a) * 52);
  }
  arch.push(52, -72, 52, 0);
  p.poly([-58, 2, 58, 2, 78, 34, -78, 34], 0x9b6a43);
  p.poly(arch, 0x4b3466);
  seedWin(p, -22, -300, 44, 66, 5);
  seedWin(p, -22, -222, 44, 54, 6);
  seedWin(p, -268, -200, 36, 52, 7);
  seedWin(p, 232, -200, 36, 52, 8);
  flag(p, 0, -508, 54, 0xff4d5a, c.frame);
  flag(p, -250, -394, 46, 0xffd23f, c.frame);
  flag(p, 250, -394, 46, 0x3cc0b0, c.frame);
  p.line(-250, -388, -250, -420, WOOD, 3.4);
  p.line(250, -388, 250, -420, WOOD, 3.4);
  if (p.inkPass) return;
  // stone courses, shading
  for (let y = -150; y < -8; y += 22) p.stroke([-326, y, -64, y], SHADE, 1.6, 0.1);
  for (let y = -150; y < -8; y += 22) p.stroke([64, y, 326, y], SHADE, 1.6, 0.1);
  for (let y = -316; y < -140; y += 26) p.stroke([-110, y, 110, y], SHADE, 1.6, 0.1);
  p.rect(60, -330, 54, 200, SHADE, 0.1);
  p.rect(-326, -134, 652, 6, SHADE, 0.14);
  p.rect(-110, -326, 4, 190, WHITE, 0.4);
  for (const x of [-250, 250]) {
    p.rect(x + 20, -270, 26, 270, SHADE, 0.12);
    p.rect(x - 40, -266, 4, 262, WHITE, 0.35);
    for (let y = -250; y < -10; y += 24) p.stroke([x - 44, y, x + 44, y], SHADE, 1.6, 0.1);
  }
  p.fill([-100, -352, -20, -352, -36, -392, -4, -440, 0, -478], WHITE, 0.2);
  p.fill([100, -352, 0, -478, 30, -380], SHADE, 0.14);
  for (const [x, col] of [[-250, 0xe65c9c], [250, 0x9b6bde]] as const) {
    p.fill([x + 14, -396, x + 62, -270, x + 62, -270, x + 12, -270], SHADE, 0.12);
    for (let i = 0; i < 4; i++) p.dot(x - 30 + i * 20, -276, 3, WHITE, 0.45);
    p.dot(x, -300, 3, col, 0);
  }
  // portcullis, gate lights
  for (let x = -40; x <= 40; x += 20) p.line(x, -100, x, -4, 0xffd23f, 2.4);
  for (let y = -80; y < 0; y += 26) p.stroke([-46, y, 46, y], 0xffd23f, 2.4);
  // bunting between towers
  const pts: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const x = -300 + i * 60;
    pts.push(x, -120 + Math.sin((i / 10) * Math.PI) * 18);
  }
  p.stroke(pts, SHADE, 2, 0.6);
  for (let i = 0; i < 10; i++) {
    const x = -270 + i * 60;
    const y = -120 + Math.sin(((i + 0.5) / 10) * Math.PI) * 18;
    p.fill([x - 11, y - 2, x + 11, y - 2, x, y + 20], [0xff4d5a, 0xffd23f, 0x4fd35f, 0x6ba8ff, 0xc084fc][i % 5]);
  }
  p.dot(-250, -300, 0, 0xffffff);
  if (c.night) {
    p.glow(0, -250, 100, 0xffd668, 0.25);
    p.glow(0, -50, 60, 0xffd668, 0.3);
  }
  // red carpet over the bridge
  p.fill([-26, 2, 26, 2, 40, 32, -40, 32], 0xe8445a);
}

function drawCandy(p: Pen, c: ArtCtx): void {
  const k = c.frame;
  p.oval(0, 6, 430, 28, 0xffe1ef);
  // lollipops
  for (const [x, col] of [[-350, 0xff6b9a], [350, 0x6ba8ff]] as const) {
    p.line(x, 0, x, -150, 0xfff1d6, 7);
    p.c(x, -190, 48, col);
  }
  // candy canes
  for (const x of [-228, 232]) {
    p.line(x, 0, x, -176, WHITE, 16);
    p.arc(x + 24, -176, 24, Math.PI, TAU, WHITE, 16);
  }
  // chimney (cupcake), house
  p.rect(74, -318, 40, 90, 0xfff1d6);
  p.ell(94, -322, 34, 16, 0xff8fab);
  p.rect(-150, -150, 300, 150, 0xc98a52);
  p.poly([-194, -140, 194, -140, 116, -274, -116, -274], 0xff8fab);
  p.rrect(-36, -112, 72, 112, 34, 0x8e6bd8);
  p.c(-100, -88, 28, 0x6ba8ff);
  p.c(100, -88, 28, 0xffd23f);
  // gingerbread man waving
  const hy = k === 0 ? -108 : -90;
  p.cap(176, -66, 220, hy, 7, 0xb87238);
  p.cap(176, -66, 156, -34, 7, 0xb87238);
  p.cap(190, -26, 196, 0, 8, 0xb87238);
  p.cap(204, -26, 214, 0, 8, 0xb87238);
  p.rrect(182, -80, 40, 62, 16, 0xb87238);
  p.c(202, -100, 22, 0xb87238);
  if (p.inkPass) return;
  p.rect(-150, -150, 300, 8, SHADE, 0.14);
  p.rect(104, -150, 46, 150, SHADE, 0.1);
  // icing drips on the roof edge and the walls
  for (let i = 0; i < 12; i++) {
    const x = -186 + i * 32;
    p.fill([x, -142, x + 28, -142, x + 28, -130 - (i % 3) * 6, x + 14, -120 - (i % 3) * 6, x, -130], WHITE);
  }
  // roof stripes and tiles
  for (let i = 0; i < 4; i++) {
    const y = -150 - i * 30;
    const hw = 190 - ((y + 140) * -1) * 0.56 - 0;
    p.stroke([-hw, y, hw, y], WHITE, 6, 0.85);
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) p.dot(-120 + r * 22 + i * 44, -170 - r * 34, 5, [0xffd23f, 0x6ba8ff, 0xffffff][(i + r) % 3]);
  // door swirl and window sprinkles
  for (let i = 0; i < 3; i++) p.arc(0, -76, 8 + i * 9, 0.2 + i, 3.4 + i, WHITE, 3, 0.9);
  p.dot(26, -62, 3.2, 0xffd23f);
  for (const [x, col] of [[-100, 0x6ba8ff], [100, 0xffd23f]] as const) {
    p.dot(x - 8, -98, 5, WHITE, 0.55);
    for (let i = 0; i < 5; i++) p.dot(x - 14 + i * 7, -76 + (i % 2) * 6, 2.2, i % 2 ? 0xff4d5a : WHITE);
    p.dot(x, -88, 0, col);
  }
  // chimney stripes + cherry
  for (let y = -312; y < -230; y += 18) p.stroke([74, y, 114, y + 10], 0xff4d5a, 5, 0.9);
  p.dot(94, -342, 8, 0xff4d5a);
  p.dot(91, -345, 2.6, WHITE, 0.8);
  // cane stripes, lollipop swirls
  for (const x of [-228, 232]) for (let y = -10; y > -176; y -= 24) p.stroke([x - 8, y, x + 8, y - 14], 0xff4d5a, 5);
  for (const [x, col] of [[-350, 0xff6b9a], [350, 0x6ba8ff]] as const) {
    for (let i = 0; i < 3; i++) p.arc(x, -190, 12 + i * 12, i, 3.8 + i, i % 2 ? WHITE : 0xffd23f, 5, 0.95);
    p.dot(x - 20, -214, 6, WHITE, 0.4);
    p.dot(x, -190, 0, col);
  }
  // gingerbread face and buttons
  p.eyes(-102, 8, 3.2, 202);
  p.smile(202, -92, 8, 2.4);
  for (let i = 0; i < 3; i++) p.dot(202, -66 + i * 14, 3.2, [0xff4d5a, 0x4fd35f, 0x6ba8ff][i]);
  p.stroke([182, -72, 222, -72], WHITE, 3);
  // gumdrops
  for (const [x, y, col] of [[-290, 2, 0x4fd35f], [-130, 6, 0xff4d5a], [135, 8, 0xc084fc], [300, 4, 0xffd23f], [-60, 10, 0x6ba8ff]] as const) {
    p.fill([x - 16, y, x - 14, y - 12, x, y - 18, x + 14, y - 12, x + 16, y], col);
    p.dot(x - 6, y - 10, 2.6, WHITE, 0.6);
  }
  p.dot(0, -300, 0, 0xffffff);
  if (c.night) p.glow(0, -60, 90, 0xffd668, 0.22);
}

/** Cow, pig, sheep or hen standing at x; the frames nod their heads. */
function animal(p: Pen, kind: 'cow' | 'pig' | 'sheep' | 'hen', x: number, frame: number): void {
  const nod = frame === 0 ? 0 : 7;
  if (kind === 'cow') {
    for (const lx of [-30, -12, 14, 32]) p.cap(x + lx, -34, x + lx, -2, 6, WHITE);
    p.ell(x, -56, 50, 32, WHITE);
    p.cap(x - 52, -64, x - 62, -36, 3.4, 0x3a2b4d);
    p.ell(x + 54, -72 + nod, 25, 22, WHITE);
    p.ell(x + 66, -62 + nod, 14, 11, 0xffb3c7);
    p.cap(x + 48, -92 + nod, x + 44, -104 + nod, 3.4, 0xfff1d6);
    p.cap(x + 62, -92 + nod, x + 66, -104 + nod, 3.4, 0xfff1d6);
    if (p.inkPass) return;
    p.dot(x - 18, -62, 11, 0x3a2b4d);
    p.dot(x + 14, -50, 9, 0x3a2b4d);
    p.dot(x + 30, -74, 7, 0x3a2b4d);
    p.dot(x + 50, -76 + nod, 3.2, EYE);
    p.dot(x + 63, -62 + nod, 1.8, SHADE);
    p.dot(x + 69, -62 + nod, 1.8, SHADE);
    p.dot(x + 38, -86 + nod, 6, 0x3a2b4d);
  } else if (kind === 'pig') {
    for (const lx of [-18, 14]) p.cap(x + lx, -22, x + lx, -2, 5.4, 0xffa3bd);
    p.ell(x, -36, 36, 25, 0xffb3c7);
    p.ell(x + 36, -40 + nod * 0.6, 19, 17, 0xffb3c7);
    p.poly([x + 28, -54 + nod * 0.6, x + 36, -66 + nod * 0.6, x + 42, -52 + nod * 0.6], 0xff8fab);
    p.ell(x + 50, -36 + nod * 0.6, 9, 7, 0xff8fab);
    if (p.inkPass) return;
    p.dot(x + 36, -46 + nod * 0.6, 2.6, EYE);
    p.dot(x + 47, -36 + nod * 0.6, 1.4, SHADE);
    p.dot(x + 53, -36 + nod * 0.6, 1.4, SHADE);
    p.stroke([x - 34, -42, x - 46, -48, x - 40, -56, x - 48, -60], 0xff8fab, 3.2);
  } else if (kind === 'sheep') {
    for (const lx of [-16, 14]) p.cap(x + lx, -24, x + lx, -2, 4.4, 0x4a4a5a);
    p.c(x - 18, -42, 22, WHITE);
    p.c(x + 10, -46, 24, WHITE);
    p.c(x - 4, -60, 22, WHITE);
    p.c(x - 4, -32, 22, WHITE);
    p.ell(x + 34, -48 + nod * 0.7, 14, 16, 0x4a4a5a);
    if (p.inkPass) return;
    p.dot(x + 38, -52 + nod * 0.7, 2.8, WHITE);
    p.dot(x + 39, -52 + nod * 0.7, 1.4, EYE);
    for (let i = 0; i < 5; i++) p.dot(x - 30 + i * 14, -50 + (i % 2) * 14, 8, SHADE, 0.07);
  } else {
    p.poly([x + 14, -34, x + 34, -52, x + 38, -34], 0xfff1d6);
    p.ell(x, -26, 22, 18, WHITE);
    p.c(x + 18, -48 + nod * 0.6, 11, WHITE);
    p.poly([x + 27, -50 + nod * 0.6, x + 38, -46 + nod * 0.6, x + 27, -43 + nod * 0.6], 0xffa03a);
    p.cap(x - 4, -10, x - 4, -1, 2.4, 0xffa03a);
    p.cap(x + 8, -10, x + 8, -1, 2.4, 0xffa03a);
    if (p.inkPass) return;
    p.dot(x + 17, -50 + nod * 0.6, 2, EYE);
    p.dot(x + 16, -61 + nod * 0.6, 4, 0xff4d5a);
    p.dot(x + 21, -60 + nod * 0.6, 4, 0xff4d5a);
  }
}

function drawFarm(p: Pen, c: ArtCtx): void {
  const k = c.frame;
  p.oval(0, 6, 440, 26, GRASS, 0.7);
  // tree (left)
  p.rect(-392, -100, 22, 100, 0x9b6a43);
  p.c(-382, -146, 52, 0x5fbf4d);
  p.c(-420, -112, 34, 0x4fae45);
  // barn
  p.rect(-190, -168, 220, 168, 0xd9433f);
  p.poly([-222, -158, -190, -214, -120, -262, -40, -262, 30, -214, 62, -158], 0x6b6280);
  p.rect(-112, -214, 44, 38, 0x3a2b4d);
  // silo
  p.rrect(78, -250, 62, 250, 8, 0xc9d3e6);
  p.ell(109, -250, 31, 26, 0xaab6d0);
  // fence and haybales
  pickets(p, 6 + 70, 410, 52, 0xfff1d6, 34);
  p.c(-250, -32, 30, 0xf2c14e);
  p.c(-214, -28, 26, 0xe9b43c);
  // weather vane
  p.line(-80, -262, -80, -298, 0x5b5f73, 3);
  p.poly([-96, -286, -64, -286, -80, -300], 0x5b5f73);
  animal(p, 'cow', 170, k);
  animal(p, 'pig', 282, k === 0 ? 1 : 0);
  animal(p, 'sheep', 350, k);
  animal(p, 'hen', -20, k === 0 ? 1 : 0);
  if (p.inkPass) return;
  p.rect(-190, -168, 220, 8, SHADE, 0.16);
  p.rect(2, -168, 28, 168, SHADE, 0.12);
  for (let x = -182; x < 28; x += 22) p.stroke([x, -160, x, -4], SHADE, 1.6, 0.12);
  // doors with white frame and cross
  p.rect(-142, -112, 104, 112, 0xb23a3a);
  p.stroke([-142, -112, -38, -112, -38, 0, -142, 0], WHITE, 6, 0.95, true);
  p.stroke([-142, -112, -38, 0], WHITE, 6, 0.95);
  p.stroke([-38, -112, -142, 0], WHITE, 6, 0.95);
  p.stroke([-90, -112, -90, 0], WHITE, 4, 0.9);
  // hay loft
  p.stroke([-112, -214, -68, -214, -68, -176, -112, -176], WHITE, 5, 0.95, true);
  for (let i = 0; i < 6; i++) p.stroke([-108 + i * 7, -178, -104 + i * 7, -194], 0xf2c14e, 3);
  // roof lines
  p.stroke([-222, -158, 62, -158], SHADE, 3, 0.2);
  for (let i = 0; i < 6; i++) p.stroke([-210 + i * 46, -160, -190 + i * 40, -258], SHADE, 1.6, 0.1);
  // silo rings, rooftop
  for (let y = -220; y < -10; y += 30) p.stroke([80, y, 138, y], SHADE, 2, 0.14);
  p.rect(124, -250, 14, 250, SHADE, 0.1);
  p.rect(84, -246, 4, 240, WHITE, 0.4);
  // haybale lines, grass
  p.stroke([-278, -32, -222, -32], 0xc8941e, 2, 0.8);
  p.stroke([-250, -60, -250, -4], 0xc8941e, 2, 0.8);
  p.stroke([-214, -28, -214, -2], 0xc8941e, 2, 0.8);
  for (let i = 0; i < 6; i++) p.dot(-120 + i * 70, 6 + (i % 2) * 6, 4, [0xffd23f, 0xff5d8f][i % 2], 0.9);
  p.dot(-70, -86, 0, WHITE);
  if (c.night) p.glow(-90, -60, 90, 0xffd668, 0.18);
}

const DEST = { shadow: 360, frames: 2, fps: 2.5, ink: 4.5 } as const;

export const TRIP_ART: ArtRegistry = {
  'dest:grandma': { draw: drawGrandma, night: true, ...DEST },
  'dest:sea': { draw: drawSea, night: true, ...DEST },
  'dest:castle': { draw: drawCastle, night: true, ...DEST },
  'dest:candy': { draw: drawCandy, night: true, ...DEST },
  'dest:farm': { draw: drawFarm, night: true, ...DEST },
  'dest:shop': { draw: drawShop, night: true, ...DEST },
  'dest:park': { draw: drawPark, night: true, ...DEST },
  'dest:space': { draw: drawSpace, night: true, ...DEST },
  'dest:zoo': { draw: drawZoo, night: true, ...DEST },
  'dest:aqua': { draw: drawAqua, night: true, ...DEST },
};
