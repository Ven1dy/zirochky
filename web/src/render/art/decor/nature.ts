/** Roadside nature stickers: trees, plants, rocks, critters and farm animals (ported from game.gd `_d_*`). */

import { TAU } from '../../../core/math';
import { EYE, SNOW } from '../Pen';
import type { Pen } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const mix = (a: number, b: number, t: number): number => {
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return (r << 16) | (g << 8) | bl;
};
const darken = (c: number, t: number): number => mix(c, 0x000000, t);
const lighten = (c: number, t: number): number => mix(c, 0xffffff, t);
const grass = (c: ArtCtx): number => mix(c.theme.verge, 0x3d9a4c, 0.4);
const SHADE = 0x1e2a50;

/** Godot _snowtop */
function snowtop(p: Pen, x: number, y: number, r: number): void {
  p.oval(x, y - r * 0.45, r * 0.82, r * 0.48, SNOW);
}

/** Soft shade on the lower right of a round mass + small top-left highlight. */
function shadeBall(p: Pen, x: number, y: number, r: number, a = 0.14): void {
  if (p.inkPass) return;
  p.oval(x + r * 0.28, y + r * 0.34, r * 0.62, r * 0.5, SHADE, a);
}

function leafShape(p: Pen, cx: number, cy: number, r: number, rot: number, col: number): void {
  const ax = Math.cos(rot);
  const ay = Math.sin(rot);
  const bx = -ay;
  const by = ax;
  const pts: number[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12;
    pts.push(cx + ax * Math.cos(a) * r + bx * Math.sin(a) * r * 0.5, cy + ay * Math.cos(a) * r + by * Math.sin(a) * r * 0.5);
  }
  p.fill(pts, darken(col, 0.25));
  const inner: number[] = [];
  for (let i = 0; i < pts.length; i += 2) inner.push(cx + (pts[i] - cx) * 0.72, cy + (pts[i + 1] - cy) * 0.72);
  p.fill(inner, col);
}

function tree(p: Pen, c: ArtCtx): void {
  const L = c.leaf;
  p.rrect(-8, -46, 16, 48, 6, 0x9b6a43);
  p.c(0, -78, 36, L[0]);
  p.c(-24, -58, 23, L[1]);
  p.c(24, -56, 22, L[1]);
  p.c(-4, -100, 22, L[2]);
  p.c(10, -84, 18, L[2]);
  if (p.inkPass) return;
  p.oval(6, -48, 5, 22, SHADE, 0.16); // trunk shade
  shadeBall(p, 0, -78, 36, 0.12);
  shadeBall(p, 24, -56, 22, 0.1);
  p.dot(-14, -96, 9, 0xffffff, 0.3);
  if (c.winter) {
    snowtop(p, -4, -100, 22);
    snowtop(p, 0, -78, 36);
  }
  if (c.season === 'summer' && c.tint % 2 === 0) {
    for (const [qx, qy] of [[-20, -66], [16, -74], [2, -56], [-6, -88]]) {
      p.dot(qx, qy, 5, 0xff4d5a);
      p.dot(qx - 1.5, qy - 1.5, 1.6, 0xffffff, 0.7);
    }
  }
}

function birch(p: Pen, c: ArtCtx): void {
  const L = c.leaf;
  p.rrect(-6, -62, 12, 64, 5, 0xf4f1ea);
  p.c(0, -88, 28, L[1]);
  p.c(-17, -72, 18, L[2]);
  p.c(17, -74, 17, L[0]);
  p.c(3, -110, 18, L[c.tint % 2 === 0 ? 2 : 3]);
  if (p.inkPass) return;
  p.oval(3, -30, 3, 30, SHADE, 0.12);
  shadeBall(p, 0, -88, 28, 0.12);
  for (const y of [-52, -38, -24, -12]) p.stroke([-6, y, -1, y + 2], 0x3b3548, 2.5);
  p.dot(-10, -102, 7, 0xffffff, 0.28);
  if (c.winter) {
    snowtop(p, 3, -110, 18);
    snowtop(p, 0, -88, 28);
  }
}

function pine(p: Pen, c: ArtCtx): void {
  const winter = c.winter;
  p.rect(-6, -16, 12, 18, 0x8a5a36);
  const tiers = [[38, -12, 54], [31, -42, 48], [23, -70, 42]];
  const dark = 0x2f8f5b;
  const light = 0x46ad70;
  for (const [tx, ty, tz] of tiers) p.poly([-tx, ty, tx, ty, 0, ty - tz], dark);
  if (p.inkPass) return;
  for (const [tx, ty, tz] of tiers) {
    p.fill([-tx * 0.15, ty - 4, tx * 0.75, ty - 4, 0, ty - tz + 6], light);
    if (winter) p.fill([-tx * 0.42, ty - tz * 0.55, tx * 0.42, ty - tz * 0.55, 0, ty - tz], 0xffffff);
  }
}

function bush(p: Pen, c: ArtCtx): void {
  const L = c.leaf;
  p.c(0, -20, 22, L[0]);
  p.c(-18, -12, 16, L[1]);
  p.c(18, -12, 16, L[1]);
  p.c(-4, -32, 12, L[2]);
  p.rrect(-32, -14, 64, 16, 8, L[1]);
  if (p.inkPass) return;
  shadeBall(p, 18, -12, 16, 0.12);
  p.dot(-8, -30, 5, 0xffffff, 0.3);
  if (c.winter) return;
  const berry = c.tint % 2 === 0 ? 0xff6b9a : 0xffe14a;
  for (const [qx, qy] of [[-10, -18], [8, -24], [14, -10], [-20, -8]]) {
    p.dot(qx, qy, 3.6, berry);
    p.dot(qx - 1, qy - 1, 1, 0xffffff, 0.4);
  }
}

function flowers(p: Pen, c: ArtCtx): void {
  const colors = [0xff6b9a, 0xffe14a, 0xc084fc, 0xff8a5b, 0xffffff];
  const spots = [[-16, -22], [12, -30], [2, -14]];
  spots.forEach(([sx, sy], k) => {
    const petal = colors[(c.tint + k) % colors.length];
    p.line(sx, 0, sx, sy, 0x3d9a4c, 3);
    for (let i = 0; i < 5; i++) {
      const ang = (i * TAU) / 5 - Math.PI / 2;
      p.c(sx + Math.cos(ang) * 7, sy + Math.sin(ang) * 7, 5, petal);
    }
    p.c(sx, sy, 4, 0xffd23f);
  });
  p.ell(-6, -3, 10, 4, 0x4fb05a);
  p.ell(10, -3, 9, 4, 0x4fb05a);
}

function flowerbed(p: Pen, c: ArtCtx): void {
  p.ell(0, -6, 44, 12, 0x4fb05a);
  p.ell(-14, -10, 20, 9, 0x5cc067);
  p.ell(16, -9, 18, 8, 0x5cc067);
  if (p.inkPass) return;
  p.oval(8, -2, 34, 4, SHADE, 0.12);
  const cols = [0xff6b9a, 0xffe14a, 0xc084fc, 0xffffff, 0xff8a5b];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const qx = Math.cos(a) * (6 + i * 3.2);
    const qy = -12 + Math.sin(a) * (2 + i * 0.6);
    p.dot(qx, qy, 4.8, cols[(c.tint + i) % cols.length]);
    p.dot(qx, qy, 1.8, 0xffd23f);
  }
}

function mushroom(p: Pen): void {
  p.rrect(-7, -20, 14, 22, 6, 0xfff4e6);
  const cap: number[] = [];
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i * Math.PI) / 12;
    cap.push(Math.cos(a) * 20, -18 + Math.sin(a) * 18);
  }
  p.poly(cap, 0xff4d5a);
  if (p.inkPass) return;
  p.oval(8, -12, 11, 6, SHADE, 0.14);
  p.oval(3, -8, 4, 10, SHADE, 0.1);
  p.dot(-8, -26, 3.6, 0xffffff);
  p.dot(6, -30, 3, 0xffffff);
  p.dot(11, -22, 2.4, 0xffffff);
  p.dot(-3, -10, 1.6, EYE);
  p.dot(3, -10, 1.6, EYE);
}

function rock(p: Pen, c: ArtCtx): void {
  p.c(-4, -12, 16, 0xaab6c4);
  p.c(10, -8, 12, 0xc3cdd8);
  p.rrect(-22, -10, 44, 12, 6, 0xaab6c4);
  if (p.inkPass) return;
  p.oval(10, -4, 14, 5, SHADE, 0.14);
  p.dot(-10, -18, 4.5, 0xffffff, 0.5);
  if (c.winter) p.oval(-3, -24, 13, 6, 0xffffff);
}

function boulder(p: Pen, c: ArtCtx): void {
  p.c(-16, -28, 28, 0x97a3b6);
  p.c(18, -22, 22, 0xadb8c8);
  p.c(0, -46, 18, 0xa3aec0);
  p.rrect(-46, -20, 88, 22, 10, 0x97a3b6);
  if (p.inkPass) return;
  p.oval(14, -8, 30, 8, SHADE, 0.14);
  p.dot(-24, -40, 7, 0xffffff, 0.35);
  p.dot(12, -30, 4, 0xffffff, 0.3);
  if (c.winter) {
    snowtop(p, -16, -28, 28);
    snowtop(p, 0, -46, 18);
    snowtop(p, 18, -22, 22);
  } else {
    p.oval(-20, -4, 18, 5, grass(c));
  }
}

function stump(p: Pen, c: ArtCtx): void {
  p.poly([-26, 2, -16, -8, 16, -8, 26, 2], 0x8a5a36);
  p.rrect(-18, -28, 36, 30, 6, 0x9b6a43);
  p.ell(0, -28, 18, 7, 0xe9be8a);
  p.rrect(10, -14, 9, 12, 4, 0xfff4e6);
  p.ell(14.5, -15, 9, 6, 0xff4d5a);
  if (p.inkPass) return;
  p.oval(10, -14, 8, 14, SHADE, 0.14);
  p.oval(0, -28, 11, 4.2, 0xd4a370);
  p.oval(0, -28, 4.5, 1.8, 0xb9834f);
  p.stroke([-9, -20, -9, -4], 0x7f5434, 2);
  p.stroke([3, -18, 3, -6], 0x7f5434, 2);
  p.dot(12, -17, 1.8, 0xffffff);
  if (c.winter) p.oval(0, -30, 17, 6.5, 0xfbfdff);
}

function sunflowers(p: Pen, c: ArtCtx): void {
  const winter = c.winter;
  const stem = winter ? 0x9a8a6a : 0x4f9a3c;
  const tops: number[] = [];
  for (let i = 0; i < 3; i++) tops.push(-92 - ((c.tint + i * 2) % 3) * 12);
  for (let i = 0; i < 3; i++) {
    const x = -34 + 34 * i;
    const top = tops[i];
    p.line(x, 0, x, top, stem, 4);
    p.ell(x - 9, top + 50, 10, 4.5, stem);
    p.ell(x + 9, top + 34, 10, 4.5, stem);
    if (winter) {
      p.c(x, top, 9, 0x7a5a3a);
    } else {
      let petal = 0xffd23f;
      if (c.season === 'autumn') petal = 0xf0a030;
      else if (c.season === 'spring') petal = 0xffe57a;
      for (let j = 0; j < 9; j++) {
        const a = (j * TAU) / 9 + i;
        p.c(x + Math.cos(a) * 14, top + Math.sin(a) * 14, 8, petal);
      }
      p.c(x, top, 11, 0x8a5a2b);
    }
  }
  if (p.inkPass) return;
  for (let i = 0; i < 3; i++) {
    const x = -34 + 34 * i;
    const top = tops[i];
    if (winter) {
      snowtop(p, x, top, 9);
    } else {
      p.dot(x - 4, top - 2, 1.8, EYE);
      p.dot(x + 4, top - 2, 1.8, EYE);
      p.arc(x, top + 1, 4, 0.4, Math.PI - 0.4, EYE, 1.8);
    }
  }
}

function wheat(p: Pen, c: ArtCtx): void {
  let col = 0xf2c94c;
  if (c.season === 'autumn') col = 0xd9a443;
  else if (c.season === 'spring') col = 0x9ed36a;
  else if (c.winter) col = 0xe8dcc0;
  for (let i = 0; i < 7; i++) {
    const x = -30 + i * 10;
    const hgt = 38 + ((i * 7 + c.tint) % 4) * 7;
    p.line(x, 0, x, -hgt, darken(col, 0.12), 3.5);
    p.ell(x, -hgt - 7, 5, 10, col);
  }
  if (p.inkPass) return;
  for (let i = 0; i < 7; i++) {
    const x = -30 + i * 10;
    const hgt = 38 + ((i * 7 + c.tint) % 4) * 7;
    if (c.winter) p.dot(x, -hgt - 11, 3, 0xffffff);
    else p.oval(x - 1.5, -hgt - 9, 1.6, 6, 0xffffff, 0.25);
  }
}

function pumpkin(p: Pen, c: ArtCtx): void {
  p.ell(-12, -14, 12, 14, 0xf08a24);
  p.ell(12, -14, 12, 14, 0xf08a24);
  p.ell(0, -15, 13, 15, 0xff9f3a);
  p.line(0, -28, 3, -36, 0x5a8a3a, 4);
  if (c.tint % 4 === 0) p.ell(30, -9, 9, 9, 0xff9f3a);
  if (p.inkPass) return;
  p.dot(-7, -23, 3.4, 0xffffff, 0.3);
  p.dot(-5, -17, 2, EYE);
  p.dot(5, -17, 2, EYE);
  p.arc(0, -13, 4.5, 0.4, Math.PI - 0.4, EYE, 2);
  p.dot(-9, -11, 2.6, 0xff6666, 0.4);
  p.dot(9, -11, 2.6, 0xff6666, 0.4);
}

function reeds(p: Pen, c: ArtCtx): void {
  const g = darken(grass(c), 0.1);
  const brown = 0x8a5a36;
  p.poly([-22, 0, -30, -30, -12, 0], g);
  p.poly([12, 0, 30, -34, 22, 0], g);
  for (let i = 0; i < 5; i++) {
    const x = -16 + i * 8;
    const top = -46 - ((i * 13) % 22);
    p.line(x, 0, x, top, g, 3);
    if (i % 2 === 1) p.cap(x, top + 3, x, top + 17, 4, brown);
  }
}

function drift(p: Pen): void {
  p.ell(0, -8, 30, 12, 0xfbfdff);
  p.ell(14, -12, 16, 10, 0xffffff);
  if (p.inkPass) return;
  p.oval(-6, -3, 22, 4, 0xdbe8f5);
  const r = 4.5 * 0.8;
  const t = r * 0.28;
  const x = -8;
  const y = -16;
  p.fill([x, y - r, x + t, y - t, x + r, y, x + t, y + t, x, y + r, x - t, y + t, x - r, y, x - t, y - t], 0xffffff, 0.9);
}

function snowman(p: Pen): void {
  p.c(0, -18, 19, 0xffffff);
  p.c(0, -46, 14, 0xf8fbff);
  p.rrect(-13, -36, 26, 7, 3, 0xff4d5a);
  p.rrect(6, -36, 7, 18, 3, 0xff4d5a);
  p.rrect(-10, -66, 20, 8, 2, 0x3b3548);
  p.rrect(-7, -80, 14, 16, 2, 0x3b3548);
  if (p.inkPass) return;
  p.oval(7, -12, 12, 11, 0x9db6d6, 0.2);
  p.dot(-5, -49, 2.2, EYE);
  p.dot(5, -49, 2.2, EYE);
  p.fill([0, -46, 0, -41, 12, -43], 0xff8a2a);
  p.dot(0, -22, 2.2, EYE);
  p.dot(0, -12, 2.2, EYE);
}

function waterfall(p: Pen, c: ArtCtx): void {
  const winter = c.winter;
  p.poly([-120, 0, -108, -130, -74, -196, -24, -222, 30, -218, 82, -184, 112, -120, 124, 0], 0x98a1b4);
  const wat = winter ? 0xdff3ff : 0x7fd3ff;
  p.poly([-24, -214, 20, -214, 30, -12, -34, -12], wat);
  p.ell(-2, -8, 66, 14, winter ? 0xbfe6fa : 0x5cc0f2);
  if (p.inkPass) return;
  p.fill([-108, -130, -74, -196, -26, -220, -40, -120, -74, -40], 0xb0b8c8);
  p.fill([82, -184, 112, -120, 120, -20, 70, -60], 0x8892a6);
  for (const [qx, qy] of [[-74, -192], [62, -188], [86, -160]]) {
    p.fill([qx - 13, qy + 6, qx + 13, qy + 6, qx, qy - 28], 0x2f8f5b);
  }
  if (winter) {
    p.fill([-76, -194, -24, -224, 30, -220, 84, -184, 60, -180, 20, -204, -20, -208, -60, -184], 0xfbfdff);
    for (let i = 0; i < 5; i++) {
      const x = -20 + i * 9;
      p.fill([x - 4, -200, x + 4, -200, x, -170 + (i % 2) * 14], 0xffffff);
    }
    return;
  }
  const f = c.frame;
  for (let i = 0; i < 6; i++) {
    const x2 = -18 + i * 8;
    const y = (((f * 62 + i * 37) % 186) + 186) % 186;
    p.stroke([x2 + y * 0.04, -210 + y, x2 + y * 0.04 + 1, -186 + y], 0xffffff, 3, 0.75);
  }
  for (let i = 0; i < 5; i++) {
    const t = (f / 3 + i * 0.2) % 1;
    p.dot(-30 + i * 14, -10 - t * 10, 6 + t * 6, 0xffffff, 0.75 * (1 - t));
  }
}

function treePot(p: Pen, c: ArtCtx): void {
  const L = c.leaf;
  p.rect(-3.5, -62, 7, 50, 0x9b6a43);
  p.c(0, -72, 22, L[1]);
  p.c(-12, -60, 14, L[0]);
  p.c(12, -62, 14, L[c.tint % 2 === 0 ? 2 : 3]);
  p.poly([-18, -18, 18, -18, 13, 0, -13, 0], 0xd9734a);
  if (p.inkPass) return;
  shadeBall(p, 0, -72, 22, 0.12);
  p.fill([6, -18, 18, -18, 13, 0, 4, 0], SHADE, 0.14);
  p.dot(-7, -82, 5, 0xffffff, 0.3);
  if (c.winter) snowtop(p, 0, -72, 22);
}

function butterfly(p: Pen, c: ArtCtx): void {
  const flap = c.frame === 0 ? 1 : 0.35;
  const y = -54;
  const col = c.tint % 2 === 0 ? 0xff6b9a : 0x8d6bff;
  const light = lighten(col, 0.2);
  p.ell(-12 * flap, y - 6, 13 * flap, 11, col);
  p.ell(12 * flap, y - 6, 13 * flap, 11, col);
  p.ell(-9 * flap, y + 8, 9 * flap, 8, light);
  p.ell(9 * flap, y + 8, 9 * flap, 8, light);
  p.cap(0, y - 10, 0, y + 12, 3, 0x3b3548);
  if (p.inkPass) return;
  p.dot(-14 * flap, y - 9, 3.2 * flap, 0xffffff, 0.4);
  p.dot(14 * flap, y - 9, 3.2 * flap, 0xffffff, 0.4);
}

function hedgehog(p: Pen, c: ArtCtx): void {
  const sp: number[] = [];
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    const r = i % 2 === 0 ? 27 : 20;
    sp.push(-4 + Math.cos(a) * r * 1.15, -4 + Math.sin(a) * r);
  }
  p.poly(sp, 0x7a5236);
  p.ell(-2, -9, 22, 10, 0x9b6c47);
  p.ell(18, -9, 11, 8, 0xf2cf9e);
  p.c(29, -10, 3.4, EYE);
  p.c(-12, -1, 4, 0x5a3d2a);
  p.c(10, -1, 4, 0x5a3d2a);
  if (p.inkPass) return;
  p.oval(-2, -5, 18, 4, SHADE, 0.14);
  p.dot(19, -12, 2.4, EYE);
  p.dot(18.3, -12.8, 0.9, 0xffffff);
  p.dot(15, -6, 2.6, 0xff808c, 0.5);
  if (c.season === 'autumn') leafShape(p, -8, -26, 7, 0.6, 0xe0561f);
  else p.dot(-8, -27, 5, 0xff4d5a);
}

function bunny(p: Pen, c: ArtCtx): void {
  const hop = -2;
  const col = c.tint % 2 === 0 ? 0xfffaf3 : 0xd8b48c;
  p.c(-13, -10 + hop, 5, col);
  p.ell(0, -13 + hop, 14, 12, col);
  p.cap(-5, -34 + hop, -9, -54 + hop, 4.5, col);
  p.cap(5, -34 + hop, 9, -53 + hop, 4.5, col);
  p.c(0, -31 + hop, 11, col);
  if (p.inkPass) return;
  p.oval(5, -8 + hop, 9, 7, SHADE, 0.1);
  p.stroke([-6, -38 + hop, -8, -50 + hop], 0xff99b3, 3, 0.8);
  p.stroke([5, -38 + hop, 8, -49 + hop], 0xff99b3, 3, 0.8);
  p.dot(-4, -33 + hop, 1.9, EYE);
  p.dot(4, -33 + hop, 1.9, EYE);
  p.dot(0, -29 + hop, 1.8, 0xff8fab);
  p.dot(-7, -28 + hop, 2.4, 0xff8099, 0.4);
  p.dot(7, -28 + hop, 2.4, 0xff8099, 0.4);
}

function duck(p: Pen, c: ArtCtx): void {
  if (!p.inkPass && !c.winter) p.oval(0, 0, 28, 5, 0xffffff, 0.35);
  p.poly([-14, -14, -26, -24, -20, -6], 0xffd23f);
  p.ell(0, -10, 18, 11, 0xffe14a);
  p.c(12, -26, 10, 0xffe14a);
  p.poly([19, -28, 31, -25, 19, -21], 0xff9f1c);
  if (p.inkPass) return;
  p.dot(14, -29, 2.3, EYE);
  p.dot(13.3, -29.8, 0.9, 0xffffff);
  p.oval(-3, -11, 9, 5, 0xffd23f);
  p.dot(9, -23, 2.6, 0xff8080, 0.4);
}

function hen(p: Pen): void {
  p.line(-3, -6, -3, 0, 0xff9f1c, 2.5);
  p.line(4, -6, 4, 0, 0xff9f1c, 2.5);
  p.poly([-10, -20, -24, -36, -20, -12], 0xfffaf3);
  p.ell(0, -15, 16, 11, 0xfffaf3);
  const hx = 13;
  const hy = -29;
  p.c(hx, hy - 9, 4.5, 0xff4d5a);
  p.c(hx, hy, 8, 0xfffaf3);
  p.poly([hx + 6, hy - 2, hx + 14, hy + 1, hx + 6, hy + 3], 0xff9f1c);
  if (p.inkPass) return;
  p.oval(5, -10, 11, 6, SHADE, 0.1);
  p.dot(hx + 2, hy - 2, 1.8, EYE);
  p.dot(hx + 5, hy + 5, 2.4, 0xff4d5a);
  p.oval(-3, -14, 8, 5, 0xefe6da);
}

function cow(p: Pen): void {
  for (const lx of [-26, -14, 12, 22]) p.rrect(lx - 4, -22, 8, 22, 3, 0xfffaf3);
  p.rrect(-36, -48, 66, 32, 15, 0xfffaf3);
  p.line(-34, -40, -42, -22, 0xfffaf3, 3);
  const hx = 36;
  const hy = -44;
  p.ell(hx - 12, hy - 10, 6, 4, 0xfffaf3);
  p.poly([hx - 6, hy - 12, hx - 4, hy - 24, hx, hy - 12], 0xf4e3c0);
  p.poly([hx + 4, hy - 12, hx + 8, hy - 24, hx + 10, hy - 12], 0xf4e3c0);
  p.rrect(hx - 12, hy - 14, 24, 26, 10, 0xfffaf3);
  p.ell(hx + 2, hy + 8, 13, 8, 0xffc2c7);
  if (p.inkPass) return;
  p.oval(8, -22, 22, 8, SHADE, 0.1);
  const spot = 0x3b3548;
  p.oval(-14, -36, 10, 7, spot);
  p.oval(10, -28, 7, 5, spot);
  p.oval(-27, -26, 5, 4, spot);
  p.dot(-42, -21, 3.5, spot);
  for (const lx of [-26, -14, 12, 22]) p.rect(lx - 4, -5, 8, 5, 0x7a6a7e);
  p.dot(hx - 5, hy - 3, 2.2, EYE);
  p.dot(hx + 5, hy - 3, 2.2, EYE);
  p.dot(hx - 3, hy + 8, 1.6, 0xc9707a);
  p.dot(hx + 6, hy + 8, 1.6, 0xc9707a);
}

function sheep(p: Pen): void {
  for (const lx of [-18, -8, 8, 16]) p.line(lx, -14, lx, 0, 0x4a4058, 4);
  const wool = 0xfbf8f2;
  const blobs = [[-18, -26, 13], [-4, -32, 15], [12, -28, 13], [0, -20, 14], [-14, -18, 11], [14, -18, 11]];
  for (const [bx, by, br] of blobs) p.c(bx, by, br, wool);
  const hx = 28;
  const hy = -28;
  p.ell(hx - 8, hy - 6, 6, 3.5, 0x4a4058);
  p.ell(hx, hy, 9, 11, 0x4a4058);
  p.c(hx - 2, hy - 10, 7, wool);
  if (p.inkPass) return;
  shadeBall(p, 0, -20, 14, 0.12);
  p.dot(hx - 3, hy - 1, 2, 0xffffff);
  p.dot(hx + 4, hy - 1, 2, 0xffffff);
  p.dot(hx - 3, hy - 0.5, 1, EYE);
  p.dot(hx + 4, hy - 0.5, 1, EYE);
  p.dot(-8, -36, 4, 0xffffff, 0.6);
}

export const NATURE_ART: ArtRegistry = {
  tree: { draw: tree, shadow: 36, seasonal: true, tints: 2 },
  birch: { draw: birch, shadow: 30, seasonal: true, tints: 2 },
  pine: { draw: pine, shadow: 34, seasonal: true },
  bush: { draw: bush, shadow: 30, seasonal: true, tints: 2 },
  flowers: { draw: flowers, shadow: 20, tints: 5 },
  flowerbed: { draw: flowerbed, shadow: 0, tints: 5 },
  mushroom: { draw: mushroom, shadow: 15 },
  rock: { draw: rock, shadow: 24, seasonal: true },
  boulder: { draw: boulder, shadow: 46, seasonal: true },
  stump: { draw: stump, shadow: 26, seasonal: true },
  sunflowers: { draw: sunflowers, shadow: 40, seasonal: true, tints: 3 },
  wheat: { draw: wheat, shadow: 30, seasonal: true, tints: 4 },
  pumpkin: { draw: pumpkin, shadow: 26, tints: 4 },
  reeds: { draw: reeds, shadow: 0, seasonal: true },
  drift: { draw: drift, shadow: 0 },
  snowman: { draw: snowman, shadow: 22 },
  waterfall: { draw: waterfall, shadow: 0, seasonal: true, frames: 3, fps: 6 },
  tree_pot: { draw: treePot, shadow: 18, seasonal: true, tints: 2 },
  butterfly: { draw: butterfly, shadow: 10, tints: 2, frames: 2, fps: 8 },
  hedgehog: { draw: hedgehog, shadow: 26, seasonal: true },
  bunny: { draw: bunny, shadow: 16, tints: 2 },
  duck: { draw: duck, shadow: 0, anim: 'float', seasonal: true },
  hen: { draw: hen, shadow: 16 },
  cow: { draw: cow, shadow: 40 },
  sheep: { draw: sheep, shadow: 30 },
};
