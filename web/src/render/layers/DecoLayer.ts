/**
 * Wearable decorations on the racing hero (back view): hat on the head, a back item tied to the
 * hero's side that sways, and a trail (particles or a rainbow ribbon) left behind on the road.
 * HeroLayer owns one and calls update() each frame with the sprite's placement. Two containers:
 * `back` (trail, back item: under the sprite) and `front` (hat: over it).
 */

import { Container, Sprite, Texture } from 'pixi.js';
import { ShapeBatch } from '../ShapeBatch';
import { spriteBounds, type SpriteBounds } from '../../core/spriteTop';
import { clamp } from '../../core/math';
import type { Game } from '../../core/Game';
import { DECO_SVG, TRAIL_PARTICLE } from '../../ui/decoArt';

const base = import.meta.env.BASE_URL;
const MAX_P = 36;
const HIST = 16;
const HIST_DT = 0.035;
const BANDS = [0xff5a5a, 0xff9d3c, 0xffe24a, 0x5bd66a, 0x4aa8ff, 0x9a6bff];

const HAT_K: Record<string, number> = { flower: 0.3, bow: 0.36, party: 0.34, cap: 0.44, crown: 0.4 };
const BACK_K: Record<string, number> = { balloon: 0.62, flag: 0.7, kite: 0.7 };

const texCache = new Map<string, Texture | null>();
/** Rasterises a deco SVG once (async); null until ready. */
function svgTexture(key: string, svg: string | undefined, px: number): Texture | null {
  if (!svg) return null;
  const have = texCache.get(key);
  if (have !== undefined) return have;
  texCache.set(key, null);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    c.getContext('2d')!.drawImage(img, 0, 0, px, px);
    texCache.set(key, Texture.from(c));
  };
  img.onerror = () => texCache.delete(key);
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return null;
}

export class DecoLayer {
  readonly back = new Container();
  readonly front = new Container();
  private readonly ribbon = new ShapeBatch();
  private readonly hat = new Sprite();
  private readonly item = new Sprite();
  private readonly puffs: Sprite[] = [];
  // particle state (reused)
  private readonly pX = new Float32Array(MAX_P);
  private readonly pY = new Float32Array(MAX_P);
  private readonly pVX = new Float32Array(MAX_P);
  private readonly pAge = new Float32Array(MAX_P);
  private readonly pLife = new Float32Array(MAX_P);
  private readonly pSize = new Float32Array(MAX_P);
  private readonly pSpin = new Float32Array(MAX_P);
  private readonly hist = new Float32Array(HIST);
  private histT = 0;
  private spawnT = 0;
  private lastClock = -1;
  private lastX = 0;
  private lastTrail = '';
  // back item spring
  private ang = 0;
  private angV = 0;
  private readonly bounds = new Map<string, SpriteBounds>();
  private readonly asked = new Set<string>();
  private readonly quad = new Float64Array(8);

  constructor() {
    this.hat.anchor.set(0.5, 1);
    this.item.anchor.set(0.5, 1);
    this.back.addChild(this.ribbon);
    for (let i = 0; i < MAX_P; i++) {
      const s = new Sprite();
      s.anchor.set(0.5);
      s.visible = false;
      this.puffs.push(s);
      this.back.addChild(s);
    }
    this.back.addChild(this.item);
    this.front.addChild(this.hat);
  }

  /**
   * Places everything for this frame. (px,py) is the sprite's anchor point on screen, `size` its
   * scale, `rot` its rotation, (ax,ay) its normalised anchor, `tint`/`alpha` the sprite's.
   */
  update(g: Game, heroId: string, tex: Texture, px: number, py: number, size: number, rot: number, ax: number, ay: number, tint: number, alpha: number): void {
    const worn = g.save.deco;
    const hatId = worn.hat;
    const backId = worn.back;
    const trailId = worn.trail;
    const dt = this.lastClock < 0 ? 0 : clamp(g.clock - this.lastClock, 0, 0.1);
    this.lastClock = g.clock;

    let b = this.bounds.get(heroId);
    if (!b && !this.asked.has(heroId)) {
      this.asked.add(heroId);
      void spriteBounds(`${base}heroes/${heroId}/back_0.webp`).then((v) => this.bounds.set(heroId, v));
    }

    const tw = tex.width * size;
    const th = tex.height * size;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    // Screen position of a point given in normalised sprite coordinates.
    const sx = (u: number, v: number): number => px + ((u - ax) * tw) * cos - ((v - ay) * th) * sin;
    const sy = (u: number, v: number): number => py + ((u - ax) * tw) * sin + ((v - ay) * th) * cos;

    // --- hat
    const hatTex = hatId ? svgTexture('hat:' + hatId, DECO_SVG[hatId], 192) : null;
    this.hat.visible = !!(hatTex && b);
    if (hatTex && b && hatId) {
      const bodyW = (b.right - b.left) * tw;
      const w = bodyW * (HAT_K[hatId] ?? 0.36);
      this.hat.texture = hatTex;
      this.hat.scale.set(w / hatTex.width);
      this.hat.position.set(sx(b.cx, b.top) - Math.sin(rot) * w * 0.16, sy(b.cx, b.top) + Math.cos(rot) * w * 0.16);
      this.hat.rotation = rot;
      this.hat.tint = tint;
      this.hat.alpha = alpha;
    }

    // --- back item
    const itemTex = backId ? svgTexture('back:' + backId, DECO_SVG[backId], 192) : null;
    this.item.visible = !!(itemTex && b);
    // Lateral speed leans the item away from the turn; a spring keeps it lively.
    const vx = dt > 0 ? (px - this.lastX) / dt : 0;
    this.lastX = px;
    if (dt > 0) {
      const target = clamp(-vx * 0.0016, -0.6, 0.6) + Math.sin(g.clock * 3.1) * 0.05 * (0.4 + g.race.speed01());
      const k = 90;
      const c = 7;
      this.angV += (k * (target - this.ang) - c * this.angV) * dt;
      this.ang += this.angV * dt;
    }
    if (itemTex && b && backId) {
      const bodyW = (b.right - b.left) * tw;
      const w = bodyW * (BACK_K[backId] ?? 0.6);
      const tu = b.right - 0.14 * (b.right - b.left);
      const tv = b.top + 0.5 * (b.bottom - b.top);
      this.item.texture = itemTex;
      this.item.scale.set(w / itemTex.width);
      this.item.position.set(sx(tu, tv), sy(tu, tv));
      let flutter = 0;
      let sxk = 1;
      if (backId === 'flag') {
        flutter = Math.sin(g.clock * 14) * 0.03;
        sxk = 1 + Math.sin(g.clock * 17) * 0.05;
      }
      this.item.rotation = rot * 0.5 + this.ang * (backId === 'kite' ? 1.4 : 1) + flutter;
      this.item.scale.x *= sxk;
      this.item.tint = tint;
      this.item.alpha = alpha;
    }

    // --- trail
    this.updateTrail(g, trailId, dt, sx(0.5, b ? b.bottom : 0.9), sy(0.5, b ? b.bottom : 0.9), b ? (b.right - b.left) * tw : 120);
  }

  private updateTrail(g: Game, trailId: string | undefined, dt: number, gx: number, gy: number, bodyW: number): void {
    const rb = this.ribbon;
    rb.clear();
    if (trailId !== this.lastTrail) {
      this.lastTrail = trailId ?? '';
      for (let i = 0; i < MAX_P; i++) this.pAge[i] = this.pLife[i] = 0;
    }
    const sp01 = g.race.speed01();
    const road = 150 + g.race.speed * 0.55;

    if (trailId === 'rainbow') {
      for (const s of this.puffs) s.visible = false;
      // History of the hero's x, sampled at a fixed rate; ribbon point i trails i samples behind.
      this.histT += dt;
      while (this.histT >= HIST_DT) {
        this.histT -= HIST_DT;
        this.hist.copyWithin(1, 0, HIST - 1);
        this.hist[0] = gx;
      }
      if (this.hist[HIST - 1] === 0) this.hist.fill(gx);
      this.hist[0] = gx;
      const bw = Math.max(4, bodyW * 0.07);
      const len = 150 + 150 * sp01;
      const q = this.quad;
      const n = HIST - 1;
      for (let bI = 0; bI < BANDS.length; bI++) {
        const off = (bI - (BANDS.length - 1) / 2) * bw;
        for (let i = 0; i < n; i++) {
          const k0 = i / n;
          const k1 = (i + 1) / n;
          const y0 = gy + k0 * len;
          const y1 = gy + k1 * len;
          const x0 = this.hist[i] + off * (1 + k0 * 0.9);
          const x1 = this.hist[i + 1] + off * (1 + k1 * 0.9);
          const w0 = bw * (1 + k0 * 0.9) * 0.5;
          const w1 = bw * (1 + k1 * 0.9) * 0.5;
          q[0] = x0 - w0; q[1] = y0 - 0.5; q[2] = x0 + w0; q[3] = y0 - 0.5;
          q[4] = x1 + w1; q[5] = y1 + 0.5; q[6] = x1 - w1; q[7] = y1 + 0.5;
          rb.poly(q).fill({ color: BANDS[bI], alpha: 0.95 * (1 - k0 * k0) * (1 - k0) });
        }
      }
      return;
    }
    this.hist.fill(0);

    const tex = trailId ? svgTexture('trail:' + trailId, TRAIL_PARTICLE[trailId], 96) : null;
    if (tex && dt > 0 && g.race.speed > 20) {
      // up to ~22 puffs per second at full speed
      this.spawnT += dt * (7 + 15 * sp01);
      while (this.spawnT >= 1) {
        this.spawnT -= 1;
        for (let i = 0; i < MAX_P; i++) {
          if (this.pAge[i] < this.pLife[i]) continue;
          this.pX[i] = gx + (Math.random() - 0.5) * bodyW * 0.6;
          this.pY[i] = gy + 4;
          this.pVX[i] = (Math.random() - 0.5) * 36;
          this.pAge[i] = 0;
          this.pLife[i] = 0.7 + Math.random() * 0.5;
          this.pSize[i] = bodyW * (0.12 + Math.random() * 0.08);
          this.pSpin[i] = (Math.random() - 0.5) * 3;
          break;
        }
      }
    }
    for (let i = 0; i < MAX_P; i++) {
      const s = this.puffs[i];
      if (!tex || this.pAge[i] >= this.pLife[i]) {
        s.visible = false;
        continue;
      }
      this.pAge[i] += dt;
      const t = this.pAge[i] / this.pLife[i];
      if (t >= 1) {
        s.visible = false;
        continue;
      }
      this.pX[i] += this.pVX[i] * dt;
      this.pY[i] += road * dt;
      s.visible = true;
      s.texture = tex;
      s.position.set(this.pX[i], this.pY[i]);
      s.scale.set((this.pSize[i] * (0.5 + 0.9 * t)) / tex.width);
      s.rotation = this.pSpin[i] * this.pAge[i];
      s.alpha = t < 0.15 ? t / 0.15 : (1 - t) * 1.0;
    }
  }

  /** True when something is worn (HeroLayer can skip nothing; invisible parts cost nothing). */
  setVisible(on: boolean): void {
    this.back.visible = this.front.visible = on;
  }
}
