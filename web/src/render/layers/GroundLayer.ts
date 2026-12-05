/**
 * Ground: road, verges, biome floors, rivers with bridges, grass tufts (graded), the haze and
 * ground fog (ungraded) and the night lights (ungraded, additive). Ported from game.gd.
 */

import { Container, Graphics } from 'pixi.js';
import { Biome } from '../../config/biomes';
import {
  BIOME_LEN, FIELD0, FIELD_N, FIELD_W, FLY_T, FOG_FAR, FOG_NEAR, KERB, RIVER_W, SAND, SEG, TUFT_T, VERGE,
  VIEW_DIST, WALK,
} from '../../config/constants';
import { darken, mix } from '../../core/color';
import { TAU, fposmod, smoothstep } from '../../core/math';
import type { FrameCtx } from '../FrameCtx';

const fogAt = (dist: number): number => smoothstep(FOG_NEAR, FOG_FAR, dist);

const TUFT_SHAPE: readonly [number, number][] = [[-7, 0], [-5, -10], [-1.5, -2], [1, -13], [3, -2], [6, -9], [7, 0]];
const TUFT_TRIS: readonly number[] = [0, 1, 2, 2, 3, 4, 4, 5, 6, 0, 2, 4, 0, 4, 6];
const FLOWER_COLS = [0xffffff, 0xffe14a, 0xff8fb8];

interface Tuft { x: number; lat: number; side: number; v: number }
interface Fly { x: number; lat: number; side: number; h: number; ph: number }

export class GroundLayer {
  readonly ground = new Container();
  readonly haze = new Container();
  readonly lights = new Container();

  private readonly gg = new Graphics();
  private readonly hg = new Graphics();
  private readonly lg = new Graphics();
  private readonly tufts: Tuft[] = [];
  private readonly flies: Fly[] = [];

  // per-frame cache
  private f!: FrameCtx;
  private roadCols = [0, 0, 0, 0, 0];

  constructor() {
    this.ground.addChild(this.gg);
    this.haze.addChild(this.hg);
    this.lights.addChild(this.lg);
    this.lights.blendMode = 'add';
    for (let i = 0; i < 130; i++) {
      this.tufts.push({
        x: ((i + Math.random()) / 130) * TUFT_T,
        lat: VERGE + 6 + Math.pow(Math.random(), 1.7) * 1500,
        side: i % 2 === 0 ? -1 : 1,
        v: Math.floor(Math.random() * 8),
      });
    }
    for (let i = 0; i < 30; i++) {
      this.flies.push({
        x: Math.random() * FLY_T,
        lat: 40 + Math.random() * 700,
        side: i % 2 === 0 ? -1 : 1,
        h: 30 + Math.random() * 120,
        ph: Math.random() * TAU,
      });
    }
  }

  update(f: FrameCtx): void {
    this.f = f;
    this.drawGround(f);
    this.drawHaze(f);
    this.drawLights(f);
  }

  // --- helpers -----------------------------------------------------------------

  /** Plain 4-point ground quad between flat x xa..xb and depths d0..d1. */
  private quad(xa: number, xb: number, d0: number, d1: number, col: number, alpha = 1): void {
    const v = this.f.view;
    this.gg
      .poly([v.projX(xa, d0), v.projY(d0), v.projX(xb, d0), v.projY(d0), v.projX(xb, d1), v.projY(d1), v.projX(xa, d1), v.projY(d1)])
      .fill({ color: col, alpha });
  }

  private sideQuad(o0: number, o1: number, d0: number, d1: number, col: number, side: 0 | -1 | 1 = 0, alpha = 1): void {
    const v = this.f.view;
    if (side <= 0) this.quad(v.roadL - o1, v.roadL - o0, d0, d1, col, alpha);
    if (side >= 0) this.quad(v.roadR + o0, v.roadR + o1, d0, d1, col, alpha);
  }

  private oval(x: number, y: number, rx: number, ry: number, col: number, alpha = 1, rot = 0): void {
    if (rot === 0) {
      this.gg.ellipse(x, y, rx, ry).fill({ color: col, alpha });
      return;
    }
    const ax = Math.cos(rot) * rx;
    const ay = Math.sin(rot) * rx;
    const bx = -ay * 0.5;
    const by = ax * 0.5;
    const pts: number[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12;
      const c = Math.cos(a);
      const s = Math.sin(a);
      pts.push(x + ax * c + bx * s, y + ay * c + by * s);
    }
    this.gg.poly(pts).fill({ color: col, alpha });
  }

  // --- ground ------------------------------------------------------------------

  private drawGround(f: FrameCtx): void {
    const g = this.gg;
    g.clear();
    const { view: v, world: wd } = f;
    const h = v.horizon;
    const run = f.run;
    const w = f.w;
    const baseI = Math.floor(w / SEG);
    const phase = w - baseI * SEG;
    const g2 = wd.tc('ground2');
    const verge = wd.tc('verge');
    const roadA = run ? 0xf2dba6 : 0x5f6878;
    const roadB = run ? 0xebd197 : 0x677181;
    const edgeA = run ? 0xd9b36f : 0xff5d6c;
    const edgeB = run ? 0xcfa864 : 0xfff7f0;
    const dash = run ? 0xc99f5d : 0xfff4b8;
    this.roadCols = [roadA, roadB, edgeA, edgeB, dash];
    const bx = v.roadL;
    const by = v.roadR;

    g.rect(-30, h, v.w + 60, v.h - h + 60).fill(wd.tc('ground'));
    let n = -1;
    let d0 = -SEG - phase;
    let last = d0;
    while (n < 300) {
      const d1 = d0 + SEG;
      const y0 = v.projY(d0);
      const y1 = v.projY(d1);
      const even = (((baseI + n) % 2) + 2) % 2 === 0;
      const onScreen = y1 < v.h + 4;
      if (onScreen) {
        if (!even) g.rect(-30, y1, v.w + 60, y0 - y1).fill(g2);
        this.quad(bx - VERGE, bx, d0, d1, verge);
        this.quad(by, by + VERGE, d0, d1, verge);
        this.quad(bx, by, d0, d1, even ? roadA : roadB);
        // soft shadow strip on the road under the kerbs
        this.quad(bx + KERB, bx + KERB + 14, d0, d1, 0x000000, 0.1);
        this.quad(by - KERB - 14, by - KERB, d0, d1, 0x000000, 0.1);
        this.quad(bx, bx + KERB, d0, d1, even ? edgeA : edgeB);
        this.quad(by - KERB, by, d0, d1, even ? edgeA : edgeB);
        for (let i = 1; i < v.lanes; i++) {
          const lx = (v.laneX(i - 1) + v.laneX(i)) * 0.5;
          if (run) {
            for (let j = 0; j < 2; j++) {
              const pd = d0 + SEG * (0.25 + 0.5 * j);
              const s = v.scaleAt(pd);
              const px = v.projX(lx + ((baseI + n + j) % 2 === 0 ? 8 : -8), pd);
              g.ellipse(px, v.projY(pd), 9 * s, 4.5 * s).fill(dash);
            }
          } else if (even) {
            this.quad(lx - 7, lx + 7, d0 + SEG * 0.12, d0 + SEG * 0.78, dash);
          }
        }
      }
      last = d1;
      if (y0 - y1 < 1.2) break;
      d0 = d1;
      n++;
    }
    // far triangle to the horizon
    const tip = v.tipX;
    g.poly([v.projX(bx - VERGE, last), v.projY(last), v.projX(by + VERGE, last), v.projY(last), tip, h]).fill(verge);
    g.poly([v.projX(bx, last), v.projY(last), v.projX(by, last), v.projY(last), tip, h]).fill(roadA);
    // darker road edge lines
    this.quad(bx - 2, bx + 1, -SEG - phase, last, 0x000000, 0.12);
    this.quad(by - 1, by + 2, -SEG - phase, last, 0x000000, 0.12);

    this.drawBiomeGround(f, -SEG - phase);
    this.drawRivers(f, -SEG - phase);
    this.drawTufts(f);
  }

  private drawBiomeGround(f: FrameCtx, dLo: number): void {
    const w = f.w;
    const k0 = Math.floor((w + dLo) / BIOME_LEN);
    const k1 = Math.floor((w + VIEW_DIST * 2.5) / BIOME_LEN);
    for (let k = k0; k <= k1; k++) {
      const a = Math.max(dLo, k * BIOME_LEN - w);
      let z = Math.min((k + 1) * BIOME_LEN - w, 60000);
      if (k === k1) z = 60000;
      if (z > a) this.groundRun(f.world.segBiome(k), k, a, z, f);
    }
  }

  private groundRun(bi: number, k: number, a: number, z: number, f: FrameCtx): void {
    const wd = f.world;
    const w = f.w;
    const far = 14000;
    const snow = wd.winter;
    switch (bi) {
      case Biome.Forest:
        this.sideQuad(VERGE + 60, far, a, z, mix(wd.tc('ground'), wd.tc('verge'), 0.75), 0, 0.55);
        break;
      case Biome.Mount:
        this.sideQuad(VERGE + 40, far, a, z, mix(wd.tc('ground'), 0x9fae9c, snow ? 0.08 : 0.32), 0, 0.6);
        break;
      case Biome.Farm: {
        const ca = wd.tc('field_a');
        const cb = wd.tc('field_b');
        for (let i = 0; i < FIELD_N; i++) {
          const o0 = FIELD0 + i * FIELD_W;
          this.sideQuad(o0, o0 + FIELD_W - 10, a, z, i % 2 === 0 ? ca : cb, 0, 0.92);
        }
        break;
      }
      case Biome.Meadow: {
        const fa = Math.max(a, (k + 0.14) * BIOME_LEN - w);
        const fz = Math.min(z, (k + 0.4) * BIOME_LEN - w);
        if (fz <= fa) return;
        let pal = [0xff5a6e, 0xffd84a, 0xff8fc8, 0xb88cff, 0xff9f45];
        if (wd.fx === 'leaves') pal = [0xf08a3c, 0xe85d3a, 0xf5c04a, 0xc8553d];
        else if (wd.fx === 'snow') pal = [0xffffff, 0xeef5fc];
        for (let i = 0; i < 12; i++) {
          const o0 = 140 + i * 96;
          this.sideQuad(o0, o0 + 74, fa, fz, pal[(((i + k) % pal.length) + pal.length) % pal.length], 0, 0.94);
        }
        break;
      }
      case Biome.Lake: {
        const sand = wd.tc('sand');
        this.sideQuad(VERGE, VERGE + 90, a, z, sand, -1, 0.95);
        this.sideQuad(VERGE, VERGE + SAND, a, z, sand, 1, 0.95);
        const wat = wd.tc('water');
        this.sideQuad(VERGE + SAND, far, a, z, wat, 1);
        this.sideQuad(VERGE + SAND + 300, far, a, z, darken(wat, 0.08), 1);
        this.sideQuad(VERGE + SAND - 3, VERGE + SAND + 7, a, z, 0xffffff, 1, 0.8);
        break;
      }
      case Biome.Village:
        this.sideQuad(VERGE + 150, VERGE + 186, a, z, mix(wd.tc('sand'), 0xd9b27a, snow ? 0.12 : 0.5), -1, 0.9);
        break;
      case Biome.Town: {
        const pav = mix(0xe2d9cf, 0xf4f8fc, snow ? 0.65 : 0);
        const line = 0xbfb3a6;
        this.sideQuad(VERGE, VERGE + WALK, a, z, pav);
        this.sideQuad(VERGE, VERGE + 8, a, z, line);
        this.sideQuad(VERGE + WALK - 6, VERGE + WALK, a, z, line);
        const tz = Math.min(z, 1400);
        let dd = Math.ceil((w + a) / 80) * 80 - w;
        while (dd < tz) {
          this.sideQuad(VERGE, VERGE + WALK, dd, dd + 3, line);
          dd += 80;
        }
        break;
      }
    }
  }

  private drawRivers(f: FrameCtx, dLo: number): void {
    const { view: v, world: wd } = f;
    const w = f.w;
    const g = this.gg;
    const k0 = Math.floor((w + dLo - RIVER_W) / BIOME_LEN);
    const k1 = Math.floor((w + VIEW_DIST * 1.6) / BIOME_LEN);
    const hw = RIVER_W * 0.5;
    const winter = wd.winter;
    const bx = v.roadL;
    const by = v.roadR;
    for (let k = k0; k <= k1; k++) {
      const rc = wd.riverC(k);
      if (rc < -1e8) continue;
      const dc = rc - w;
      if (dc + hw + 50 < dLo || dc - hw > VIEW_DIST * 1.6) continue;
      const big = 16000;
      const bank = mix(wd.tc('sand'), wd.tc('verge'), 0.35);
      const wat = wd.tc('water');
      this.quad(-big, big, Math.max(dLo, dc - hw - 22), dc + hw + 22, bank);
      const w0 = Math.max(dLo, dc - hw);
      if (dc + hw > w0) {
        this.quad(-big, big, w0, dc + hw, wat);
        this.quad(-big, big, Math.max(dLo, dc - hw * 0.4), Math.max(dLo, dc + hw * 0.4), darken(wat, 0.06));
      }
      for (let i = 0; i < 12; i++) {
        const dd = dc + ((i % 3) - 1) * hw * 0.55;
        if (dd < dLo + 4) continue;
        const flow = winter ? 0 : f.clock * 50;
        const xf = fposmod(i * 263 + flow, 2400) - 1200 + v.w * 0.5;
        if (xf > bx - 80 && xf < by + 40) continue;
        const s = v.scaleAt(dd);
        g.moveTo(v.projX(xf, dd), v.projY(dd))
          .lineTo(v.projX(xf + (winter ? 60 : 46), dd + (winter ? 20 : 0)), v.projY(dd + (winter ? 20 : 0)))
          .stroke({ width: Math.max(1, 3 * s), color: 0xffffff, alpha: 0.6 });
      }
      // the bridge: wooden deck, then the road again with its kerbs and dashes
      const dk0 = Math.max(dLo, dc - hw - 40);
      const dk1 = dc + hw + 40;
      this.quad(bx - 28, by + 28, dk0, dk1, 0xb98a5a);
      this.quad(bx - 28, by + 28, Math.max(dLo, dk1 - 8), dk1, 0x8f6440);
      this.quad(bx, by, dk0, dk1, this.roadCols[0]);
      this.quad(bx, bx + KERB, dk0, dk1, this.roadCols[2]);
      this.quad(by - KERB, by, dk0, dk1, this.roadCols[2]);
      if (!f.run) {
        for (let i = 1; i < v.lanes; i++) {
          const lx = (v.laneX(i - 1) + v.laneX(i)) * 0.5;
          const q0 = Math.max(dk0, dc - 70);
          if (dc + 10 > q0) this.quad(lx - 7, lx + 7, q0, dc + 10, this.roadCols[4]);
        }
      }
    }
  }

  private drawTufts(f: FrameCtx): void {
    const { view: v, world: wd } = f;
    const g = this.gg;
    const w = f.w;
    const se = wd.season;
    const snowFx = wd.winter;
    const grass = darken(wd.tc('verge'), 0.15);
    const bx = v.roadL;
    const by = v.roadR;
    const flowers: number[] = [];
    const flowerCol: number[] = [];
    const flowerR: number[] = [];
    for (const t of this.tufts) {
      const wp = t.x + TUFT_T * Math.ceil((w - 200 - t.x) / TUFT_T);
      const dist = wp - w;
      if (dist > 2600) continue;
      const s = v.scaleAt(dist);
      const lat = t.lat;
      const x = t.side < 0 ? bx - lat : by + lat;
      const px = v.projX(x, dist);
      const py = v.projY(dist);
      if (px < -30 || px > v.w + 30 || py > v.h + 30) continue;
      if (wd.riverGap(wp) < RIVER_W * 0.5 + 30) continue;
      const bi = wd.biomeAt(wp);
      const tv = t.v;
      const sz = s * (1.2 + 0.15 * (tv % 3));
      if (bi === Biome.Lake && t.side > 0 && lat > VERGE + SAND + 10) {
        if (snowFx) {
          g.moveTo(px - 14 * sz, py).lineTo(px + 10 * sz, py + 3 * sz).stroke({ width: Math.max(1, 2 * s), color: 0xffffff, alpha: 0.7 });
        } else {
          const bob = Math.sin(f.clock * 2 + tv) * 3 * s;
          g.moveTo(px + Math.cos(Math.PI + 0.5) * 12 * sz, py + bob + Math.sin(Math.PI + 0.5) * 12 * sz).arc(px, py + bob, 12 * sz, Math.PI + 0.5, TAU - 0.5).stroke({ width: Math.max(1, 3 * s), color: 0xffffff, alpha: 0.7 });
        }
        continue;
      }
      if (bi === Biome.Lake && lat < VERGE + (t.side > 0 ? SAND : 90)) continue;
      if (bi === Biome.Town && lat < VERGE + WALK + 10) continue;
      if (bi === Biome.Farm && lat > FIELD0 - 10 && lat < FIELD0 + FIELD_W * FIELD_N) continue;
      if (wd.inField(wp) && lat > 130 && lat < 1300) continue;
      if (snowFx) {
        g.ellipse(px, py, 10 * sz, 3.6 * sz).fill(0xffffff);
        if (tv % 3 === 0) {
          const r = 4 * sz * (0.6 + 0.4 * Math.sin(f.clock * 3 + tv));
          const cy = py - 6 * sz;
          g.poly([px, cy - r, px + r * 0.25, cy - r * 0.25, px + r, cy, px + r * 0.25, cy + r * 0.25, px, cy + r, px - r * 0.25, cy + r * 0.25, px - r, cy, px - r * 0.25, cy - r * 0.25])
            .fill({ color: 0xffffff, alpha: 0.9 });
        }
        continue;
      }
      if (bi === Biome.Mount && tv % 2 === 0) {
        g.ellipse(px, py - 2 * sz, 7 * sz, 4 * sz).fill(0xa9b3c2);
        continue;
      }
      // tuft: three blades on a low base
      for (let q = 0; q < TUFT_TRIS.length; q += 3) {
        const a = TUFT_SHAPE[TUFT_TRIS[q]];
        const b = TUFT_SHAPE[TUFT_TRIS[q + 1]];
        const c = TUFT_SHAPE[TUFT_TRIS[q + 2]];
        g.poly([px + a[0] * sz, py + a[1] * sz, px + b[0] * sz, py + b[1] * sz, px + c[0] * sz, py + c[1] * sz]);
      }
      g.fill(grass);
      if (se === 'autumn' && tv % 2 === 0) {
        const lc = tv % 4 === 0 ? 0xe8822a : 0xf2a93b;
        this.oval(px + 8 * sz, py - 2 * sz, 5 * sz, 0, darken(lc, 0.25), 1, tv + 0.01);
        this.oval(px + 8 * sz, py - 2 * sz, 5 * sz * 0.72, 0, lc, 1, tv + 0.01);
      } else if ((bi === Biome.Meadow || bi === Biome.Village) && tv % 3 === 0) {
        flowers.push(px + 1 * sz, py - 14 * sz);
        flowerCol.push(FLOWER_COLS[tv % FLOWER_COLS.length]);
        flowerR.push(2.6 * sz);
      }
    }
    for (let i = 0; i < flowerCol.length; i++) {
      g.circle(flowers[i * 2], flowers[i * 2 + 1], flowerR[i]).fill(flowerCol[i]);
    }
  }

  // --- haze --------------------------------------------------------------------

  private drawHaze(f: FrameCtx): void {
    const g = this.hg;
    g.clear();
    const { view: v, world: wd } = f;
    const h = v.horizon;
    const c = wd.skyBot;
    const aMax = 0.86 - 0.16 * wd.night;
    const x0 = -30;
    const wid = v.w + 60;
    // horizon band: transparent at the top, aMax at the horizon
    const N = 12;
    for (let i = 0; i < N; i++) {
      const ya = h - 46 + (46 * i) / N;
      const yb = h - 46 + (46 * (i + 1)) / N;
      g.rect(x0, ya, wid, yb - ya + 0.5).fill({ color: c, alpha: aMax * ((i + 0.5) / N) });
    }
    // ground fog bands
    const dists = [FOG_FAR + 2000, FOG_FAR, 5200, 4400, 3700, 3100, 2700, FOG_NEAR];
    for (let i = 0; i < dists.length - 1; i++) {
      const da = dists[i];
      const db = dists[i + 1];
      const ya = i === 0 ? h : v.projY(da);
      const yb = v.projY(db);
      if (yb < 0 || ya > v.h) continue;
      const aa = fogAt(da) * aMax;
      const ab = fogAt(db) * aMax;
      const sub = 4;
      for (let j = 0; j < sub; j++) {
        const t0 = j / sub;
        const t1 = (j + 1) / sub;
        const y0 = ya + (yb - ya) * t0;
        const y1 = ya + (yb - ya) * t1;
        g.rect(x0, y0, wid, y1 - y0 + 0.5).fill({ color: c, alpha: aa + (ab - aa) * ((t0 + t1) / 2) });
      }
    }
  }

  // --- night lights ------------------------------------------------------------

  private drawLights(f: FrameCtx): void {
    const g = this.lg;
    g.clear();
    const { view: v, world: wd } = f;
    const night = wd.night;
    if (night < 0.03) return;
    const cx = f.heroX;
    const cy = f.heroY;
    g.ellipse(cx, cy + 30, 120, 40).fill({ color: 0xffe699, alpha: 0.14 * night });
    if (!f.run) {
      const a = night * 0.42;
      const N = 8;
      for (const sx of [-1, 1]) {
        const ox = cx + 22 * sx;
        const oy = cy - 60;
        const fx = cx + 40 * sx;
        const fy = v.projY(1000);
        const lx1 = ox - 11, rx1 = ox + 11;
        const lx2 = v.projX(fx - 150, 1000), rx2 = v.projX(fx + 150, 1000);
        for (let i = 0; i < N; i++) {
          const t0 = i / N;
          const t1 = (i + 1) / N;
          const L = (t: number) => [lx1 + (lx2 - lx1) * t, oy + (fy - oy) * t];
          const R = (t: number) => [rx1 + (rx2 - rx1) * t, oy + (fy - oy) * t];
          const [ax, ay] = L(t0), [bx, by] = R(t0), [cx2, cy2] = R(t1), [dx, dy] = L(t1);
          g.poly([ax, ay, bx, by, cx2, cy2, dx, dy]).fill({ color: 0xffed9e, alpha: a * (1 - (t0 + t1) / 2) });
        }
      }
    }
    if (night >= 0.05 && !wd.winter) {
      const bx = v.roadL;
      const by = v.roadR;
      for (const fl of this.flies) {
        const wp = fl.x + FLY_T * Math.ceil((f.w - 150 - fl.x) / FLY_T);
        const dist = wp - f.w;
        const s = v.scaleAt(dist);
        let x = fl.side < 0 ? bx - fl.lat : by + fl.lat;
        x += Math.sin(f.clock * 0.7 + fl.ph) * 30;
        const px = v.projX(x, dist);
        const py = v.projY(dist) - (fl.h + Math.sin(f.clock * 1.3 + fl.ph) * 14) * s;
        if (px < -20 || px > v.w + 20) continue;
        const pulse = 0.5 + 0.5 * Math.sin(f.clock * 3 + fl.ph * 3);
        const al = night * pulse;
        g.circle(px, py, 12 * s + 3).fill({ color: 0xfff266, alpha: 0.22 * al });
        g.circle(px, py, 3 * s + 1.2).fill({ color: 0xffffb3, alpha: al });
      }
    }
  }
}

