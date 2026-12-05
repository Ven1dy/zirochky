/** «Подорож» destination: the spaceport at the end of the road (key 'dest:space'). Drawn with Pen, origin = ground point, Y down. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { EYE, GLASS, SKIN, SNOW } from '../Pen';
import type { ArtCtx } from '../types';

const SHADE = 0x2a2140;
const WHITE = 0xffffff;
const RED = 0xff5a5a;
const YELLOW = 0xffd23f;
const BLUE = 0x4db8ff;
const DBLUE = 0x3d8bff;
const ORANGE = 0xff9a3c;
const PINK = 0xff6fa5;
const PURPLE = 0xb583ff;
const GREY = 0xc9cfe0;
const ROCK = 0xe0734a;
const ROCK2 = 0xc25a3a;
const SAND = 0xf2bf8c;

function mesa(p: Pen, x: number, w: number, h: number, lean: number): void {
  p.poly([x - w / 2, 4, x - w / 2 + lean, -h * 0.55, x - w / 2 + lean + 8, -h, x + w / 2 - 10 + lean, -h, x + w / 2 + lean * 0.4, -h * 0.5, x + w / 2, 4], ROCK);
  if (p.inkPass) return;
  p.fill([x - w / 2 + lean + 8, -h, x + w / 2 - 10 + lean, -h, x + w / 2 - 6 + lean, -h + 14, x - w / 2 + lean + 4, -h + 14], 0xf09a6c);
  p.fill([x - w / 2 + 2, -h * 0.35, x + w / 2 - 1, -h * 0.35, x + w / 2, 4, x - w / 2, 4], ROCK2, 0.55);
  p.rect(x - w / 2 + lean * 0.6, -h * 0.62, w * 0.9, 6, ROCK2, 0.5);
  p.oval(x + w * 0.25, -h * 0.4, 5, 16, WHITE, 0.2);
}

function tower(p: Pen, c: ArtCtx, tx: number, rx: number): void {
  const top = -390;
  const w = 38;
  // pole sides
  p.rect(tx - w / 2, top, 7, -top, ORANGE);
  p.rect(tx + w / 2 - 7, top, 7, -top, ORANGE);
  // lattice
  const n = 7;
  const step = -top / n;
  for (let i = 0; i < n; i++) {
    const y0 = top + i * step;
    const y1 = y0 + step;
    if (i % 2 === 0) p.line(tx - w / 2 + 3, y1, tx + w / 2 - 3, y0, ORANGE, 5);
    else p.line(tx - w / 2 + 3, y0, tx + w / 2 - 3, y1, ORANGE, 5);
    p.rect(tx - w / 2, y1 - 3, w, 6, YELLOW);
  }
  // service arms toward the rocket
  for (const ay of [-300, -200]) {
    p.rect(tx + w / 2 - 2, ay - 6, rx - (tx + w / 2) + 4, 12, YELLOW);
  }
  // top cap + lightning rod
  p.rrect(tx - w / 2 - 5, top - 10, w + 10, 14, 5, RED);
  p.line(tx, top - 8, tx, top - 38, 0x6b5a80, 4);
  p.c(tx, top - 42, 7, c.frame === 0 ? RED : 0xffe9a8);
  // base
  p.rrect(tx - w / 2 - 12, -12, w + 24, 14, 5, GREY);
  if (p.inkPass) return;
  for (const ay of [-300, -200]) {
    for (let i = 0; i < 5; i++) p.fill([tx + 24 + i * 22, ay - 6, tx + 34 + i * 22, ay - 6, tx + 24 + i * 22, ay + 6, tx + 14 + i * 22, ay + 6], SHADE, 0.55);
  }
  p.rect(tx - w / 2 + 1, top, 2.5, -top, WHITE, 0.4);
  // blinking lights
  const lights = [-390, -290, -190, -90];
  for (let i = 0; i < lights.length; i++) {
    const on = (i + c.frame) % 2 === 0;
    const col = on ? 0xffffff : 0xff8a8a;
    p.dot(tx, lights[i], 5, on ? RED : 0x8a2b2b);
    if (on) {
      p.dot(tx - 1.5, lights[i] - 1.5, 2, col);
      p.glow(tx, lights[i], c.night ? 26 : 16, 0xff6a6a, c.night ? 0.6 : 0.35);
    }
  }
  p.glow(tx, top - 42, c.night ? 26 : 14, c.frame === 0 ? 0xff5a5a : 0xffe9a8, c.night ? 0.6 : 0.3);
}

function rocket(p: Pen, c: ArtCtx, cx: number): void {
  const bw = 46;
  // launch pad
  p.rrect(cx - 96, -34, 192, 34, 8, 0x9aa7c7);
  p.rrect(cx - 80, -46, 160, 16, 6, GREY);
  // fins behind body
  p.poly([cx - bw + 4, -170, cx - bw - 50, -62, cx - bw - 50, -34, cx - bw + 4, -78], RED);
  p.poly([cx + bw - 4, -170, cx + bw + 50, -62, cx + bw + 50, -34, cx + bw - 4, -78], RED);
  // engine nozzle
  p.poly([cx - 20, -66, cx + 20, -66, cx + 28, -40, cx - 28, -40], 0x6b5a80);
  // body
  p.rrect(cx - bw, -345, bw * 2, 285, 26, WHITE);
  // nose cone
  p.poly(
    [cx - bw, -310, cx - bw + 3, -352, cx - 36, -392, cx - 20, -430, cx, -468, cx + 20, -430, cx + 36, -392, cx + bw - 3, -352, cx + bw, -310],
    RED,
  );
  // centre fin
  p.poly([cx - 14, -92, cx + 14, -92, cx + 20, -48, cx - 20, -48], PINK);
  // portholes
  p.c(cx, -255, 30, DBLUE);
  p.c(cx, -255, 22, GLASS);
  p.c(cx, -170, 19, DBLUE);
  p.c(cx, -170, 13, GLASS);
  if (p.inkPass) return;
  // stripes on body
  p.rect(cx - bw, -118, bw * 2, 14, BLUE);
  p.rect(cx - bw, -96, bw * 2, 6, YELLOW);
  p.fill([cx - bw, -306, cx + bw, -306, cx + bw, -296, cx - bw, -296], BLUE);
  // shading and highlights
  p.rect(cx + 24, -330, 20, 268, SHADE, 0.1);
  p.rect(cx - 38, -330, 6, 150, WHITE, 0.75);
  p.fill([cx + 22, -420, cx + 36, -392, cx + bw - 3, -352, cx + 28, -352], SHADE, 0.12);
  p.oval(cx - 15, -415, 4, 12, WHITE, 0.55);
  // astronaut peeking through the big porthole
  p.oval(cx, -246, 17, 15, SNOW);
  p.dot(cx, -251, 13, SKIN);
  p.dot(cx - 5, -253, 2.4, EYE);
  p.dot(cx + 5, -253, 2.4, EYE);
  p.dot(cx - 4.2, -254, 0.8, WHITE);
  p.dot(cx + 5.8, -254, 0.8, WHITE);
  p.dot(cx - 9, -247, 3, 0xff7389, 0.45);
  p.dot(cx + 9, -247, 3, 0xff7389, 0.45);
  p.arc(cx, -249, 5, 0.4, Math.PI - 0.4, EYE, 1.6, 0.9);
  p.arc(cx, -255, 22, Math.PI * 1.05, Math.PI * 1.55, WHITE, 3, 0.8);
  // small porthole shows a star
  p.star(cx, -170, 8, 0.45, YELLOW);
  p.arc(cx, -170, 13, Math.PI * 1.1, Math.PI * 1.5, WHITE, 2.4, 0.8);
  // fin highlights
  p.fill([cx - bw - 6, -140, cx - bw - 40, -66, cx - bw - 40, -58, cx - bw - 6, -120], WHITE, 0.2);
  p.fill([cx + bw + 6, -140, cx + bw + 40, -66, cx + bw + 40, -58, cx + bw + 6, -120], SHADE, 0.12);
  // pad stripes
  for (let i = 0; i < 9; i++) p.fill([cx - 78 + i * 18, -30, cx - 66 + i * 18, -30, cx - 72 + i * 18, -2, cx - 84 + i * 18, -2], i % 2 ? SHADE : YELLOW, 0.5);
  if (c.night) {
    p.glow(cx, -255, 56, 0xffd668, 0.55);
    p.glow(cx, -170, 34, 0xffd668, 0.45);
    p.glow(cx, -50, 80, 0xffb06a, 0.25);
  }
}

/** Puffs of steam at the rocket base; their shapes change per frame. */
function puffs(p: Pen, c: ArtCtx, cx: number): void {
  const f = c.frame;
  const a: number[][] =
    f === 0
      ? [
          [-64, -24, 22],
          [-36, -16, 17],
          [60, -22, 20],
          [86, -12, 15],
          [-92, -8, 12],
        ]
      : [
          [-72, -20, 17],
          [-44, -26, 22],
          [44, -14, 17],
          [72, -26, 21],
          [98, -10, 12],
        ];
  for (const s of a) p.c(cx + s[0], s[1], s[2], WHITE);
  if (p.inkPass) return;
  for (const s of a) {
    p.dot(cx + s[0] + s[2] * 0.3, s[1] + s[2] * 0.35, s[2] * 0.5, 0xd7e3f6, 0.8);
    p.dot(cx + s[0] - s[2] * 0.3, s[1] - s[2] * 0.3, s[2] * 0.22, WHITE, 0.9);
  }
}

function dish(p: Pen, c: ArtCtx, x: number, y: number): void {
  const f = c.frame;
  // mast
  p.rect(x - 5, y, 10, 40, GREY);
  p.c(x, y + 2, 9, GREY);
  // bowl tilts between frames
  const rx = f === 0 ? 62 : 57;
  const ry = f === 0 ? 25 : 34;
  const ox = f === 0 ? 0 : 6;
  p.ell(x + ox, y - 18, rx, ry, 0xeef3ff);
  p.ell(x + ox + (f === 0 ? 2 : 4), y - 18, rx * 0.72, ry * 0.7, 0xb9c8ec);
  const fx = x + ox + (f === 0 ? 20 : 34);
  const fy = y - 18 - (f === 0 ? 50 : 44);
  p.line(x + ox, y - 18, fx, fy, GREY, 4);
  p.c(fx, fy, 6, RED);
  if (p.inkPass) return;
  p.dot(fx - 1.5, fy - 2, 2, WHITE, 0.8);
  p.oval(x + ox - rx * 0.4, y - 18 - ry * 0.45, rx * 0.25, 3, WHITE, 0.7);
  if (c.night) p.glow(fx, fy, 22, 0xff6a6a, 0.55);
}

function control(p: Pen, c: ArtCtx, bx: number): void {
  const w = 156;
  // antenna mast on the left of the roof
  p.line(bx + 18, -118, bx + 18, -210, GREY, 5);
  p.c(bx + 18, -214, 7, c.frame === 0 ? YELLOW : RED);
  p.line(bx + 6, -170, bx + 30, -170, GREY, 4);
  // dish first, behind the roof edge
  dish(p, c, bx + w - 52, -148);
  // building
  p.rrect(bx, -112, w, 112, 12, 0xf6f8ff);
  p.rrect(bx - 8, -128, w + 16, 22, 8, DBLUE);
  p.rrect(bx + w / 2 - 20, -62, 40, 62, 10, PURPLE);
  p.rrect(bx - 6, -8, w + 12, 10, 4, GREY);
  // round windows
  for (const dx of [26, w - 26]) {
    p.c(bx + dx, -70, 17, DBLUE);
    p.c(bx + dx, -70, 12, GLASS);
  }
  if (p.inkPass) return;
  p.rect(bx + w - 30, -108, 26, 100, SHADE, 0.1);
  p.rect(bx + 6, -100, 5, 70, WHITE, 0.8);
  p.rect(bx + 4, -122, w - 8, 4, WHITE, 0.45);
  for (let i = 0; i < 6; i++) p.dot(bx + 10 + i * 27, -117, 3.2, i % 2 ? YELLOW : WHITE);
  // windows: lit at night
  for (const dx of [26, w - 26]) {
    p.dot(bx + dx, -70, 12, c.night ? 0xffd668 : GLASS);
    if (!c.night) p.dot(bx + dx - 4, -74, 3, WHITE, 0.8);
    else p.glow(bx + dx, -70, 36, 0xffcc59, 0.5);
  }
  // door: planet sticker and handle
  p.dot(bx + w / 2, -42, 8, YELLOW);
  p.stroke([bx + w / 2 - 12, -42, bx + w / 2 + 12, -42], ORANGE, 2.4, 0.9);
  p.dot(bx + w / 2 + 11, -26, 2.2, YELLOW);
  p.rect(bx + w / 2 - 17, -60, 34, 3, SHADE, 0.12);
  // blinking console lamp over the door
  p.dot(bx + w / 2, -92, 6, c.frame === 0 ? RED : 0x39d6c4);
  if (c.night) {
    p.glow(bx + w / 2, -92, 22, c.frame === 0 ? 0xff6a6a : 0x39d6c4, 0.5);
    p.glow(bx + w / 2, -42, 30, 0xffd668, 0.3);
  }
}

function archGate(p: Pen, c: ArtCtx): void {
  const px = [-94, 60];
  // pillars
  for (const x of px) {
    p.rrect(x, -205, 34, 205, 6, WHITE);
    p.rrect(x - 7, -10, 48, 12, 4, 0xe6dcff);
    p.rrect(x - 5, -216, 44, 16, 5, DBLUE);
  }
  // beam
  p.rrect(-104, -262, 208, 62, 26, BLUE);
  p.rrect(-88, -246, 176, 30, 14, DBLUE);
  // star and planet on top
  p.star(-40, -296, 34, 0.5, YELLOW);
  p.c(44, -292, 22, ORANGE);
  p.star(98, -296, 13, 0.5, WHITE);
  // lamp posts on the pillars
  for (const x of px) {
    p.line(x + 17, -216, x + 17, -240, GREY, 4);
    p.c(x + 17, -248, 10, 0xfff6c8);
  }
  if (p.inkPass) return;
  // pillar stripes and shading
  for (const x of px) {
    for (let i = 0; i < 4; i++) {
      const y0 = -180 + i * 46;
      p.fill([x, y0 + 8, x + 34, y0 - 6, x + 34, y0 + 8, x, y0 + 22], i % 2 ? YELLOW : RED);
    }
    p.rect(x + 23, -205, 11, 195, SHADE, 0.12);
    p.rect(x + 4, -205, 4, 195, WHITE, 0.6);
  }
  // beam decoration
  p.star(-60, -231, 10, 0.5, YELLOW);
  p.star(0, -231, 14, 0.5, WHITE);
  p.star(60, -231, 10, 0.5, YELLOW);
  p.rect(-108, -208, 216, 4, SHADE, 0.15);
  p.oval(-70, -255, 22, 3.5, WHITE, 0.6);
  // planet ring and spots
  const ring: number[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i * TAU) / 24;
    ring.push(44 + Math.cos(a) * 34, -292 + Math.sin(a) * 8 - Math.cos(a) * 4);
  }
  p.stroke(ring, YELLOW, 4, 0.95, true);
  p.dot(38, -299, 4, WHITE, 0.55);
  p.dot(52, -285, 3, SHADE, 0.15);
  p.dot(-48, -306, 3.5, WHITE, 0.8);
  // twinkling extra star
  const t = c.frame === 0 ? 1 : 0.7;
  p.star(-96, -310, 7 * t, 0.4, WHITE, 0.9, 4);
  // lamp glints and night glows
  for (const x of px) {
    p.dot(x + 14, -251, 3, WHITE, 0.8);
    if (c.night) p.glow(x + 17, -248, 34, 0xffd668, 0.55);
  }
  if (c.night) {
    p.glow(-40, -296, 46, 0xffd668, 0.4);
    p.glow(44, -292, 36, 0xffb06a, 0.4);
    for (const bx of [-60, 0, 60]) p.glow(bx, -231, 18, 0xffe28a, 0.5);
  }
}

export function drawSpace(p: Pen, c: ArtCtx): void {
  // ground: sandy canyon floor and a pale path to the arch
  p.oval(-230, 6, 210, 18, SAND, 0.85);
  p.oval(250, 6, 190, 18, SAND, 0.85);
  p.oval(0, 10, 130, 20, 0xf6d3a8);

  // back row: red canyon mesas at the edges
  mesa(p, -322, 80, 190, 8);
  mesa(p, 318, 110, 150, -6);
  mesa(p, 262, 56, 86, 4);

  // launch complex
  tower(p, c, -296, -170);
  rocket(p, c, -170);
  puffs(p, c, -170);
  control(p, c, 156);
  archGate(p, c);

  // foreground rocks and flags at the sides
  p.poly([-346, 6, -340, -26, -312, -34, -296, -14, -290, 6], ROCK2);
  p.poly([300, 6, 312, -22, 334, -28, 346, 6], ROCK2);
  p.c(-110, 2, 7, ROCK);
  if (p.inkPass) return;
  p.dot(-322, -18, 3, WHITE, 0.3);
  p.dot(322, -14, 3, WHITE, 0.3);
  p.dot(-60, 4, 3.4, YELLOW);
  p.dot(40, 6, 3.4, PINK);
  p.dot(-20, 7, 3, BLUE);
  p.dot(112, 7, 3, YELLOW);
  p.dot(-86, 6, 3, SNOW);
  if (c.night) p.glow(0, -60, 90, 0xffd668, 0.2);
}
