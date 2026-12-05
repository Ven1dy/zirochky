/**
 * Pixi application and the scene graph. Back to front:
 *   sky (ungraded) → [graded: clouds, backdrop, ground] → haze (ungraded) → [graded: fences, decor]
 *   → road items → lights (additive) → hero → effects (+bloom) → vignette.
 * "Graded" containers share the day/night colour grade (a ColorMatrixFilter built from WorldState),
 * the world root shakes on bumps; the UI is DOM on top of the canvas.
 */

import { AdvancedBloomFilter } from 'pixi-filters';
import { Application, ColorMatrixFilter, Container, Sprite, type ColorMatrix } from 'pixi.js';
import type { Game } from '../core/Game';
import type { WorldState } from '../world/WorldState';
import { DECOR_ART, ITEM_ART } from './art/registry';
import { QualityGovernor } from './Quality';
import { BackdropLayer } from './layers/BackdropLayer';
import { EventsLayer } from './layers/EventsLayer';
import { FenceLayer } from './layers/FenceLayer';
import { FxLayer } from './layers/FxLayer';
import { GroundLayer } from './layers/GroundLayer';
import { HeroLayer } from './layers/HeroLayer';
import { ObjectsLayer } from './layers/ObjectsLayer';
import { SkyLayer } from './layers/SkyLayer';
import { vignetteTexture } from './softTextures';
import { TextureBank } from './TextureBank';

export interface RendererOptions {
  /** Bloom + vignette (off on low-power devices or with ?lowfx). */
  fancy: boolean;
  preference: 'webgl' | 'webgpu';
  /** Fixed render resolution (?res=1); otherwise it adapts to the device's speed. */
  resolution?: number;
  /** Multisampling (default on; ?aa=0 turns it off). */
  antialias?: boolean;
}

export class GameRenderer {
  readonly app = new Application();
  bank!: TextureBank;
  private root = new Container();
  private gradeA = new ColorMatrixFilter();
  private gradeB = new ColorMatrixFilter();
  private sky!: SkyLayer;
  private backdrop = new BackdropLayer();
  private ground = new GroundLayer();
  private fences = new FenceLayer();
  private objects!: ObjectsLayer;
  private events!: EventsLayer;
  private hero = new HeroLayer();
  private fx!: FxLayer;
  private vignette = new Sprite(vignetteTexture());
  private seasonBaked = -1;
  private quality!: QualityGovernor;

  async init(host: HTMLElement, opt: RendererOptions): Promise<void> {
    this.quality = new QualityGovernor(
      window.devicePixelRatio || 1,
      (res) => this.app.renderer.resize(this.app.screen.width, this.app.screen.height, res),
      opt.resolution,
    );
    await this.app.init({
      // the host, not the window: on a phone held upright the page is drawn turned (core/Orient.ts)
      resizeTo: host,
      antialias: opt.antialias ?? true,
      autoDensity: true,
      resolution: this.quality.resolution,
      backgroundColor: 0x46acff,
      preference: opt.preference,
      powerPreference: 'high-performance',
    });
    host.appendChild(this.app.canvas);
    this.bank = new TextureBank(this.app.renderer, { ...DECOR_ART, ...ITEM_ART });
    this.sky = new SkyLayer(this.bank);
    this.objects = new ObjectsLayer(this.bank);
    this.fx = new FxLayer(this.bank);

    const gradedBack = new Container();
    gradedBack.filters = [this.gradeA];
    this.events = new EventsLayer(this.bank);
    gradedBack.addChild(this.sky.clouds, this.backdrop.container, this.ground.ground, this.events.under);
    const gradedFront = new Container();
    gradedFront.filters = [this.gradeB];
    gradedFront.addChild(this.fences.container, this.objects.decor);

    this.root.addChild(
      this.sky.back, gradedBack, this.ground.haze, gradedFront, this.events.over, this.objects.items, this.ground.lights, this.hero.container,
    );
    this.app.stage.addChild(this.root, this.fx.container);
    if (opt.fancy) {
      this.fx.glow.filters = [new AdvancedBloomFilter({ threshold: 0.35, bloomScale: 1.1, brightness: 1, blur: 6, quality: 5 })];
      this.vignette.alpha = 0.8;
      this.app.stage.addChild(this.vignette);
    }
  }

  private readonly stickerUrls = new Map<string, string>();

  /** Sticker picture as a data URL for the DOM (album, toast); null while the art isn't available. Cached. */
  stickerUrl(id: string): string | null {
    const hit = this.stickerUrls.get(id);
    if (hit) return hit;
    const b = this.bank.get('st:' + id);
    if (!b) return null;
    try {
      const url = (this.app.renderer.extract.canvas(b.tex) as HTMLCanvasElement).toDataURL('image/png');
      this.stickerUrls.set(id, url);
      return url;
    } catch (err) {
      console.error(err);
      return null;
    }
  }

  /** Bakes the textures the menu needs so the first frames don't hitch. */
  warmUp(): void {
    for (const k of ['sun', 'moon', 'cloud', 'star', 'rainbow']) this.bank.get(k);
  }

  /** Loads the current hero's sprites (call before the first race frame). */
  async loadHero(game: Game): Promise<void> {
    await this.hero.load(game.hero);
  }

  preloadHeroes(game: Game): void {
    void this.hero.preloadAll(game.hero);
  }

  setMaxFps(fps: number): void {
    this.app.ticker.maxFPS = fps;
  }

  /** Per-frame timing for the adaptive resolution (call only while the page is visible). */
  adapt(dtMs: number, workMs: number, fpsCap: number): void {
    this.quality.frame(dtMs, workMs, fpsCap);
  }

  get resolution(): number {
    return this.app.renderer.resolution;
  }

  render(game: Game, dt: number): void {
    const v = game.view;
    v.resize(this.app.screen.width, this.app.screen.height);
    this.app.stage.scale.set(v.scale);
    const world = game.world;
    if (world.themeTo !== this.seasonBaked) {
      this.seasonBaked = world.themeTo;
      this.bank.setSeason(world.themeTo);
    }
    const dim = game.racing ? game.race.events.dark : 0;
    setGrade(this.gradeA, world, dim);
    setGrade(this.gradeB, world, dim);

    // Fetch the highlighted hero's race sprites while still in the menu.
    if (!game.racing) void this.hero.load(game.hero);
    const f = game.frameCtx(dt);
    // Screen shake on bumps (world + hero only; effects and UI stay put).
    const r = game.race;
    const amp = game.racing ? r.shakeAmp : 0;
    this.root.position.set(Math.sin(r.shakeT) * amp, Math.cos(r.shakeT * 1.3) * amp);

    this.sky.update(f);
    this.backdrop.update(f);
    this.ground.update(f);
    this.fences.update(f);
    this.objects.update(f, game.decor.items, game.race);
    this.events.update(f, game.race);
    this.hero.update(game);
    this.fx.update(game);
    this.vignette.width = v.w;
    this.vignette.height = v.h;
  }
}

/** c' = (c * (1 - d) + luma * d) * mul + add, as a 5x4 colour matrix (offsets in 0..1). */
function setGrade(f: ColorMatrixFilter, w: WorldState, dim = 0): void {
  const d = w.gradeDesat;
  // dim 0..1: tunnel darkness, a cool dark tint on top of the day/night grade.
  const mr = w.gradeMul[0] * (1 - 0.5 * dim);
  const mg = w.gradeMul[1] * (1 - 0.52 * dim);
  const mb = w.gradeMul[2] * (1 - 0.4 * dim);
  const [ar, ag, ab] = w.gradeAdd;
  const L = [0.3 * d, 0.59 * d, 0.11 * d];
  const k = 1 - d;
  const m: ColorMatrix = [
    mr * (k + L[0]), mr * L[1], mr * L[2], 0, ar,
    mg * L[0], mg * (k + L[1]), mg * L[2], 0, ag,
    mb * L[0], mb * L[1], mb * (k + L[2]), 0, ab,
    0, 0, 0, 1, 0,
  ];
  f.matrix = m;
  // Skip the pass entirely in plain daylight.
  f.enabled = !(d < 0.001 && Math.abs(mr - 1) < 0.002 && Math.abs(mg - 1) < 0.002 && Math.abs(mb - 1) < 0.002 && ar + ag + ab < 0.002);
}
