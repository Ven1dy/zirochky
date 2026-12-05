/**
 * The hero in the race: Blender-rendered sprite frames (back view), ground shadow, hop when it
 * speaks, lean when changing lanes, wobble + white flash when bumped, rainbow magnet aura.
 */

import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { HERO_SC, INK, RUNNER_BOOST, SPRITE_GROUND, SPRITE_PX } from '../../config/constants';
import { HEROES, type HeroDef } from '../../config/heroes';
import { hsv } from '../../core/color';
import { clamp, TAU } from '../../core/math';
import type { Game } from '../../core/Game';
import { discTexture, sparkleTexture } from '../softTextures';

interface HeroMeta {
  res: number;
  views: Record<string, { frames: number; anchor: [number, number] }>;
}

interface HeroFrames {
  frames: Texture[];
  ax: number;
  ay: number;
}

const base = import.meta.env.BASE_URL;

export class HeroLayer {
  readonly container = new Container();
  private readonly shadow = new Sprite(discTexture());
  private readonly sprite = new Sprite();
  /** Additive copy of the sprite: the white flash when bumped. */
  private readonly flash = new Sprite();
  private readonly aura = new Graphics();
  private readonly sparks: Sprite[] = [];
  private readonly loaded = new Map<string, HeroFrames>();
  private readonly pending = new Map<string, Promise<HeroFrames | null>>();
  private readonly retryAt = new Map<string, number>();

  constructor() {
    this.shadow.anchor.set(0.5);
    this.shadow.tint = 0x211a38;
    this.flash.blendMode = 'add';
    this.container.addChild(this.shadow, this.aura, this.sprite, this.flash);
    for (let i = 0; i < 4; i++) {
      const s = new Sprite(sparkleTexture());
      s.anchor.set(0.5);
      this.sparks.push(s);
      this.container.addChild(s);
    }
  }

  /** Loads one hero's race frames (cached; concurrent calls share one request). */
  load(h: HeroDef): Promise<HeroFrames | null> {
    const have = this.loaded.get(h.id);
    if (have) return Promise.resolve(have);
    let p = this.pending.get(h.id);
    if (!p) {
      // After a failure wait a few seconds before asking the network again (no request storm offline).
      if (performance.now() < (this.retryAt.get(h.id) ?? 0)) return Promise.resolve(null);
      p = this.fetchFrames(h).finally(() => this.pending.delete(h.id));
      this.pending.set(h.id, p);
    }
    return p;
  }

  private async fetchFrames(h: HeroDef): Promise<HeroFrames | null> {
    try {
      const meta = (await (await fetch(`${base}heroes/${h.id}/meta.json`)).json()) as HeroMeta;
      const view = meta.views.back;
      const urls = Array.from({ length: view.frames }, (_, i) => `${base}heroes/${h.id}/back_${i}.webp`);
      const tex = await Assets.load<Texture>(urls);
      const hf: HeroFrames = { frames: urls.map((u) => tex[u as keyof typeof tex] as unknown as Texture), ax: view.anchor[0] / meta.res, ay: view.anchor[1] / meta.res };
      this.loaded.set(h.id, hf);
      return hf;
    } catch (err) {
      console.warn('hero sprites failed to load', h.id, err);
      this.retryAt.set(h.id, performance.now() + 4000);
      return null;
    }
  }

  /** Warms the cache for the whole roster, one hero at a time, current one first. */
  async preloadAll(first: HeroDef): Promise<void> {
    await this.load(first);
    for (const h of HEROES) await this.load(h);
  }

  update(g: Game): void {
    const racing = g.racing;
    this.container.visible = racing;
    if (!racing) return;
    const h = g.hero;
    const hf = this.loaded.get(h.id);
    if (!hf) {
      void this.load(h);
      this.sprite.visible = this.flash.visible = false;
      return;
    }
    const r = g.race;
    const lift = g.hop();
    const x = r.heroX;
    const y = r.carY;
    const sc = HERO_SC;

    // Shadow (shrinks while hopping).
    const k = clamp(1 + lift / 80, 0.6, 1);
    const gy = y + SPRITE_GROUND * sc;
    const narrow = h.run || !!h.tall;
    const rx = (narrow ? 50 : 72) * sc * k;
    const ry = (narrow ? 14 : 20) * sc * k;
    this.shadow.position.set(x, narrow ? gy : gy - 4 * sc);
    this.shadow.scale.set((rx * 2) / 128, (ry * 2) / 128);
    this.shadow.alpha = 0.24;

    // Sprite.
    const lean = clamp((g.view.laneX(r.lane) - r.carX) / g.view.laneW, -1, 1) * 0.2;
    // After the last life: a small dizzy sway while the car rolls to a stop.
    const dizzy = r.over ? Math.sin(r.shown * 7) * 0.09 * clamp(0.3 + r.speed / 200, 0, 1) : 0;
    const tilt = lean + Math.sin(r.wobbleT) * r.wobble * 0.32 + dizzy;
    const loop = (g.anim / TAU) * (h.run ? 6 : 12);
    const tex = hf.frames[((Math.floor(loop) % hf.frames.length) + hf.frames.length) % hf.frames.length];
    const s = sc * (h.run ? RUNNER_BOOST : 1);
    const size = (SPRITE_PX * s) / Math.max(1, tex.width);
    for (const sp of [this.sprite, this.flash]) {
      sp.visible = true;
      sp.texture = tex;
      sp.anchor.set(hf.ax, hf.ay);
      sp.position.set(x, y + lift + SPRITE_GROUND * sc);
      sp.scale.set(size);
      sp.rotation = tilt * 0.6;
    }
    this.sprite.tint = g.world.heroTint();
    // Invulnerable after losing a life (normal mode): blink ~10 Hz.
    const blink = r.lifeCd > 0 && !r.over && Math.floor(g.clock * 20) % 2 === 0;
    this.sprite.alpha = blink ? 0.3 : 1;
    const flash = clamp(r.hurtCd * 1.3, 0, 0.65) * 1.2;
    this.flash.visible = flash > 0.01;
    this.flash.alpha = flash;

    this.drawAura(g, x, y - 6);
  }

  private drawAura(g: Game, cx: number, cy: number): void {
    const a = this.aura;
    a.clear();
    const m = g.race.magnetT;
    const blinkOff = m < 1.5 && m % 0.3 > 0.18;
    const on = m > 0 && !blinkOff;
    for (const s of this.sparks) s.visible = on;
    if (!on) return;
    const t = g.race.shown;
    a.circle(cx, cy, 92).fill({ color: 0xffffff, alpha: 0.14 });
    a.circle(cx, cy, 84).stroke({ width: 16, color: INK, alpha: 0.85 });
    for (let i = 0; i < 6; i++) {
      const a0 = t * 2.5 + (i * TAU) / 6;
      a.moveTo(cx + Math.cos(a0) * 84, cy + Math.sin(a0) * 84)
        .arc(cx, cy, 84, a0, a0 + TAU / 6 + 0.02)
        .stroke({ width: 10, color: hsv(i / 6, 0.7, 1) });
    }
    this.sparks.forEach((s, i) => {
      const ang = -t * 3 + (i * TAU) / 4;
      s.position.set(cx + Math.cos(ang) * 104, cy + Math.sin(ang) * 104);
      s.scale.set(18 / 64);
      s.alpha = 0.9;
    });
  }
}
