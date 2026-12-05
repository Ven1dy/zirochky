/**
 * Distant backdrop: mountain peaks, far hills, treeline, village, town skyline, little round trees,
 * far farm + furrows, windmill, near hills and the lake strip. Ported from Godot's _draw_hills.
 * Three Graphics (peaks / far / near), each shifted sideways by view.cam * its parallax factor and
 * redrawn every frame. Colours are ungraded; the renderer grades the whole container.
 */

import { Container, Graphics } from 'pixi.js';
import { Biome, PEAKS } from '../../config/biomes';
import { PAR_FAR, PAR_NEAR, PAR_PEAKS } from '../../config/constants';
import { darken, lighten, mix } from '../../core/color';
import { clamp, fposmod, hash, smoothstep } from '../../core/math';
import type { FrameCtx } from '../FrameCtx';

const PAR_M = 220;
const ROOFS = [0xff5d5d, 0x4a90e2, 0xff8a3d, 0x8e6bd8];
const PAL = [0xff9aa2, 0xffd166, 0x8fd3ff, 0xb5e48c, 0xc9a7ff, 0xffb47a];

export class BackdropLayer {
  readonly container = new Container();
  private readonly gPeaks = new Graphics();
  private readonly gFar = new Graphics();
  private readonly gNear = new Graphics();

  // Per-frame state.
  private w = 1280;
  private h = 200;
  private lakeW = 0;
  private hp: number[] = [];
  private sh = 0;
  private f!: FrameCtx;

  constructor() {
    this.container.addChild(this.gPeaks, this.gFar, this.gNear);
  }

  update(f: FrameCtx): void {
    this.f = f;
    const { view, world } = f;
    this.w = view.w;
    this.h = view.horizon;
    this.lakeW = world.lakeW;
    this.hp = world.hillP;
    const h = this.h;

    // --- peaks ---
    const gp = this.gPeaks;
    gp.clear();
    const wm = world.bw(Biome.Mount);
    this.sh = view.cam * PAR_PEAKS;
    gp.x = this.sh;
    if (wm > 0.01) this.peaks(gp, wm);

    // --- far layer ---
    const gf = this.gFar;
    gf.clear();
    this.sh = view.cam * PAR_FAR;
    gf.x = this.sh;
    const farTop = this.samples(20, (x) => this.hfar(x));
    const hfarCol = world.tc('hill_far');
    this.fillUnder(gf, farTop, h + 6, hfarCol, 1);
    this.rim(gf, farTop, hfarCol, 0.35);
    const wf = world.bw(Biome.Forest);
    if (wf > 0.01) this.treeline(gf, true, wf);
    const wv = world.bw(Biome.Village);
    if (wv > 0.01) this.farVillage(gf, wv);
    const wt = world.bw(Biome.Town);
    if (wt > 0.01) this.skyline(gf, wt);

    // --- near layer ---
    const gn = this.gNear;
    gn.clear();
    this.sh = view.cam * PAR_NEAR;
    gn.x = this.sh;
    const near = this.samples(20, (x) => this.hnear(x));
    const hnCol = world.tc('hill_near');
    const wr = clamp(
      world.bw(Biome.Meadow) + 0.7 * (world.bw(Biome.Village) + world.bw(Biome.Farm) + world.bw(Biome.Lake)) + 0.4 * wm,
      0,
      1,
    );
    if (wr > 0.01) {
      const tip = view.tipX - this.sh;
      const edge = darken(hnCol, 0.25);
      for (let i = 0; i < 18; i++) {
        const tx = this.wrapX((i - 1.5) / 14 * this.w + Math.sin(i * 7.3) * 30, this.w / 7);
        let ta = wr * (1 - this.lakeW * smoothstep(this.w * 0.5, this.w * 0.62, tx));
        ta *= smoothstep(95, 140, Math.abs(tx - tip));
        if (ta < 0.02) continue;
        const ty = this.hnear(tx) + 4;
        const tr = 9 + (i % 3) * 3;
        gn.circle(tx, ty - tr, tr + 2).fill({ color: edge, alpha: ta });
        gn.circle(tx, ty - tr, tr).fill({ color: mix(world.leaf(i % 3), hnCol, 0.35), alpha: ta });
      }
    }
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

  private lx0(step: number): number {
    return Math.floor((-PAR_M - this.sh) / step) * step;
  }
  private lx1(): number {
    return this.w + PAR_M - this.sh;
  }
  private wrapX(x: number, m: number): number {
    return fposmod(x + this.sh + m, this.w + 2 * m) - m - this.sh;
  }

  private hfar(x: number): number {
    const p = this.hp;
    const flat = 1 - this.lakeW * 0.88 * smoothstep(this.w * 0.5, this.w * 0.68, x);
    return this.h - (p[0] + p[1] * Math.sin(x * 0.0062 + 1.3) + p[2] * Math.sin(x * 0.017 + 0.4)) * flat;
  }
  private hnear(x: number): number {
    const p = this.hp;
    const flat = 1 - this.lakeW * 0.95 * smoothstep(this.w * 0.5, this.w * 0.62, x);
    return this.h - (p[3] + p[4] * Math.sin(x * 0.0105 + 2) + p[5] * Math.sin(x * 0.029 + 1)) * flat;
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

  private fillUnder(g: Graphics, top: number[], bottom: number, color: number, alpha: number): void {
    const n = top.length;
    if (n < 4) return;
    const pts = top.slice();
    pts.push(top[n - 2], bottom, top[0], bottom);
    g.poly(pts).fill({ color, alpha });
  }

  private rim(g: Graphics, top: number[], base: number, alpha: number): void {
    g.poly(top, false).stroke({ width: 2, color: lighten(base, 0.35), alpha, join: 'round' });
  }

  // --- parts -------------------------------------------------------------------

  private peaks(g: Graphics, a: number): void {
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

  private treeline(g: Graphics, far: boolean, a: number): void {
    const { world } = this.f;
    const col = mix(mix(mix(0x2f8f5b, world.leaf(0), 0.4), world.tc(far ? 'hill_far' : 'hill_near'), far ? 0.42 : 0.22), 0x000000, 0);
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

  private farVillage(g: Graphics, a: number): void {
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

  private farWindmill(g: Graphics, a: number): void {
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

  private farFarm(g: Graphics, a: number): void {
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

  private skyline(g: Graphics, a: number): void {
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
}
