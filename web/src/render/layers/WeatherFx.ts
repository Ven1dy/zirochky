/**
 * Screen-space weather drawn over the world: slanted rain streaks, splash rings on the road near
 * the hero and the night fireflies (additive glow sprites). All pools are fixed-size, nothing is
 * allocated per frame.
 */

import { Container, Sprite } from 'pixi.js';
import { ShapeBatch } from '../ShapeBatch';
import { TAU, fposmod, hash, lerp } from '../../core/math';
import type { Game } from '../../core/Game';
import { glowTexture } from '../softTextures';

const N_STREAKS = 70;
const N_RINGS = 16;
const N_FLIES = 26;

export class WeatherFx {
  /** Streaks and rings (normal blending). */
  readonly shapes = new ShapeBatch();
  /** Fireflies (additive). */
  readonly glow = new Container();

  private readonly flies: Sprite[] = [];
  /** Splash rings: x, y, age (-1 = free). */
  private readonly ringX = new Float32Array(N_RINGS);
  private readonly ringY = new Float32Array(N_RINGS);
  private readonly ringT = new Float32Array(N_RINGS).fill(-1);
  private ringCd = 0;
  private lastClock = 0;

  constructor() {
    this.glow.blendMode = 'add';
    const tex = glowTexture();
    for (let i = 0; i < N_FLIES; i++) {
      const s = new Sprite(tex);
      s.anchor.set(0.5);
      s.tint = i % 3 === 0 ? 0xfff2a0 : 0xd6ff72;
      s.visible = false;
      this.flies.push(s);
      this.glow.addChild(s);
    }
  }

  update(game: Game): void {
    const wx = game.world.weather;
    const g = this.shapes;
    g.clear();
    // No rain or fireflies inside a tunnel.
    const open = game.racing ? 1 - game.race.events.dark : 1;
    const rain = wx.rain * open;
    if (rain > 0.01) {
      this.drawRain(game, rain);
      if (game.racing) this.drawRings(game, rain);
    }
    this.drawFlies(game, wx.fireflies * open);
  }

  private drawRain(game: Game, k: number): void {
    const g = this.shapes;
    const v = game.view;
    const sp = game.racing ? game.race.speed01() : 0;
    const n = Math.ceil(N_STREAKS * k);
    // Slant grows with speed (the rain streams back toward the viewer).
    const slant = -0.18 - 0.22 * sp;
    const len = 26 + 34 * sp;
    const fall = 900 + 500 * sp;
    const span = v.h + 120;
    const t = game.clock;
    for (let i = 0; i < n; i++) {
      const sp1 = 0.75 + 0.5 * hash(i + 11);
      const y = ((t * fall * sp1 + hash(i * 3 + 1) * span) % span) - 60;
      const x = fposmod(hash(i * 5 + 2) * (v.w + 240) - y * slant, v.w + 240) - 120;
      const a = 0.22 + 0.2 * hash(i + 77);
      g.moveTo(x, y).lineTo(x + slant * len, y - len * (0.9 + 0.2 * hash(i + 5))).stroke({ width: 2.6, color: 0xd4e6ff, alpha: (a + 0.2) * Math.min(1, k * 1.5), cap: 'round' });
    }
  }

  private drawRings(game: Game, k: number): void {
    const g = this.shapes;
    const dt = Math.min(0.1, Math.max(0, game.clock - this.lastClock));
    this.lastClock = game.clock;
    const v = game.view;
    this.ringCd -= dt;
    if (this.ringCd <= 0) {
      this.ringCd = lerp(0.16, 0.05, k);
      for (let i = 0; i < N_RINGS; i++) {
        if (this.ringT[i]! < 0) {
          this.ringT[i] = 0;
          this.ringX[i] = game.race.heroX + (Math.random() * 2 - 1) * 230;
          this.ringY[i] = lerp(game.race.carY - 130, game.race.carY + 30, Math.random());
          break;
        }
      }
    }
    for (let i = 0; i < N_RINGS; i++) {
      const t = this.ringT[i]!;
      if (t < 0) continue;
      const life = t / 0.55;
      if (life >= 1) {
        this.ringT[i] = -1;
        continue;
      }
      this.ringT[i] = t + dt;
      // Rings further up the road are smaller (perspective).
      const depth = lerp(0.55, 1, (this.ringY[i]! - v.horizon) / Math.max(1, game.race.carY + 30 - v.horizon));
      const r = (4 + 16 * life) * depth;
      g.ellipse(this.ringX[i]!, this.ringY[i]!, r, r * 0.32).stroke({ width: 2, color: 0xffffff, alpha: 0.75 * (1 - life) });
    }
  }

  private drawFlies(game: Game, k: number): void {
    const v = game.view;
    const t = game.clock;
    for (let i = 0; i < N_FLIES; i++) {
      const s = this.flies[i]!;
      if (k < 0.02) {
        s.visible = false;
        continue;
      }
      const ph = hash(i * 7 + 3) * TAU;
      // Blink slowly; each fly has its own rhythm.
      const blink = Math.pow(Math.max(0, Math.sin(t * (0.5 + 0.5 * hash(i + 21)) + ph)), 2);
      const a = k * blink;
      if (a < 0.02) {
        s.visible = false;
        continue;
      }
      // Hug the roadsides: left band 0..28 %, right band 72..100 %; drift in lazy loops.
      const side = i % 2 === 0 ? 0 : 0.72;
      const bx = (side + hash(i * 13 + 5) * 0.28) * v.w;
      const dep = hash(i * 17 + 9);
      const by = v.horizon + 24 + dep * (v.h - v.horizon) * 0.55;
      const x = bx + Math.sin(t * 0.4 + ph) * 38 + Math.sin(t * 0.9 + ph * 2) * 10 - v.cam * 0.4;
      const y = by + Math.cos(t * 0.5 + ph * 1.3) * 22;
      s.visible = true;
      s.position.set(x, y);
      s.scale.set((0.1 + 0.16 * dep) * (0.7 + 0.3 * blink));
      s.alpha = Math.min(1, a * 1.1);
    }
  }
}
