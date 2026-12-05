/** Canyon biome art: cacti, mesa, arch, rocks, tumbleweed, wagon, wind pump, camel, desert flowers, lizard. */

import { TAU } from '../../../core/math';
import type { Pen } from '../Pen';
import { EYE, TIRE } from '../Pen';
import type { ArtCtx, ArtRegistry } from '../types';

const SNOWC = 0xfbfdff;
const SHADE = 0x2a2140;

function lighten(col: number, t: number): number {
  const f = (v: number) => Math.round(v + (255 - v) * t);
  return (f((col >> 16) & 255) << 16) | (f((col >> 8) & 255) << 8) | f(col & 255);
}

function darken(col: number, t: number): number {
  const f = (v: number) => Math.round(v * (1 - t));
  return (f((col >> 16) & 255) << 16) | (f((col >> 8) & 255) << 8) | f(col & 255);
}

// --- cactus --------------------------------------------------------------------
const CACTUS = 0x5fb35a;

function drawCactus(p: Pen, c: ArtCtx): void {
  const t = c.tint % 3;
  // arms: [side, elbowY, topY]
  const arms: [number, number, number][] =
    t === 0 ? [[-1, -50, -82], [1, -64, -96]] : t === 1 ? [[1, -44, -74], [1, -70, -92]] : [[-1, -38, -64], [-1, -66, -86], [1, -52, -78]];
  const armSide = t === 1 ? 1 : 0;
  void armSide;
  p.cap(0, -8, 0, -98, 13, CACTUS);
  let ai = 0;
  const reach = t === 1 ? [27, 40] : [26, 26, 26];
  for (const [sx, ey, ty] of arms) {
    const ax = sx * reach[ai++ % reach.length];
    p.cap(sx * 8, ey, ax, ey, 7.5, CACTUS);
    p.cap(ax, ey, ax, ty, 7.5, CACTUS);
  }
  p.rrect(-16, -6, 32, 6, 3, 0x5fb35a, 0);
  if (p.inkPass) return;
  const dark = darken(CACTUS, 0.22);
  for (const rx of [-5, 5]) p.stroke([rx, -92, rx, -8], dark, 2, 0.7);
  p.cap(5, -8, 5, -92, 6, SHADE, 0.1);
  p.cap(-7, -20, -7, -88, 2.5, 0xffffff, 0.28);
  ai = 0;
  for (const [sx, ey, ty] of arms) {
    const ax = sx * reach[ai++ % reach.length];
    p.stroke([ax, ey - 4, ax, ty + 4], dark, 1.8, 0.7);
    p.cap(ax + 3, ey, ax + 3, ty + 2, 3, SHADE, 0.08);
    p.cap(ax - 2, ey - 6, ax - 2, ty + 4, 1.8, 0xffffff, 0.25);
    for (const dy of [0.3, 0.6]) {
      const y = ey + (ty - ey) * dy;
      p.stroke([ax - 3, y, ax - 6, y - 2], 0xfff4c0, 1.4);
      p.stroke([ax + 3, y, ax + 6, y - 2], 0xfff4c0, 1.4);
    }
  }
  for (const y of [-30, -52, -74]) {
    p.stroke([-9, y, -13, y - 2], 0xfff4c0, 1.4);
    p.stroke([9, y - 8, 13, y - 10], 0xfff4c0, 1.4);
  }
  p.ell(0, -1, 18, 4, 0x000000, 0);
  if (c.winter) {
    p.oval(0, -108, 10, 4, SNOWC);
    for (const [sx, , ty] of arms) {
      const ax = sx * reach[arms.findIndex((a) => a[2] === ty) % reach.length];
      p.oval(ax, ty - 7, 7, 3.5, SNOWC);
    }
  } else if (c.season === 'spring') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      p.dot(Math.cos(a) * 5, -111 + Math.sin(a) * 4, 4, 0xff7fb0);
    }
    p.dot(0, -111, 3, 0xffd23f);
  }
}

function drawCactusSmall(p: Pen, c: ArtCtx): void {
  const pot = 0xd9884f;
  if (c.tint % 2 === 0) {
    p.ell(0, -20, 22, 20, CACTUS);
    p.rrect(-24, -9, 48, 9, 4, pot, 0);
    if (!p.inkPass) {
      const dark = darken(CACTUS, 0.22);
      for (const rx of [-12, 0, 12]) p.stroke([rx * 0.6, -4, rx * 0.8, -38], dark, 2, 0.7);
      p.oval(9, -16, 11, 15, SHADE, 0.1);
      p.oval(-9, -28, 4, 7, 0xffffff, 0.3);
      for (const [dx, dy] of [[-12, -22], [12, -26], [0, -14], [-6, -34], [8, -10], [-15, -10]]) {
        p.stroke([dx - 2, dy, dx + 2, dy - 3], 0xfff4c0, 1.4);
      }
      if (c.winter) p.oval(0, -38, 13, 5, SNOWC);
      else {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          p.dot(Math.cos(a) * 5, -42 + Math.sin(a) * 3.5, 3.5, 0xff7fb0);
        }
        p.dot(0, -42, 2.5, 0xffd23f);
      }
    }
  } else {
    const pads: [number, number, number, number][] = [[0, -16, 17, 15], [-15, -36, 13, 12], [14, -38, 13, 12]];
    for (const [px, py, rx, ry] of pads) p.ell(px, py, rx, ry, 0x6fbf62);
    if (p.inkPass) return;
    for (const [px, py, rx, ry] of pads) {
      p.oval(px + rx * 0.3, py + ry * 0.2, rx * 0.6, ry * 0.7, SHADE, 0.1);
      p.oval(px - rx * 0.35, py - ry * 0.4, rx * 0.3, ry * 0.25, 0xffffff, 0.3);
      for (const [dx, dy] of [[-0.3, 0], [0.3, 0.2], [0, -0.45]]) p.dot(px + dx * rx, py + dy * ry, 1.4, 0xfff4c0);
    }
    p.dot(-16, -48, 3.5, 0xff5d8a);
    p.dot(15, -50, 3.5, 0xff5d8a);
    p.dot(0, -30, 3, 0xff5d8a);
    if (c.winter) {
      p.oval(-15, -46, 9, 3.5, SNOWC);
      p.oval(14, -48, 9, 3.5, SNOWC);
    }
  }
}

// --- strata helpers --------------------------------------------------------------
const STRATA = [0xc4573a, 0xe38a52, 0xd0653f, 0xef9f66];

function lerpTable(tab: readonly (readonly [number, number])[], y: number): number {
  // tab entries: [y (negative upward, descending), halfWidth]
  if (y >= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (y >= tab[i][0]) {
      const [y0, w0] = tab[i - 1];
      const [y1, w1] = tab[i];
      return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
    }
  }
  return tab[tab.length - 1][1];
}

// --- mesa ----------------------------------------------------------------------
interface Layer {
  y0: number;
  y1: number;
  w0: number;
  w1: number;
  col: number;
}

function drawMesa(p: Pen, c: ArtCtx): void {
  const L: Layer[] = [
    { y0: 0, y1: -56, w0: 262, w1: 236, col: STRATA[0] },
    { y0: -56, y1: -100, w0: 226, w1: 212, col: STRATA[1] },
    { y0: -100, y1: -150, w0: 204, w1: 190, col: STRATA[2] },
    { y0: -150, y1: -196, w0: 180, w1: 170, col: STRATA[3] },
    { y0: -196, y1: -236, w0: 164, w1: 158, col: STRATA[0] },
  ];
  for (const l of L) p.poly([-l.w0, l.y0, l.w0, l.y0, l.w1, l.y1, -l.w1, l.y1], l.col);
  if (p.inkPass) return;
  for (const l of L) {
    const h = l.y1 - l.y0;
    const wAt = (f: number) => l.w0 + (l.w1 - l.w0) * f;
    // lighter highlight band at the top of each layer, darker at the bottom
    p.fill([-wAt(0.7), l.y0 + h * 0.7, wAt(0.7), l.y0 + h * 0.7, wAt(1), l.y1, -wAt(1), l.y1], lighten(l.col, 0.18), 0.55);
    p.fill([-wAt(0), l.y0, wAt(0), l.y0, wAt(0.18), l.y0 + h * 0.18, -wAt(0.18), l.y0 + h * 0.18], SHADE, 0.12);
    // shade side
    p.fill([wAt(0) * 0.62, l.y0, wAt(0), l.y0, wAt(1), l.y1, wAt(1) * 0.62, l.y1], SHADE, 0.13);
    // thin strata line
    p.stroke([-wAt(0.45), l.y0 + h * 0.45, wAt(0.45), l.y0 + h * 0.45], darken(l.col, 0.14), 2.5, 0.7);
    // light edge
    p.rect(-wAt(0.5) + 6, l.y0 + h - 0, 0, 0, 0xffffff, 0);
  }
  // cracks
  p.stroke([-120, -150, -112, -118, -118, -100], darken(STRATA[2], 0.3), 2.5, 0.6);
  p.stroke([60, -196, 54, -170, 60, -152], darken(STRATA[3], 0.3), 2.5, 0.6);
  p.stroke([-170, -56, -164, -34, -170, -10], darken(STRATA[0], 0.3), 2.5, 0.6);
  p.stroke([120, -100, 116, -80, 122, -60], darken(STRATA[1], 0.3), 2.5, 0.6);
  // scree at the foot
  p.oval(-190, -4, 60, 8, STRATA[1], 0.8);
  p.oval(200, -4, 70, 8, STRATA[1], 0.8);
  if (c.winter) {
    p.rect(-158, -240, 316, 10, SNOWC);
    p.oval(-60, -241, 56, 6, SNOWC);
    for (let i = 0; i < 5; i++) p.rect(-140 + i * 62, -232, 12, 14 + (i % 2) * 8, SNOWC);
    p.rect(-186, -153, 50, 5, SNOWC);
    p.rect(136, -153, 46, 5, SNOWC);
    p.rect(-218, -102, 36, 5, SNOWC);
    p.rect(180, -102, 36, 5, SNOWC);
  }
}

// --- arch ----------------------------------------------------------------------
const OUTER: [number, number][] = [[0, 212], [-70, 206], [-140, 190], [-190, 160], [-222, 112], [-238, 56], [-244, 0]];
const INNER: [number, number][] = [[0, 132], [-70, 126], [-120, 106], [-155, 74], [-172, 36], [-178, 0]];

function drawArch(p: Pen, c: ArtCtx): void {
  const ho = (y: number) => lerpTable(OUTER, y);
  const hi = (y: number) => (y < INNER[INNER.length - 1][0] ? 0 : lerpTable(INNER, y));
  const pts: number[] = [];
  for (const [y, w] of OUTER) pts.push(-w, y);
  pts.push(-OUTER[OUTER.length - 1][1] * 0, -246);
  for (let i = OUTER.length - 1; i >= 0; i--) pts.push(OUTER[i][1], OUTER[i][0]);
  // inner opening (right side going back to the left)
  for (let i = 0; i < INNER.length; i++) pts.push(INNER[i][1], INNER[i][0]);
  pts.push(0, INNER[INNER.length - 1][0]);
  for (let i = INNER.length - 1; i >= 0; i--) pts.push(-INNER[i][1], INNER[i][0]);
  // fix polygon order: build explicitly instead
  const poly: number[] = [];
  poly.push(-ho(0), 0);
  for (let y = -10; y >= -246; y -= 6) poly.push(-ho(Math.max(y, -240)), y);
  poly.push(-4, -246, 4, -246);
  for (let y = -240; y <= 0; y += 6) poly.push(ho(y), y);
  poly.push(ho(0), 0);
  // inner (right pillar inner edge from ground up, over the top, down the left)
  poly.push(hi(0), 0);
  const itop = INNER[INNER.length - 1][0];
  for (let y = -6; y >= itop; y -= 6) poly.push(hi(y), y);
  for (let y = itop; y <= 0; y += 6) poly.push(-hi(y), y);
  void pts;
  // The polygon traced above is not valid as a single loop with symmetric sampling, so draw pieces:
  const band = (ya: number, yb: number, col: number) => {
    const left: number[] = [];
    const right: number[] = [];
    const step = (yb - ya) / Math.max(1, Math.ceil(Math.abs(yb - ya) / 6));
    for (let y = ya; Math.abs(y - ya) <= Math.abs(yb - ya) + 0.01; y += step) {
      left.push(-ho(y), y);
      right.push(ho(y), y);
    }
    const li: number[] = [];
    const ri: number[] = [];
    for (let y = yb; Math.abs(y - yb) <= Math.abs(yb - ya) + 0.01; y -= step) {
      li.push(-hi(y) + 0.8, y);
      ri.push(hi(y) - 0.8, y);
    }
    p.poly([...left, ...li], col);
    p.poly([...right, ...ri], col);
  };
  let bi = 0;
  for (let ya = 0; ya > -246; ya -= 36) {
    const yb = Math.max(ya - 36, -243);
    band(ya, yb, STRATA[bi++ % 4]);
  }
  if (p.inkPass) return;
  // darker right side shade on pillar, light on left
  for (let y = 0; y > -170; y -= 6) {
    p.fill([ho(y) - 26, y, ho(y), y, ho(y - 6), y - 6, ho(y - 6) - 26, y - 6], SHADE, 0.1);
    p.fill([-ho(y), y, -ho(y) + 10, y, -ho(y - 6) + 10, y - 6, -ho(y - 6), y - 6], 0xffffff, 0.15);
  }
  p.stroke([-210, -80, -196, -60, -206, -30], darken(STRATA[2], 0.3), 2.5, 0.6);
  p.stroke([160, -140, 168, -112, 160, -90], darken(STRATA[2], 0.3), 2.5, 0.6);
  p.stroke([-70, -200, -52, -184, -40, -198], darken(STRATA[1], 0.3), 2.5, 0.6);
  p.oval(-224, -3, 40, 6, STRATA[1], 0.8);
  p.oval(228, -3, 40, 6, STRATA[1], 0.8);
  if (c.winter) {
    p.oval(0, -244, 62, 8, SNOWC);
    p.oval(-90, -226, 40, 7, SNOWC);
    p.oval(90, -226, 40, 7, SNOWC);
    p.oval(-200, -150, 24, 6, SNOWC);
    p.oval(200, -150, 24, 6, SNOWC);
  }
}

// --- red rock ------------------------------------------------------------------
function drawRedRock(p: Pen, c: ArtCtx): void {
  const A = 0xc8603c;
  const B = 0xdc7a4a;
  p.rrect(-54, -42, 108, 42, 18, A);
  p.rrect(-40, -66, 60, 34, 14, B);
  p.rrect(8, -80, 40, 48, 16, darken(B, 0.06));
  if (p.inkPass) return;
  p.stroke([-52, -26, -20, -28, 20, -24, 52, -27], darken(A, 0.25), 2.5, 0.6);
  p.stroke([-38, -48, -6, -50, 18, -46], darken(B, 0.25), 2.5, 0.6);
  p.stroke([12, -62, 46, -60], darken(B, 0.25), 2.5, 0.6);
  p.rect(30, -42, 22, 40, SHADE, 0.0);
  p.oval(34, -20, 20, 17, SHADE, 0.1);
  p.oval(30, -56, 12, 20, SHADE, 0.1);
  p.oval(-30, -36, 14, 5, 0xffffff, 0.3);
  p.oval(-22, -60, 9, 4, 0xffffff, 0.3);
  p.oval(22, -74, 7, 4, 0xffffff, 0.3);
  p.stroke([-30, -14, -24, -6], darken(A, 0.3), 2, 0.5);
  if (c.winter) {
    p.oval(-10, -42, 32, 6, SNOWC);
    p.oval(28, -76, 16, 6, SNOWC);
    p.oval(-20, -68, 20, 5, SNOWC);
  }
}

// --- tumbleweed ----------------------------------------------------------------
function drawTumbleweed(p: Pen): void {
  p.c(0, -24, 23, 0xd9b574);
  if (p.inkPass) return;
  const d = 0xa4793f;
  const l = 0xecd199;
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 16; i++) {
    const a0 = rnd() * TAU;
    const r0 = 6 + rnd() * 16;
    const pts: number[] = [];
    for (let j = 0; j < 5; j++) {
      const a = a0 + j * 0.7;
      const r = Math.min(23, r0 + (rnd() - 0.4) * 10);
      pts.push(Math.cos(a) * r, -24 + Math.sin(a) * r);
    }
    p.stroke(pts, i % 3 === 0 ? l : d, 1.8, 0.85);
  }
  p.oval(8, -12, 14, 10, SHADE, 0.08);
  p.dot(-9, -34, 3, 0xffffff, 0.3);
}

// --- wagon ---------------------------------------------------------------------
function wheel(p: Pen, x: number, y: number, r: number): void {
  p.c(x, y, r, 0xb98450);
  p.c(x, y, r - 5, 0xfff4de);
  p.c(x, y, 4, 0x8a5a36);
}

function drawWagon(p: Pen, c: ArtCtx): void {
  const wood = 0xb97a4a;
  // tongue
  p.line(60, -20, 100, -8, 0x8a5a36, 5);
  // body
  p.rrect(-68, -50, 136, 28, 6, wood);
  // canvas hood
  const hood: number[] = [-62, -50];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI;
    hood.push(Math.cos(a) * 62, -50 + Math.sin(a) * 58);
  }
  hood.push(62, -50);
  p.poly(hood, 0xfff4de);
  p.rrect(-76, -52, 152, 8, 3, 0x8a5a36);
  // wheels
  wheel(p, -38, -22, 24);
  wheel(p, 42, -18, 20);
  if (p.inkPass) return;
  // spokes
  for (const [wx, wy, r] of [[-38, -22, 24], [42, -18, 20]] as const) {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4 + 0.3;
      p.stroke([wx - Math.cos(a) * (r - 5), wy - Math.sin(a) * (r - 5), wx + Math.cos(a) * (r - 5), wy + Math.sin(a) * (r - 5)], 0xb98450, 2.5);
    }
    p.dot(wx, wy, 4, 0x8a5a36);
    p.dot(wx - 1, wy - 1, 1.4, 0xffffff, 0.5);
  }
  // hood ribs
  for (const rx of [-40, -14, 14, 40]) {
    p.stroke([rx, -50, rx * 0.96, -50 - Math.sqrt(Math.max(0, 1 - (rx / 62) ** 2)) * 58], 0xe0cca6, 2, 0.8);
  }
  p.fill([20, -50, 62, -50, 58, -80, 46, -96, 34, -104], SHADE, 0.1);
  p.oval(-34, -90, 18, 6, 0xffffff, 0.45);
  p.stroke([-66, -45, 66, -45], darken(wood, 0.2), 2, 0.6);
  p.stroke([-66, -36, 66, -36], darken(wood, 0.2), 2, 0.4);
  p.rect(30, -48, 36, 24, SHADE, 0.08);
  // opening glimpse
  p.dot(-70, -48, 0, 0xffffff);
  void TIRE;
  if (c.winter) p.oval(0, -106, 30, 7, SNOWC);
}

// --- windpump ------------------------------------------------------------------
const HUB_Y = -142;

function drawWindpump(p: Pen, c: ArtCtx): void {
  const steel = 0x8f9bb0;
  const dark = 0x6d7890;
  // legs
  p.line(-24, 0, -6, HUB_Y + 14, steel, 4.5);
  p.line(24, 0, 6, HUB_Y + 14, steel, 4.5);
  // cross braces
  const lx = (y: number) => 24 - ((24 - 6) * -y) / (-HUB_Y - 14);
  for (let i = 0; i < 5; i++) {
    const y = -12 - i * 27;
    const y2 = y - 27;
    p.line(-lx(y), y, lx(y2), y2, dark, 2.5);
    p.line(lx(y), y, -lx(y2), y2, dark, 2.5);
  }
  p.line(-lx(-12), -12, lx(-12), -12, dark, 3);
  p.rrect(-9, HUB_Y + 8, 18, 14, 4, dark);
  // tail
  p.line(0, HUB_Y, 56, HUB_Y + 4, dark, 4);
  p.poly([46, HUB_Y - 4, 82, HUB_Y - 12, 82, HUB_Y + 16, 52, HUB_Y + 8], 0xff5d4a);
  // base stone
  p.ell(0, -3, 34, 8, 0xb4bcc8);
  if (p.inkPass) return;
  p.stroke([-24, -3, -6, HUB_Y + 16], 0xffffff, 1.5, 0.35);
  p.fill([52, HUB_Y + 8, 82, HUB_Y + 16, 82, HUB_Y - 12, 70, HUB_Y - 8], SHADE, 0.14);
  p.oval(-8, -3, 16, 3, 0xffffff, 0.3);
  p.dot(0, HUB_Y, 4, 0x6d7890);
  if (c.winter) {
    p.oval(0, HUB_Y + 8, 10, 3, SNOWC);
    p.oval(0, -8, 30, 4, SNOWC);
  }
}

function drawWindpumpWheel(p: Pen): void {
  const n = 12;
  const rot = 0.2;
  p.c(0, 0, 30, 0xd8dfeb, 0);
  for (let i = 0; i < n; i++) {
    const a = rot + (i * TAU) / n;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const px = -dy;
    const py = dx;
    p.poly(
      [dx * 8, dy * 8, dx * 30 + px * 4, dy * 30 + py * 4, dx * 31 - px * 4, dy * 31 - py * 4, dx * 8 - px * 3, dy * 8 - py * 3],
      i % 2 ? 0xe9eef5 : 0xc3cddd,
    );
  }
  p.arc(0, 0, 21, 0, TAU, 0x8f9bb0, 3);
  p.c(0, 0, 7, 0xff5d4a);
  if (p.inkPass) return;
  p.dot(-2, -2, 2.2, 0xffffff, 0.5);
}

// --- camel ---------------------------------------------------------------------
function drawCamel(p: Pen, c: ArtCtx): void {
  const fur = 0xe3b878;
  const lite = 0xf1d3a0;
  const t = c.tint % 2;
  // far legs
  for (const lx of [-30, 20]) p.rrect(lx - 5, -46, 10, 46, 4, darken(fur, 0.12));
  // tail
  p.line(-44, -62, -54, -38, fur, 4);
  p.c(-54, -35, 4.5, 0x8a5a36);
  // body + hump
  p.ell(0, -62, 48, 24, fur);
  p.ell(-8, -88, 18, 20, fur);
  // neck + head
  p.cap(38, -64, 52, -98, 11, fur);
  p.ell(62, -104, 17, 13, fur);
  p.ell(72, -99, 10, 8, lite);
  p.poly([48, -112, 50, -126, 58, -114], fur);
  // near legs
  for (const lx of [-20, 30]) {
    p.rrect(lx - 6, -46, 12, 46, 5, fur);
    p.rect(lx - 6, -6, 12, 6, 0x8a5a36);
  }
  if (t === 1) p.poly([-26, -80, 10, -80, 22, -56, -40, -56], 0xe84a5f);
  if (p.inkPass) return;
  for (const lx of [-30, 20]) p.rect(lx - 5, -6, 10, 6, 0x6a4a2a);
  if (t === 1) {
    p.stroke([-30, -72, 18, -72], 0xffd23f, 2.5);
    for (let x = -34; x < 16; x += 10) p.dot(x + 6, -63, 1.8, 0xfffaf0);
    p.fill([4, -80, 10, -80, 22, -56, 12, -56], SHADE, 0.12);
  }
  p.oval(14, -52, 30, 10, SHADE, 0.1);
  p.oval(-8, -96, 8, 5, 0xffffff, 0.3);
  p.oval(-20, -74, 14, 5, 0xffffff, 0.25);
  p.fill([58, -104, 82, -100, 72, -91], lite, 0);
  p.eyes(-108, 0, 0, 0);
  p.dot(60, -109, 2.8, EYE);
  p.dot(59.2, -110, 0.9, 0xffffff);
  p.dot(76, -101, 1.3, 0x8a5a36);
  p.arc(70, -96, 6, 0.4, 2.4, EYE, 1.6, 0.84);
  p.dot(64, -97, 3, 0xff7389, 0.4);
  p.oval(52, -126, 2, 4, 0xffa5b3, 0.0);
  if (c.winter) p.oval(-8, -104, 12, 4, SNOWC);
}

// --- desert flower -------------------------------------------------------------
function drawDesertFlower(p: Pen, c: ArtCtx): void {
  const leaf = 0x6fb59b;
  const leaf2 = 0x88c9ae;
  const L: [number, number, number][] = [[-22, -30, 0], [22, -30, 1], [-10, -42, 1], [10, -42, 0], [0, -46, 1]];
  for (const [tx, ty, k] of L) {
    const bx = tx * 0.25;
    p.poly([bx - 7, 0, bx + 7, 0, tx, ty], k ? leaf2 : leaf);
  }
  if (!c.winter) {
    const fl: [number, number, number, number][] = [[-14, -20, 0xff5d8a, 0], [16, -24, 0xffc83d, 0], [2, -36, 0xff8a3d, 0]];
    for (const [fx, fy, col] of fl) {
      p.line(fx * 0.4, -4, fx, fy, 0x4f9a52, 2.5);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        p.c(fx + Math.cos(a) * 4.5, fy + Math.sin(a) * 4.5, 3.8, col);
      }
      p.c(fx, fy, 3, 0xfff1a0);
    }
  }
  if (p.inkPass) return;
  p.fill([-6, 0, 6, 0, 10, -30, 0, -44], SHADE, 0.12);
  p.stroke([0, -4, 0, -38], lighten(leaf2, 0.4), 1.5, 0.6);
  p.stroke([-12, -5, -18, -26], lighten(leaf, 0.4), 1.5, 0.6);
  if (c.winter) {
    for (const [tx, ty] of L) p.dot(tx * 0.95, ty + 4, 4, SNOWC);
    p.oval(0, -3, 18, 4, SNOWC);
  }
}

// --- lizard --------------------------------------------------------------------
function drawLizard(p: Pen, c: ArtCtx): void {
  const rock = 0xb4a090;
  const g = 0x7ccf5c;
  p.poly([-26, 0, 26, 0, 22, -10, 8, -14, -14, -13, -24, -9], rock);
  // tail curl
  p.cap(-6, -17, -20, -18, 3.5, g);
  p.cap(-20, -18, -28, -23, 2.5, g);
  p.cap(-28, -23, -26, -29, 1.8, g);
  // legs
  p.cap(-2, -15, -6, -11, 2.5, g);
  p.cap(10, -15, 14, -11, 2.5, g);
  p.ell(2, -20, 14, 6.5, g);
  p.c(19, -23, 7, g);
  if (p.inkPass) return;
  p.oval(2, -17, 10, 3, lighten(g, 0.45), 0.6);
  for (const dx of [-6, 2, 9]) p.dot(dx, -23, 2, darken(g, 0.2));
  p.dot(21, -26, 2.8, 0xffffff);
  p.dot(21.6, -25.8, 1.6, EYE);
  p.arc(21, -21, 3.5, 0.4, 2.6, EYE, 1.2, 0.84);
  p.dot(25, -21, 2, 0xff7389, 0.4);
  p.oval(8, -4, 12, 4, SHADE, 0.12);
  p.oval(-12, -10, 8, 2.5, 0xffffff, 0.3);
  p.stroke([4, -8, 10, -9], darken(rock, 0.2), 1.6, 0.6);
  if (c.winter) p.oval(-6, -13, 14, 3, SNOWC);
}

export const CANYON_ART: ArtRegistry = {
  cactus: { draw: drawCactus, shadow: 26, tints: 3, seasonal: true },
  cactus_small: { draw: drawCactusSmall, shadow: 22, tints: 2, seasonal: true },
  mesa: { draw: drawMesa, shadow: 0, seasonal: true },
  arch: { draw: drawArch, shadow: 0, seasonal: true },
  red_rock: { draw: drawRedRock, shadow: 56, seasonal: true },
  tumbleweed: { draw: (p) => drawTumbleweed(p), shadow: 24, anim: 'bob' },
  wagon: { draw: drawWagon, shadow: 74, seasonal: true },
  windpump: { draw: drawWindpump, shadow: 30, seasonal: true, parts: [{ key: 'windpump_wheel', x: 0, y: HUB_Y, spin: 1.6 }] },
  windpump_wheel: { draw: (p) => drawWindpumpWheel(p) },
  camel: { draw: drawCamel, shadow: 56, tints: 2, seasonal: true },
  desert_flower: { draw: drawDesertFlower, shadow: 22, seasonal: true },
  lizard: { draw: drawLizard, shadow: 26, seasonal: true },
};
