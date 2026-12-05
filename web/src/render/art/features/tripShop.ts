/** «Подорож» destination: the shop at the end of the road (key 'dest:shop'). Drawn with Pen, origin = ground point, Y down. */

import type { Pen } from '../Pen';
import { arcPts, SKIN, WOOD } from '../Pen';
import type { ArtCtx } from '../types';

const SHADE = 0x2a2140;
const WHITE = 0xffffff;
const RED = 0xff4d5a;
const CRATE = 0xe0a85c;

/** Striped scalloped awning, x from x0, n stripes of width w, top y, bottom y. */
function awning(p: Pen, x0: number, n: number, w: number, yTop: number, yBot: number): void {
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w;
    const b = a + w;
    // the awning flares out towards the bottom
    const flare = (x: number): number => x * 1.06;
    const cx = flare((a + b) / 2);
    const pts = [a * 0.94, yTop, b * 0.94, yTop, flare(b), yBot, ...arcPts(cx, yBot, (flare(b) - flare(a)) / 2, 17, 0, Math.PI, 9).slice(2), flare(a), yBot];
    p.poly(pts, i % 2 === 0 ? RED : WHITE);
  }
}

function crate(p: Pen, x: number, w: number, h: number): void {
  p.rrect(x, -h, w, h, 5, CRATE);
}

function crateDetails(p: Pen, x: number, w: number, h: number): void {
  p.rect(x + 4, -h * 0.55, w - 8, 3, SHADE, 0.2);
  p.rect(x + 4, -h * 0.2, w - 8, 3, SHADE, 0.2);
  p.rect(x + 3, -h + 3, 4, h - 6, WHITE, 0.3);
}

function balloon(p: Pen, x: number, y: number, col: number, k: number): void {
  p.ell(x, y, 21, 26, col);
  p.poly([x - 4, y + 25, x + 4, y + 25, x, y + 33], col);
}

function pennantRow(p: Pen, x0: number, x1: number, y: number, k: number): void {
  const cols = [0xffd23f, 0x4fb8ff, 0xff8fab, 0x6ee06a];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    const sag = Math.sin(((i + 0.5) / n) * Math.PI) * 8;
    p.fill([x - 11, y + sag - 1, x + 11, y + sag - 1, x + k * 2, y + sag + 22], cols[i % 4]);
  }
}

function shopkeeper(p: Pen, gx: number, frame: number): void {
  const hand = frame === 0 ? [gx + 50, -166] : [gx + 62, -146];
  // legs, shoes
  p.cap(gx - 11, -40, gx - 11, -8, 8, 0x4a6fd0);
  p.cap(gx + 11, -40, gx + 11, -8, 8, 0x4a6fd0);
  p.ell(gx - 14, -2, 12, 6, 0x6e4630);
  p.ell(gx + 14, -2, 12, 6, 0x6e4630);
  // arms
  p.cap(gx - 20, -104, gx - 28, -70, 7, 0xfff1d6);
  p.c(gx - 28, -64, 8, SKIN);
  p.cap(gx + 20, -104, hand[0], hand[1], 7, 0xfff1d6);
  p.c(hand[0], hand[1], 9, SKIN);
  // body and apron
  p.rrect(gx - 24, -122, 48, 84, 14, 0xfff1d6);
  p.rrect(gx - 20, -108, 40, 70, 10, 0x3cc08a);
  // head
  p.c(gx, -146, 25, SKIN);
  // cap
  p.poly([gx - 25, -156, gx - 18, -184, gx + 18, -184, gx + 25, -156], RED);
  p.rrect(gx - 28, -162, 56, 10, 5, 0xc83a46);
  if (p.inkPass) return;
  p.stroke([gx - 8, -184, gx - 8, -162], WHITE, 3, 0.7);
  p.stroke([gx + 8, -184, gx + 8, -162], WHITE, 3, 0.7);
  // apron pocket and strap
  p.rrect(gx - 12, -76, 24, 16, 4, 0x2f9e6b);
  p.stroke([gx - 12, -108, gx - 18, -122], 0x2f9e6b, 3);
  p.stroke([gx + 12, -108, gx + 18, -122], 0x2f9e6b, 3);
  p.dot(gx, -98, 5, 0xffd23f);
  // face
  p.eyes(-144, 9, 4.6, gx);
  p.smile(gx, -134, 9, 2.4);
  p.blush(-134, 15, 4.2, gx);
  p.dot(gx - 12, -98, 3, WHITE, 0.4);
}

function drawShop(p: Pen, c: ArtCtx): void {
  const k = c.frame === 0 ? 1 : -1;
  const WALL = 0xfff1d6;

  // --- building: wall, cornice, sign -------------------------------------------
  p.rect(-232, -262, 464, 262, WALL);
  p.rrect(-246, -278, 492, 28, 9, 0xd9534f);
  // shop sign (board with a lighter plate)
  p.rrect(-176, -362, 352, 92, 16, 0x2f9e6b);
  p.rrect(-160, -350, 320, 68, 11, 0xfff7e0);
  // windows
  p.win(-222, -156, 84, 108, 12, -1);
  p.win(138, -156, 84, 108, 12, -1);
  p.rrect(-232, -48, 104, 18, 6, WOOD);
  p.rrect(128, -48, 104, 18, 6, WOOD);
  // door
  p.rrect(-52, -162, 104, 162, 14, 0x2f9e6b);
  p.win(-40, -148, 80, 112, 10, -1);
  // awning
  awning(p, -260, 10, 52, -240, -190);
  // mat
  p.rrect(-48, -4, 96, 12, 6, 0xe2573f);

  // --- crates / stalls ------------------------------------------------------------
  // left stall: apples, oranges, bananas
  crate(p, -430, 84, 46);
  crate(p, -342, 84, 46);
  // right stall
  crate(p, 252, 84, 46);
  crate(p, 342, 90, 46);
  // fruit on the left
  const apples: number[][] = [[-418, -52], [-396, -56], [-374, -52], [-408, -70], [-384, -72]];
  for (const [x, y] of apples) p.c(x, y, 13, RED);
  const oranges: number[][] = [[-328, -52], [-306, -56], [-284, -52], [-318, -70], [-294, -72]];
  for (const [x, y] of oranges) p.c(x, y, 13, 0xff9a2e);
  // bananas hanging on the front crate
  p.arc(-300, -88, 20, 0.2, 2.5, 0xffd23f, 9);
  // watermelons and carrots on the right
  p.ell(278, -62, 24, 20, 0x3fb34f);
  p.ell(318, -60, 22, 19, 0x3fb34f);
  p.c(298, -92, 20, 0x3fb34f);
  // carrots
  for (let i = 0; i < 5; i++) {
    const x = 356 + i * 16;
    p.poly([x - 7, -50, x + 7, -50, x + (i - 2) * 1.5, -96 + (i % 2) * 8], 0xff8a2e);
  }
  // balloons on the right stall pole
  const sway = k * 3;
  p.line(430, -50, 430, -112, WOOD, 4);
  balloon(p, 398 + sway, -178, 0xff4d5a, k);
  balloon(p, 430 - sway, -206, 0x4fb8ff, k);
  balloon(p, 462 + sway, -172, 0xffd23f, k);
  // shopping cart in front of the left window
  p.poly([-196, -92, -108, -92, -120, -44, -184, -44], 0xb9c2d6);
  p.line(-196, -92, -214, -112, 0x8d96ad, 5);
  p.c(-178, -26, 9, 0x4a4a62);
  p.c(-126, -26, 9, 0x4a4a62);
  p.rrect(-190, -50, 76, 8, 3, 0x8d96ad);

  // shopkeeper to the right of the door
  shopkeeper(p, 92, c.frame);

  if (p.inkPass) return;

  // --- details ------------------------------------------------------------------------
  // wall shading, brick hint, cornice stripe
  p.rect(-232, -262, 464, 8, SHADE, 0.14);
    for (let i = 0; i < 12; i++) p.dot(-228 + i * 42, -266, 3, WHITE, 0.55);
  // string pennants under the sign
  pennantRow(p, -168, 168, -264, k);

  // sign pictograms: apple, basket, carrot
  // apple
  p.c(-98, -312, 21, RED);
  p.c(-88, -312, 19, RED);
  p.oval(-104, -318, 5, 8, WHITE, 0.45);
  p.stroke([-94, -334, -90, -346], WOOD, 4);
  p.fill([-90, -338, -74, -346, -76, -332], 0x3fb34f);
  // basket with goods
  p.c(-12, -322, 11, RED);
  p.c(10, -324, 11, 0xffd23f);
  p.c(0, -334, 11, 0x6ee06a);
  p.poly([-36, -312, 36, -312, 28, -290, -28, -290], 0xe0a85c);
  p.stroke([-36, -312, 36, -312], WOOD, 4);
  p.stroke([-14, -310, -10, -292], WOOD, 2, 0.7);
  p.stroke([6, -310, 10, -292], WOOD, 2, 0.7);
  p.arc(0, -312, 34, Math.PI * 1.06, Math.PI * 1.94, WOOD, 4);
  // milk bottle
  p.rrect(80, -322, 36, 38, 8, 0xe8f6ff);
  p.rrect(88, -340, 20, 20, 5, 0xe8f6ff);
  p.rect(86, -344, 24, 7, RED);
  p.rect(82, -312, 32, 14, 0x4fb8ff);
  p.dot(86, -318, 2.4, WHITE, 0.9);
  // sign border bulbs
  for (let i = 0; i < 13; i++) {
    const x = -160 + i * 26.7;
    p.dot(x, -356, 3.4, 0xffd23f);
    p.dot(x, -276, 3.4, 0xffd23f);
  }


  // window shelves and goods
  for (const wx of [-222, 138]) {
    const goods: number[][] = [
      [RED, 0xffd23f, 0x4fb8ff, 0x6ee06a, 0xff8fab, 0xff9a2e],
      [0x9b6bde, 0xff9a2e, 0xff4d5a, 0xffd23f, 0x4fb8ff, 0x6ee06a],
    ];
    for (let row = 0; row < 2; row++) {
      const sy = -118 + row * 52;
      p.rect(wx + 6, sy, 72, 5, WOOD);
      for (let i = 0; i < 3; i++) {
        const gxp = wx + 12 + i * 22;
        const col = goods[row][i];
        if ((i + row) % 3 === 0) {
          // bottle
          p.rrect(gxp, sy - 28, 14, 28, 4, col);
          p.rect(gxp + 4, sy - 36, 6, 9, WHITE);
        } else if ((i + row) % 3 === 1) {
          // box
          p.rrect(gxp - 2, sy - 24, 20, 24, 3, col);
          p.rect(gxp, sy - 14, 16, 5, WHITE, 0.6);
        } else {
          // can
          p.rrect(gxp, sy - 22, 17, 22, 3, col);
          p.rect(gxp, sy - 16, 17, 4, WHITE, 0.55);
        }
      }
    }
    p.rect(wx + 8, -150, 4, 98, WHITE, 0.35);
  }

  // door details: glass reflection, handle, crossbar
  p.stroke([-26, -140, -14, -140, -34, -112], WHITE, 6, 0.55);
  p.rrect(30, -86, 5, 36, 2, 0xffd23f);
  p.rrect(-35, -86, 5, 36, 2, 0xffd23f);
  p.rect(-48, -44, 96, 5, SHADE, 0.15);
  p.rect(-44, -26, 88, 3, SHADE, 0.1);
  // open sign on the door
  p.star(0, -80, 14, 0.5, 0xffd23f);

  crateDetails(p, -430, 84, 46);
  crateDetails(p, -342, 84, 46);
  crateDetails(p, 252, 84, 46);
  crateDetails(p, 342, 90, 46);

  // fruit highlights
  for (const [x, y] of apples) {
    p.dot(x - 4, y - 5, 3, WHITE, 0.6);
    p.stroke([x, y - 12, x + 2, y - 17], 0x6e4630, 2);
  }
  for (const [x, y] of oranges) p.dot(x - 4, y - 5, 3, WHITE, 0.6);
  p.fill([-312, -66, -296, -68, -302, -58], 0xff9a2e);
  // melon stripes
  for (const [mx, my, rx, ry] of [[278, -62, 24, 20], [318, -60, 22, 19], [298, -92, 20, 20]]) {
    for (let i = -1; i <= 1; i++) p.stroke([mx + i * rx * 0.5, my - ry * 0.85, mx + i * rx * 0.7, my, mx + i * rx * 0.5, my + ry * 0.85], 0x2a8a3a, 3, 0.7);
    p.dot(mx - rx * 0.4, my - ry * 0.4, 3.4, WHITE, 0.5);
  }
  // carrot lines and leaves
  for (let i = 0; i < 5; i++) {
    const x = 356 + i * 16;
    p.stroke([x - 3, -62, x + 3, -62], 0xd9661a, 2, 0.7);
    p.stroke([x - 2, -78, x + 2, -78], 0xd9661a, 2, 0.7);
    p.stroke([x, -96 + (i % 2) * 8, x - 5, -110, x, -102, x + 1, -116, x + 4, -104, x + 8, -108], 0x3fb34f, 3);
  }
  // price tags
  p.rrect(-380, -22, 30, 16, 4, WHITE);
  p.dot(-372, -14, 3, RED);
  p.rrect(284, -22, 30, 16, 4, WHITE);
  p.dot(292, -14, 3, 0xff9a2e);
  // banana ends
  p.dot(-298 + 20 * Math.cos(0.2), -88 + 20 * Math.sin(0.2), 3, 0x6e4630);
  // balloon shine and strings
  const sway2 = k * 3;
  const bals: [number, number, number][] = [[398 + sway2, -178, 0], [430 - sway2, -206, 1], [462 + sway2, -172, 2]];
  for (const [bx, by] of bals) {
    p.stroke([bx, by + 33, (bx + 430) / 2 + k * 2, by + 60, 430, -112], 0x6e4630, 1.6, 0.8);
    p.dot(bx - 7, by - 9, 5, WHITE, 0.55);
  }
  // cart mesh and basket handle
  for (let i = 1; i < 4; i++) p.stroke([-196 + i * 22, -92, -192 + i * 18, -44], 0x8d96ad, 2);
  p.stroke([-190, -68, -114, -68], 0x8d96ad, 2);
  p.dot(-178, -26, 3, 0xb9c2d6);
  p.dot(-126, -26, 3, 0xb9c2d6);
  p.c(-168, -100, 8, RED);
  p.c(-150, -102, 8, 0xffd23f);
  p.c(-132, -100, 8, 0x6ee06a);
  p.dot(-170, -103, 2.6, WHITE, 0.6);

  if (c.night) {
    p.glow(0, -90, 120, 0xffd668, 0.3);
    p.glow(0, -312, 150, 0xffd668, 0.25);
    p.glow(-140, -100, 70, 0xffd668, 0.2);
    p.glow(140, -100, 70, 0xffd668, 0.2);
  }
}

export { drawShop };
