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
import { BackdropLayer } from './layers/BackdropLayer';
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
  private hero = new HeroLayer();
  private fx!: FxLayer;
  private vignette = new Sprite(vignetteTexture());
  private seasonBaked = -1;

  async init(host: HTMLElement, opt: RendererOptions): Promise<void> {
    await this.app.init({
      resizeTo: window,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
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
    gradedBack.addChild(this.sky.clouds, this.backdrop.container, this.ground.ground);
    const gradedFront = new Container();
    gradedFront.filters = [this.gradeB];
    gradedFront.addChild(this.fences.container, this.objects.decor);

    this.root.addChild(
      this.sky.back, gradedBack, this.ground.haze, gradedFront, this.objects.items, this.ground.lights, this.hero.container,
    );
    this.app.stage.addChild(this.root, this.fx.container);
    if (opt.fancy) {
      this.fx.glow.filters = [new AdvancedBloomFilter({ threshold: 0.35, bloomScale: 1.1, brightness: 1, blur: 6, quality: 5 })];
      this.vignette.alpha = 0.8;
      this.app.stage.addChild(this.vignette);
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

  render(game: Game, dt: number): void {
    const v = game.view;
    v.resize(this.app.screen.width, this.app.screen.height);
    this.app.stage.scale.set(v.scale);
    const world = game.world;
    if (world.themeTo !== this.seasonBaked) {
      this.seasonBaked = world.themeTo;
      this.bank.setSeason(world.themeTo);
    }
    setGrade(this.gradeA, world);
    setGrade(this.gradeB, world);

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
    this.hero.update(game);
    this.fx.update(game);
    this.vignette.width = v.w;
    this.vignette.height = v.h;
  }
}

/** c' = (c * (1 - d) + luma * d) * mul + add, as a 5x4 colour matrix (offsets in 0..1). */
function setGrade(f: ColorMatrixFilter, w: WorldState): void {
  const d = w.gradeDesat;
  const [mr, mg, mb] = w.gradeMul;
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
