/**
 * Distant backdrop in four parallax planes, back to front:
 *   ridge (PAR_PEAKS): pale far silhouettes per biome: mountain peaks, mesas, ice-cream peaks,
 *                      a castle on its hill, a pine ridge, soft blue mountains;
 *   far   (PAR_FAR):   far hills + treeline / village / skyline / the sea horizon with ships;
 *   mid   (PAR_MID):   middle hills with little trees, cacti, lollipops, palms, towers;
 *   near  (PAR_NEAR):  near hills with trees, the farm, the windmill and the lake strip.
 * Each plane is one ShapeBatch shifted sideways by view.cam * its factor and redrawn every frame.
 * The two biomes around the horizon cross-fade (WorldState.bw). Colours are ungraded; the renderer
 * grades the whole container.
 */

import { Container } from 'pixi.js';
import { ShapeBatch } from '../ShapeBatch';
import { Biome, PEAKS } from '../../config/biomes';
import { PAR_FAR, PAR_MID, PAR_NEAR, PAR_PEAKS } from '../../config/constants';
import { darken, lighten, mix } from '../../core/color';
import { clamp, fposmod, hash, smoothstep } from '../../core/math';
import type { FrameCtx } from '../FrameCtx';

const PAR_M = 260;
const ROOFS = [0xff5d5d, 0x4a90e2, 0xff8a3d, 0x8e6bd8];
const PAL = [0xff9aa2, 0xffd166, 0x8fd3ff, 0xb5e48c, 0xc9a7ff, 0xffb47a];
const CANDY = [0xff8fc0, 0x8fe3c8, 0xfff07a, 0xc9a7ff, 0xffb47a];

/** Hill colour shift per biome: [colour, amount on far hills, amount on near hills]. */
const HILL_TINT: Partial<Record<number, readonly [number, number, number]>> = {
  [Biome.Canyon]: [0xe39a62, 0.7, 0.72],
  [Biome.Candy]: [0xffb3d6, 0.55, 0.5],
  [Biome.Forest]: [0x3f8f5a, 0.2, 0.25],
  [Biome.Mount]: [0x9fb39a, 0.2, 0.15],
};

type TreeKind = 'round' | 'pine' | 'cactus' | 'lolly' | 'palm';

export class BackdropLayer {
  readonly container = new Container();
  private readonly gRidge = new ShapeBatch();
  private readonly gFar = new ShapeBatch();
  private readonly gMid = new ShapeBatch();
  private readonly gNear = new ShapeBatch();

  // Per-frame state.
  private w = 1280;
  private h = 200;
  private lakeW = 0;
  private hp: number[] = [];
  private sh = 0;
  private f!: FrameCtx;

  constructor() {
    this.container.addChild(this.gRidge, this.gFar, this.gMid, this.gNear);
  }

  update(f: FrameCtx): void {
    this.f = f;
    const { view, world } = f;
    this.w = view.w;
    this.h = view.horizon;
    this.lakeW = world.lakeW;
    this.hp = world.hillP;
    const h = this.h;
    const pair = this.pair();

    // --- ridge: the farthest silhouettes ---
    const gr = this.gRidge;
    gr.clear();
    this.sh = view.cam * PAR_PEAKS;
    gr.x = this.sh;
    for (const [bi, a] of pair) this.ridge(gr, bi, a);

    // --- far hills ---
    const gf = this.gFar;
    gf.clear();
    this.sh = view.cam * PAR_FAR;
    gf.x = this.sh;
    const farTop = this.samples(20, (x) => this.hfar(x));
    const hfarCol = this.tinted(world.tc('hill_far'), 1);
    this.fillUnder(gf, farTop, h + 6, hfarCol, 1);
    this.rim(gf, farTop, hfarCol, 0.35);
    if (this.lakeW > 0.01) this.seaHorizon(gf);
    const wf = world.bw(Biome.Forest);
    if (wf > 0.01) this.treeline(gf, true, wf);
    const wv = world.bw(Biome.Village);
    if (wv > 0.01) this.farVillage(gf, wv);
    const wt = world.bw(Biome.Town);
    if (wt > 0.01) this.skyline(gf, wt);

    // --- mid hills ---
    const gm = this.gMid;
    gm.clear();
    this.sh = view.cam * PAR_MID;
    gm.x = this.sh;
    const midTop = this.samples(20, (x) => this.hmid(x));
    const hnCol = this.tinted(world.tc('hill_near'), 2);
    const midCol = mix(hfarCol, hnCol, 0.5);
    for (const [bi, a] of pair) this.midDecor(gm, bi, a, midCol);
    this.fillUnder(gm, midTop, h + 6, midCol, 1);
    this.rim(gm, midTop, midCol, 0.35);
    for (const [bi, a] of pair) this.midFront(gm, bi, a);

    // --- near hills ---
    const gn = this.gNear;
    gn.clear();
    this.sh = view.cam * PAR_NEAR;
    gn.x = this.sh;
    const near = this.samples(20, (x) => this.hnear(x));
    for (const [bi, a] of pair) this.nearTrees(gn, bi, a, hnCol);
    const wfa = world.bw(Biome.Farm);
    if (wfa > 0.01) this.farFarm(gn, wfa);
    this.fillUnder(gn, near, h + 6, hnCol, 1);
    // Soft darker band lower in the hills, lighter rim on top.
    this.fillUnder(gn, near.map((v, i) => (i & 1 ? v + 16 : v)), h + 6, darken(hnCol, 0.12), 0.22);
    this.rim(gn, near, hnCol, 0.4);
    if (wf > 0.01) this.treeline(gn, false, wf);
    if (wfa > 0.01) {
      const furrow = darken(hnCol, 0.12);
      for (let j = 0; j < 3; j++) {
        const line: number[] = [];
        for (let i = 0; i < near.length; i += 2) line.push(near[i], near[i + 1] + 7 + 7 * j);
        gn.poly(line, false).stroke({ width: 2, color: furrow, alpha: 0.6 * wfa });
      }
    }
    if (wv > 0.01) this.farWindmill(gn, wv);
    if (this.lakeW > 0.01) {
      const lw = this.lakeW;
      gn.rect(this.w * 0.56, h - 3, this.w * 0.44 + PAR_M + Math.abs(view.cam), 9).fill({ color: world.tc('water'), alpha: lw });
      for (const sx of [0.7, 0.86]) {
        const px = this.w * sx + Math.sin(world.clock * 0.2 + sx * 9) * 20;
        const py = h - 2;
        gn.poly([px, py, px + 8, py, px + 1, py - 13]).fill({ color: 0xffffff, alpha: lw });
      }
    }
  }

  // --- helpers -----------------------------------------------------------------

  /** The (up to two) biomes on the horizon with their weights. */
  private pair(): [number, number][] {
    // Reused arrays (callers only iterate them within the frame).
    const wd = this.f.world;
    const out = this.pairOut;
    const e = this.pairEnt;
    let n = 0;
    if (wd.bdA === wd.bdB) {
      e[0][0] = wd.bdA;
      e[0][1] = 1;
      n = 1;
    } else {
      if (1 - wd.bdT > 0.01) {
        e[n][0] = wd.bdA;
        e[n][1] = 1 - wd.bdT;
        n++;
      }
      if (wd.bdT > 0.01) {
        e[n][0] = wd.bdB;
        e[n][1] = wd.bdT;
        n++;
      }
    }
    out.length = n;
    for (let i = 0; i < n; i++) out[i] = e[i];
    return out;
  }
  private treeLeaf = -1;
  private treeEdge = 0;
  private treeTrunk = 0;
  private readonly pairEnt: [number, number][] = [[0, 0], [0, 0]];
  private readonly pairOut: [number, number][] = [];

  /** Season hill colour shifted toward the horizon biomes' own colour (1 = far, 2 = near). */
  private tinted(col: number, which: 1 | 2): number {
    const wd = this.f.world;
    let c = col;
    const snow = wd.winter ? 0.35 : 1;
    for (const [bi, a] of this.pair()) {
      const t = HILL_TINT[bi];
      if (t) c = mix(c, t[0], t[which] * a * snow);
    }
    return c;
  }

  private lx0(step: number): number {
    return Math.floor((-PAR_M - this.sh) / step) * step;
  }
  private lx1(): number {
    return this.w + PAR_M - this.sh;
  }
  private wrapX(x: number, m: number): number {
    return fposmod(x + this.sh + m, this.w + 2 * m) - m - this.sh;
  }

  private flat(x: number, k: number, a = 0.5, b = 0.66): number {
    return 1 - this.lakeW * k * smoothstep(this.w * a, this.w * b, x);
  }

  private hridge(x: number): number {
    const p = this.hp;
    return this.h - (p[0] * 1.6 + 30 * Math.sin(x * 0.0043 + 0.3) + 14 * Math.sin(x * 0.012 + 1.7)) * this.flat(x, 0.92);
  }
  private hfar(x: number): number {
    const p = this.hp;
    return this.h - (p[0] + p[1] * Math.sin(x * 0.0062 + 1.3) + p[2] * Math.sin(x * 0.017 + 0.4)) * this.flat(x, 0.88, 0.5, 0.68);
  }
  private hmid(x: number): number {
    const p = this.hp;
    return this.h - ((p[0] + p[3]) * 0.55 + p[4] * Math.sin(x * 0.0083 + 0.7) + p[5] * Math.sin(x * 0.024 + 2.1)) * this.flat(x, 0.93, 0.5, 0.64);
  }
  private hnear(x: number): number {
    const p = this.hp;
    return this.h - (p[3] + p[4] * Math.sin(x * 0.0105 + 2) + p[5] * Math.sin(x * 0.029 + 1)) * this.flat(x, 0.95, 0.5, 0.62);
  }

  /** Mountain range height at x; repeats every screen width. */
  private peakH(x: number): number {
    const w = this.w;
    const xm = fposmod(x, w);
    let best = 0;
    for (const [px, ph] of PEAKS) {
      let dx = Math.abs(xm - px * w);
      dx = Math.min(dx, w - dx);
      best = Math.max(best, ph - dx * 1.25);
    }
    return best;
  }

  /** Flat [x, y, x, y...] of a top edge sampled every `step` px across the layer. */
  private samples(step: number, fn: (x: number) => number): number[] {
    const out: number[] = [];
    const x1 = this.lx1() + step;
    for (let x = this.lx0(step); x <= x1; x += step) out.push(x, fn(x));
    return out;
  }

  private fillUnder(g: ShapeBatch, top: number[], bottom: number, color: number, alpha: number): void {
    g.fillUnder(top, bottom, { color, alpha });
  }

  private rim(g: ShapeBatch, top: number[], base: number, alpha: number): void {
    g.poly(top, false).stroke({ width: 2, color: lighten(base, 0.35), alpha, join: 'round' });
  }

  /** Repeating slots across the layer: calls fn(x, i) for n evenly spread (jittered) positions per screen. */
  private slots(n: number, seed: number, m: number, fn: (x: number, i: number) => void): void {
    for (let i = 0; i < n; i++) {
      const x = this.wrapX(((i + 0.5 + (hash(i * 7 + seed) - 0.5) * 0.7) / n) * (this.w + 2 * m) - m, m);
      fn(x, i);
    }
  }

  /** Fades things out over the open water on the right. */
  private dry(x: number): number {
    return 1 - this.lakeW * smoothstep(this.w * 0.5, this.w * 0.6, x);
  }

  /** A little backdrop tree (or cactus, lollipop, palm) standing at (x, y), size s. */
  private tree(g: ShapeBatch, kind: TreeKind, x: number, y: number, s: number, leaf: number, a: number): void {
    if (leaf !== this.treeLeaf) {
      this.treeLeaf = leaf;
      this.treeEdge = darken(leaf, 0.42);
      this.treeTrunk = mix(0x7a4a2e, leaf, 0.15);
    }
    const edge = this.treeEdge;
    const trunk = this.treeTrunk;
    switch (kind) {
      case 'round':
        g.rect(x - 1.3 * s, y - 6 * s, 2.6 * s, 6.5 * s).fill({ color: trunk, alpha: a });
        g.circle(x, y - 10 * s, 6.6 * s).fill({ color: edge, alpha: a });
        g.circle(x + 3 * s, y - 8 * s, 4.6 * s).fill({ color: edge, alpha: a });
        g.circle(x, y - 10 * s, 5.6 * s).fill({ color: leaf, alpha: a });
        g.circle(x + 3 * s, y - 8 * s, 3.7 * s).fill({ color: leaf, alpha: a });
        g.circle(x - 1.8 * s, y - 12 * s, 2 * s).fill({ color: lighten(leaf, 0.25), alpha: a * 0.8 });
        break;
      case 'pine':
        g.rect(x - 1 * s, y - 4 * s, 2 * s, 4.5 * s).fill({ color: trunk, alpha: a });
        g.poly([x - 6.5 * s, y - 3 * s, x + 6.5 * s, y - 3 * s, x, y - 22 * s]).fill({ color: edge, alpha: a });
        g.poly([x - 5.2 * s, y - 4 * s, x + 5.2 * s, y - 4 * s, x, y - 20 * s]).fill({ color: leaf, alpha: a });
        if (this.f.world.winter) g.poly([x - 2.2 * s, y - 14 * s, x + 2.2 * s, y - 14 * s, x, y - 20 * s]).fill({ color: 0xffffff, alpha: a });
        break;
      case 'cactus': {
        const c = mix(0x4fae5a, leaf, 0.2);
        g.roundRect(x - 2.4 * s, y - 16 * s, 4.8 * s, 16 * s, 2.4 * s).fill({ color: c, alpha: a });
        g.roundRect(x - 7 * s, y - 12 * s, 3.4 * s, 7 * s, 1.7 * s).fill({ color: c, alpha: a });
        g.rect(x - 6 * s, y - 7 * s, 4 * s, 2.4 * s).fill({ color: c, alpha: a });
        g.roundRect(x + 3.6 * s, y - 14 * s, 3.4 * s, 6 * s, 1.7 * s).fill({ color: c, alpha: a });
        g.rect(x + 2 * s, y - 10 * s, 4 * s, 2.4 * s).fill({ color: c, alpha: a });
        break;
      }
      case 'lolly': {
        g.rect(x - 0.8 * s, y - 10 * s, 1.6 * s, 10 * s).fill({ color: 0xfff6ee, alpha: a });
        g.circle(x, y - 14 * s, 6 * s).fill({ color: darken(leaf, 0.2), alpha: a });
        g.circle(x, y - 14 * s, 5 * s).fill({ color: leaf, alpha: a });
        g.circle(x, y - 14 * s, 2.6 * s).fill({ color: 0xffffff, alpha: a * 0.7 });
        break;
      }
      case 'palm': {
        const tc = 0xb07c4a;
        g.moveTo(x, y).quadraticCurveTo(x + 2 * s, y - 9 * s, x + 4 * s, y - 18 * s).stroke({ width: 2.2 * s, color: tc, alpha: a });
        const tx = x + 4 * s;
        const ty = y - 18 * s;
        for (const ang of [-2.7, -2.1, -1.2, -0.5, 0.2]) {
          const ex = tx + Math.cos(ang) * 9 * s;
          const ey = ty + Math.sin(ang) * 5 * s + 3 * s;
          g.poly([tx, ty - 1 * s, ex, ey, tx + Math.cos(ang + 0.4) * 4 * s, ty + 1.5 * s]).fill({ color: leaf, alpha: a });
        }
        break;
      }
    }
  }

  // --- ridge ---------------------------------------------------------------------

  private ridge(g: ShapeBatch, bi: number, a: number): void {
    const wd = this.f.world;
    const fog = wd.fogColor();
    const h = this.h;
    switch (bi) {
      case Biome.Mount:
        this.peaks(g, a);
        return;
      case Biome.Canyon: {
        // Mesas: flat-topped buttes with a pale strata band.
        const rock = mix(mix(0xd9845a, wd.tc('hill_far'), 0.15), fog, 0.42);
        const band = lighten(rock, 0.14);
        this.slots(7, 3, 160, (x, i) => {
          const ht = 50 + 60 * hash(i * 3 + 1);
          const tw = 50 + 70 * hash(i * 5 + 2);
          const bw = tw + ht * 0.9;
          const al = a * this.dry(x);
          if (al < 0.02) return;
          const top = h - ht;
          g.poly([x - bw / 2, h + 4, x - tw / 2, top, x + tw / 2, top, x + bw / 2, h + 4]).fill({ color: rock, alpha: al });
          g.poly([x - tw / 2 - ht * 0.15, top + ht * 0.3, x + tw / 2 + ht * 0.15, top + ht * 0.3, x + tw / 2 + ht * 0.2, top + ht * 0.4, x - tw / 2 - ht * 0.2, top + ht * 0.4])
            .fill({ color: band, alpha: al });
          if (wd.winter) g.rect(x - tw / 2, top, tw, 4).fill({ color: 0xffffff, alpha: al });
        });
        return;
      }
      case Biome.Candy: {
        // Ice-cream mountains: round pastel scoops with a dripping rim and sprinkles.
        this.slots(6, 11, 180, (x, i) => {
          const rx = 70 + 50 * hash(i * 7 + 3);
          const ry = 46 + 34 * hash(i * 11 + 4);
          const al = a * this.dry(x);
          if (al < 0.02) return;
          const scoop = mix(CANDY[i % CANDY.length], fog, 0.38);
          const by = h - 18;
          g.ellipse(x, by, rx, ry).fill({ color: scoop, alpha: al });
          for (let k = -2; k <= 2; k++) g.circle(x + k * rx * 0.36, by + ry * 0.18, rx * 0.2).fill({ color: scoop, alpha: al });
          g.ellipse(x - rx * 0.3, by - ry * 0.55, rx * 0.28, ry * 0.16).fill({ color: lighten(scoop, 0.35), alpha: al * 0.8 });
          if (hash(i * 5 + 9) > 0.4) g.circle(x + rx * 0.1, by - ry - 6, 9).fill({ color: mix(0xff3d5a, fog, 0.3), alpha: al });
        });
        return;
      }
      case Biome.Kingdom: {
        this.softRidge(g, a, mix(0xb9b4e6, fog, 0.4));
        // The king's castle on a far hill.
        const x = this.wrapX(this.w * 0.28, 200);
        const al = a * this.dry(x);
        const wall = mix(0xe6dcff, fog, 0.35);
        const roof = mix(0xb08ae0, fog, 0.35);
        const by = h - 34;
        const k = 0.62;
        g.ellipse(x, by + 6, 110, 22).fill({ color: mix(0xb9b4e6, fog, 0.4), alpha: al });
        g.rect(x - 46 * k, by - 40 * k, 92 * k, 40 * k).fill({ color: wall, alpha: al });
        for (const [tx0, th0] of [[-50, 70], [-18, 92], [18, 80], [50, 64]]) {
          const tx = tx0 * k;
          const th = th0 * k;
          g.rect(x + tx - 9 * k, by - th, 18 * k, th).fill({ color: wall, alpha: al });
          g.poly([x + tx - 12 * k, by - th, x + tx + 12 * k, by - th, x + tx, by - th - 26 * k]).fill({ color: roof, alpha: al });
          g.moveTo(x + tx, by - th - 26 * k).lineTo(x + tx, by - th - 34 * k).stroke({ width: 1.5, color: roof, alpha: al });
          g.poly([x + tx, by - th - 34 * k, x + tx + 7, by - th - 31 * k, x + tx, by - th - 28 * k]).fill({ color: mix(0xff6f91, fog, 0.3), alpha: al });
        }
        if (wd.night > 0.1) {
          for (const tx of [-11, 11, 0]) g.rect(x + tx - 2, by - 20, 3, 4).fill({ color: 0xffd966, alpha: al * wd.night });
        }
        return;
      }
      case Biome.Forest: {
        // A far ridge of tall pines.
        const col = mix(mix(0x2f7f5b, wd.leaf(0), 0.25), fog, 0.5);
        const step = 14;
        const x0 = this.lx0(step);
        const x1 = this.lx1();
        let i = Math.round(x0 / step);
        const pts: number[] = [];
        for (let x = x0; x <= x1; x += step) {
          const base = this.hridge(x) + 46;
          pts.push(x, base + 6, x + step * 0.5, base - 10 - 16 * hash(i + 300));
          i++;
        }
        this.fillUnder(g, pts, this.h + 6, col, a);
        return;
      }
      default:
        this.softRidge(g, a, mix(mix(wd.tc('hill_far'), 0x8ea6dc, 0.62), fog, 0.3));
    }
  }

  /** Soft blue mountains far away. */
  private softRidge(g: ShapeBatch, a: number, col: number): void {
    const top = this.samples(18, (x) => this.hridge(x));
    this.fillUnder(g, top, this.h + 6, col, a);
    if (this.f.world.winter) this.rim(g, top, 0xffffff, 0.5 * a);
  }

  // --- far ---------------------------------------------------------------------

  /** Open sea on the right: a darker water line at the horizon with tiny ships sailing by. */
  private seaHorizon(g: ShapeBatch): void {
    const wd = this.f.world;
    const sw = wd.seaW;
    if (sw < 0.01) return;
    const fog = wd.fogColor();
    const sea = mix(mix(wd.tc('water'), 0x1f7fd0, 0.3), fog, 0.35);
    const x0 = this.w * 0.55 - this.sh;
    g.rect(x0, this.h - 5, this.w * 0.45 + PAR_M * 2, 11).fill({ color: sea, alpha: sw });
    for (let i = 0; i < 3; i++) {
      const span = this.w * 0.5 + 200;
      const x = x0 + 60 + fposmod(i * 260 + wd.clock * (5 + i * 2), span) - 100;
      const y = this.h - 4;
      const s = 0.8 + 0.3 * i;
      const hull = mix(0xff6f61, fog, 0.3);
      g.poly([x - 12 * s, y - 4 * s, x + 12 * s, y - 4 * s, x + 8 * s, y, x - 8 * s, y]).fill({ color: hull, alpha: sw });
      g.poly([x - 1, y - 5 * s, x - 1, y - 20 * s, x + 9 * s, y - 6 * s]).fill({ color: mix(0xffffff, fog, 0.25), alpha: sw });
    }
  }

  private treeline(g: ShapeBatch, far: boolean, a: number): void {
    const { world } = this.f;
    const col = mix(mix(0x2f8f5b, world.leaf(0), 0.4), world.tc(far ? 'hill_far' : 'hill_near'), far ? 0.42 : 0.22);
    const step = far ? 12 : 17;
    const x0 = this.lx0(step);
    const x1 = this.lx1();
    let i = Math.round(x0 / step);
    const pts: number[] = [];
    for (let x = x0; x <= x1; x += step) {
      const base = far ? this.hfar(x) : this.hnear(x);
      const th = far ? 8 + 8 * hash(i) : 14 + 12 * hash(i + 77);
      pts.push(x, base + 4, x + step * 0.5, base - th);
      i++;
    }
    this.fillUnder(g, pts, this.h + 6, col, a);
  }

  private farVillage(g: ShapeBatch, a: number): void {
    const { world } = this.f;
    const xs = [0.06, 0.15, 0.3, 0.37, 0.65, 0.73, 0.83, 0.95];
    const hf = world.tc('hill_far');
    const wall = mix(0xfff1d6, hf, 0.3);
    const night = world.night;
    for (let i = 0; i < xs.length; i++) {
      const x = this.wrapX(xs[i] * this.w, 30);
      const by = this.hfar(x) + 5;
      const roof = mix(ROOFS[i % ROOFS.length], hf, 0.3);
      g.rect(x - 8, by - 12, 16, 12).fill({ color: wall, alpha: a });
      g.poly([x - 11, by - 11, x + 11, by - 11, x, by - 21]).fill({ color: roof, alpha: a });
      if (night > 0.1) g.rect(x - 3, by - 8, 4, 4).fill({ color: 0xffd966, alpha: a * night });
    }
    const cx = this.wrapX(this.w * 0.22, 30);
    const cy = this.hfar(cx) + 5;
    g.rect(cx - 6, cy - 30, 12, 30).fill({ color: wall, alpha: a });
    const dome = mix(0xffd23f, hf, 0.25);
    g.circle(cx, cy - 32, 7).fill({ color: dome, alpha: a });
    g.moveTo(cx, cy - 38).lineTo(cx, cy - 48).stroke({ width: 2, color: dome, alpha: a });
  }

  private skyline(g: ShapeBatch, a: number): void {
    const { world } = this.f;
    const haze = world.fogColor();
    const night = world.night;
    const h = this.h;
    let bx = -PAR_M;
    let i = 0;
    while (bx < this.w + PAR_M) {
      const bw = 30 + 24 * hash(i * 3 + 1);
      const center = 1 - clamp(Math.abs(bx - this.w * 0.5) / (this.w * 0.55), 0, 1);
      const bh = (22 + 40 * hash(i * 5 + 2)) * (0.8 + 0.7 * center);
      const x = this.wrapX(bx, PAR_M);
      const col = mix(PAL[i % PAL.length], haze, 0.42);
      const top = h + 4 - bh;
      g.rect(x, top, bw - 3, bh).fill({ color: col, alpha: a });
      if (i % 4 === 1) g.moveTo(x + bw * 0.5, top).lineTo(x + bw * 0.5, top - 10).stroke({ width: 2, color: col, alpha: a });
      if (night > 0.05) {
        const rows = Math.floor((bh - 10) / 11);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < 2; c++) {
            if (hash(i * 31 + r * 7 + c) > 0.4) {
              g.rect(x + 5 + c * (bw - 16) * 0.6, top + 6 + r * 11, 4, 5).fill({ color: 0xffdb73, alpha: a * night * 0.9 });
            }
          }
        }
      }
      bx += bw;
      i++;
    }
  }

  // --- mid -----------------------------------------------------------------------

  /** Things standing behind the mid hills' crest (drawn before the hill fill). */
  private midDecor(g: ShapeBatch, bi: number, a: number, hill: number): void {
    const wd = this.f.world;
    const fog = wd.fogColor();
    const leaf = mix(mix(wd.leaf(1), hill, 0.35), fog, 0.2);
    const kind = this.treeKind(bi);
    if (!kind || bi === Biome.Town) return;
    const n = bi === Biome.Forest ? 26 : bi === Biome.Canyon ? 9 : 15;
    this.slots(n, 40 + bi, 60, (x, i) => {
      if (hash(i * 13 + bi) < 0.3) return;
      const al = a * this.dry(x);
      if (al < 0.02) return;
      const s = 0.9 + 0.5 * hash(i * 17 + 5);
      const col = kind === 'lolly' ? mix(CANDY[i % CANDY.length], fog, 0.3) : leaf;
      this.tree(g, kind, x, this.hmid(x) + 6, s, col, al);
    });
  }

  /** Landmarks on the mid hills (drawn after the hill fill). */
  private midFront(g: ShapeBatch, bi: number, a: number): void {
    const wd = this.f.world;
    const fog = wd.fogColor();
    if (bi === Biome.Kingdom) {
      for (const sx of [0.62, 0.9]) {
        const x = this.wrapX(this.w * sx, 40);
        const by = this.hmid(x) + 4;
        const wall = mix(0xf2e8ff, fog, 0.25);
        g.rect(x - 7, by - 40, 14, 40).fill({ color: wall, alpha: a });
        g.poly([x - 10, by - 40, x + 10, by - 40, x, by - 60]).fill({ color: mix(0x7a6bd8, fog, 0.25), alpha: a });
        const wave = Math.sin(wd.clock * 3 + sx * 10) * 2;
        g.poly([x, by - 60, x + 12, by - 57 + wave, x, by - 53]).fill({ color: mix(0xffd23f, fog, 0.2), alpha: a });
      }
    } else if (bi === Biome.Sea) {
      // A white lighthouse on the far cape.
      const x = this.wrapX(this.w * 0.12, 40);
      const by = this.hmid(x) + 4;
      g.poly([x - 6, by, x + 6, by, x + 4, by - 34, x - 4, by - 34]).fill({ color: mix(0xffffff, fog, 0.2), alpha: a });
      g.rect(x - 5, by - 22, 10, 5).fill({ color: mix(0xff5d5d, fog, 0.2), alpha: a });
      g.poly([x - 5, by - 34, x + 5, by - 34, x, by - 41]).fill({ color: mix(0xff5d5d, fog, 0.2), alpha: a });
      if (wd.night > 0.1) g.circle(x, by - 31, 6).fill({ color: 0xfff2a0, alpha: a * wd.night });
    }
  }

  private treeKind(bi: number): TreeKind | null {
    switch (bi) {
      case Biome.Forest:
      case Biome.Mount:
        return 'pine';
      case Biome.Canyon:
        return 'cactus';
      case Biome.Candy:
        return 'lolly';
      case Biome.Sea:
        return 'palm';
      case Biome.Town:
        return null;
      default:
        return 'round';
    }
  }

  // --- near ------------------------------------------------------------------------

  private nearTrees(g: ShapeBatch, bi: number, a: number, hill: number): void {
    const wd = this.f.world;
    const kind = this.treeKind(bi);
    if (!kind || bi === Biome.Forest) return;
    const tip = this.f.view.tipX - this.sh;
    this.slots(16, 90 + bi, 80, (x, i) => {
      if (hash(i * 29 + bi * 3) < 0.25) return;
      let al = a * this.dry(x);
      al *= smoothstep(95, 140, Math.abs(x - tip));
      if (al < 0.02) return;
      const s = 1.25 + 0.6 * hash(i * 23 + 7);
      const col = kind === 'lolly' ? CANDY[(i + 2) % CANDY.length] : mix(wd.leaf(i % 3), hill, 0.3);
      this.tree(g, kind, x, this.hnear(x) + 6, s, col, al);
      // Small companions make loose clumps.
      if (kind !== 'cactus' && hash(i * 31 + 1) > 0.55) this.tree(g, kind, x + 14 * s, this.hnear(x + 14 * s) + 7, s * 0.75, col, al);
    });
  }

  private peaks(g: ShapeBatch, a: number): void {
    const { world } = this.f;
    const h = this.h;
    const hf = world.tc('hill_far');
    const rock = mix(hf, 0x7b88b6, 0.62);
    const lit = mix(hf, 0xa6b1d8, 0.55);
    const x0 = this.lx0(12);
    const x1 = this.lx1();
    const top: number[] = [];
    for (let x = x0; x <= x1 + 12; x += 12) top.push(x, h - this.peakH(x));
    this.fillUnder(g, top, h + 6, rock, a);
    const w = this.w;
    const c0 = world.winter ? 0.45 : 0.28;
    const j0 = Math.floor(x0 / w) - 1;
    const j1 = Math.ceil(x1 / w);
    for (const [pxr, ph] of PEAKS) {
      for (let j = j0; j <= j1; j++) {
        const px = (pxr + j) * w;
        if (!(px > x0 - ph && px < x1 + ph)) continue;
        if (this.peakH(px) > ph + 0.5) continue;
        const ty = h - ph;
        g.poly([px, ty, px - ph * 0.8, h, px - ph * 0.12, h]).fill({ color: lit, alpha: a });
        const c = ph * c0;
        g.poly([
          px, ty, px + c * 0.8, ty + c, px + c * 0.38, ty + c * 0.78, px, ty + c * 1.02,
          px - c * 0.4, ty + c * 0.76, px - c * 0.8, ty + c,
        ]).fill({ color: 0xf6f9ff, alpha: a });
      }
    }
  }

  private farWindmill(g: ShapeBatch, a: number): void {
    const { world, clock } = this.f;
    const x = this.wrapX(this.w * 0.86, 40);
    const by = this.hnear(x) + 3;
    const col = mix(0xfff1d6, world.tc('hill_near'), 0.2);
    g.poly([x - 8, by, x + 8, by, x + 5, by - 34, x - 5, by - 34]).fill({ color: col, alpha: a });
    g.poly([x - 7, by - 33, x + 7, by - 33, x, by - 42]).fill({ color: 0xd9543f, alpha: a });
    const cy = by - 34;
    for (let i = 0; i < 4; i++) {
      const ang = clock * 1.1 + i * Math.PI * 0.5;
      g.moveTo(x, cy).lineTo(x + Math.cos(ang) * 22, cy + Math.sin(ang) * 22).stroke({ width: 3, color: col, alpha: a });
    }
  }

  private farFarm(g: ShapeBatch, a: number): void {
    const { world } = this.f;
    const red = mix(0xd9443a, world.tc('hill_near'), 0.2);
    for (const [sx, k] of [[0.18, 1], [0.8, 0.8]]) {
      const x = this.wrapX(sx * this.w, 50);
      const by = this.hnear(x) + 4;
      g.poly([x - 16 * k, by, x + 16 * k, by, x + 16 * k, by - 16 * k, x, by - 26 * k, x - 16 * k, by - 16 * k]).fill({ color: red, alpha: a });
      g.rect(x + 18 * k, by - 30 * k, 9 * k, 30 * k).fill({ color: 0xd3d9e2, alpha: a });
      g.circle(x + 22.5 * k, by - 30 * k, 4.5 * k).fill({ color: 0xd3d9e2, alpha: a });
      if (world.night > 0.1) g.rect(x - 3 * k, by - 14 * k, 6 * k, 5 * k).fill({ color: 0xffd966, alpha: a * world.night });
    }
  }
}
