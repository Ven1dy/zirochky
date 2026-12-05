/**
 * The game orchestrator: owns the simulation (world, decor, race, effects), maps input and UI
 * actions onto it, keeps the save up to date and exposes per-frame snapshots for the renderer and
 * the UI. It knows nothing about Pixi or the DOM.
 */

import type { GameAudio } from '../audio/types';
import { CAM_FOLLOW, CHEER_TIME, LANE_OPTS, MAX_DT, MAX_LIVES, OVER_DELAY } from '../config/constants';
import { HEROES, type HeroDef } from '../config/heroes';
import { Effects } from '../gameplay/Effects';
import { Race } from '../gameplay/Race';
import type { FrameCtx } from '../render/FrameCtx';
import type { UiActions, UiCheer, UiGameOver, UiState } from '../ui/types';
import { DecorField } from '../world/Decor';
import { buildRhythm, type Rhythm } from '../world/rhythm';
import { View } from '../world/View';
import { WorldState } from '../world/WorldState';
import { BRAKE_KEYS, GAS_KEYS, Input, LEFT_KEYS, RIGHT_KEYS, START_KEYS } from './Input';
import { damp, fposmod } from './math';
import { addToBoard, FPS_CAPS, loadSave, writeSave, type GameMode, type SaveData } from './Storage';

export class Game implements UiActions {
  readonly view = new View();
  readonly world = new WorldState();
  readonly decor = new DecorField(this.world);
  readonly fx = new Effects();
  readonly race: Race;
  readonly rhythm: Rhythm = { fences: [], posts: [] };

  /** In the hero menu (true) or racing (false). */
  picking = true;
  started = false;
  pick = 0;
  menuScroll = 0;
  clock = 0;
  /** Hero voice bubble timer. */
  sayT = 0;
  cheer: UiCheer | null = null;
  /** Game-over card (null while rolling to a stop or racing). */
  over: UiGameOver | null = null;
  /** Hero animation phase (radians-ish, speed scaled). */
  anim = 0;

  private save: SaveData;
  private menuCd = 0;
  private honkCd = 0;
  private boot = 0;
  private pedal: -1 | 0 | 1 = 0;
  private cheerId = 0;
  private overId = 0;
  /** Seconds since the last life was lost (-1 = still racing). */
  private overT = -1;
  private readonly frame: FrameCtx;

  /** Autopilot (?demo): holds the gas and wanders between lanes. Handy for testing and as an attract mode. */
  demo = false;
  private demoT = 0;

  /** Frame cap changed (the renderer applies it). */
  onFpsCap: (fps: number) => void = () => {};

  constructor(
    readonly input: Input,
    readonly audio: GameAudio,
  ) {
    this.save = loadSave();
    this.race = new Race(this.view, this.world, this.fx, audio, {
      cheer: (t, s) => this.startCheer(t, s),
      stars: () => {
        // The «Легка» record is live; «На рекорд» goes to the board when the race ends.
        if (this.save.mode === 'easy' && this.race.score > this.save.best) this.save.best = this.race.score;
      },
      lost: () => {
        this.overT = 0;
        this.pedal = 0;
      },
    });
    this.race.normal = this.save.mode === 'normal';
    const idx = HEROES.findIndex((h) => h.id === this.save.pickId);
    this.pick = idx >= 0 ? idx : 0;
    this.view.setLanes(this.save.lanes);
    this.race.relane(false);
    this.decor.reset(this.w);
    this.frame = {
      view: this.view, world: this.world, w: 0, dt: 0, clock: 0, run: false, racing: false,
      heroX: 0, heroY: 0, speed01: 0, fences: this.rhythm.fences, posts: this.rhythm.posts,
    };
    input.onPress((code) => this.onKey(code));
  }

  get hero(): HeroDef {
    return HEROES[this.pick];
  }
  get racing(): boolean {
    return this.started && !this.picking;
  }
  get w(): number {
    return this.race.road + this.menuScroll;
  }
  get musicOn(): boolean {
    return this.save.music;
  }
  get fpsCap(): number {
    return this.save.fps;
  }
  get bestStars(): number {
    return this.save.mode === 'normal' ? (this.save.board[0]?.score ?? 0) : this.save.best;
  }
  get gameMode(): GameMode {
    return this.save.mode;
  }
  /** The car is rolling to a stop or the game-over card is up. */
  get ended(): boolean {
    return this.racing && this.overT >= 0;
  }

  persist(): void {
    this.save.pickId = this.hero.id;
    this.save.lanes = this.view.lanes;
    writeSave(this.save);
  }

  // --- frame ------------------------------------------------------------------

  update(rawDt: number): void {
    const dt = Math.min(rawDt, MAX_DT);
    this.boot++;
    this.clock += dt;
    this.anim = fposmod(this.anim + dt * 9 * (this.racing ? this.race.pace : 1), Math.PI * 2);
    this.menuCd = Math.max(0, this.menuCd - dt);
    this.sayT = Math.max(0, this.sayT - dt);
    this.honkCd = Math.max(0, this.honkCd - dt);
    if (this.cheer) {
      this.cheer.t -= dt;
      if (this.cheer.t <= 0) this.cheer = null;
    }
    this.world.update(dt, this.w);
    const camTo = this.racing ? (this.race.heroX - this.view.cx) * CAM_FOLLOW : 0;
    this.view.cam = damp(this.view.cam, camTo, 3.2, dt);

    if (!this.racing) {
      this.menuScroll += 70 * dt;
      this.menuInput();
    } else {
      const steer = this.input.axis(LEFT_KEYS, RIGHT_KEYS);
      const keyPedal = this.input.isDown(...GAS_KEYS) ? 1 : this.input.isDown(...BRAKE_KEYS) ? -1 : 0;
      this.race.holdGas = this.pedal;
      if (this.demo) {
        this.race.holdGas = 1;
        this.demoT -= dt;
        if (this.demoT <= 0) {
          this.demoT = 0.6 + Math.random() * 0.8;
          this.race.tapDir = Math.random() < 0.5 ? -1 : 1;
        }
      }
      this.race.update(dt, steer, keyPedal, this.menuScroll);
      this.fx.updateWeather(dt, this.world.fx, this.view.w, this.view.h, this.race.speed);
      if (this.overT >= 0) {
        this.overT += dt;
        if (!this.over && this.overT >= OVER_DELAY) this.showOver();
      }
    }
    this.audio.setScene(this.ended ? 'over' : this.racing ? 'race' : 'menu');
    this.fx.update(dt);
    this.decor.update(this.w);
    buildRhythm(this.world, this.w, this.rhythm);
  }

  frameCtx(dt: number): FrameCtx {
    const f = this.frame;
    f.w = this.w;
    f.dt = dt;
    f.clock = this.clock;
    f.run = this.hero.run;
    f.racing = this.racing;
    f.heroX = this.race.heroX;
    f.heroY = this.race.carY;
    f.speed01 = this.racing ? this.race.speed01() : 0;
    return f;
  }

  uiState(): UiState {
    return {
      mode: this.over ? 'over' : this.racing ? 'race' : 'menu',
      heroes: HEROES,
      pick: this.pick,
      bestStars: this.bestStars,
      gameMode: this.save.mode,
      lives: this.racing ? this.race.lives : MAX_LIVES,
      maxLives: MAX_LIVES,
      hurtId: this.race.hurtId,
      over: this.over,
      board: this.save.board,
      score: this.race.score,
      scorePop: this.race.scorePop,
      speed01: this.race.speed01(),
      gas: this.race.gas,
      musicOn: this.save.music,
      lanes: this.view.lanes,
      fpsCap: this.save.fps,
      magnet: this.race.magnetT,
      cheer: this.cheer,
      sayT: this.sayT,
      clock: this.clock,
    };
  }

  /** Hop height (px, negative = up) while the hero speaks. */
  hop(): number {
    if (this.sayT <= 0) return 0;
    const k = Math.min(1, Math.max(0, (1.1 - this.sayT) / 0.35));
    return -Math.sin(k * Math.PI) * 22;
  }

  // --- input ------------------------------------------------------------------

  private onKey(code: string): void {
    this.audio.unlock();
    if (code === 'KeyM') this.toggleMusic();
    else if (code === 'KeyF') this.cycleFps();
    else if (code === 'KeyL' && !this.racing) this.cycleLanes();
    else if (this.over) {
      if (this.menuCd > 0) return;
      if (code === 'Escape') this.back();
      else if ((START_KEYS as readonly string[]).includes(code)) this.restart();
    } else if (this.ended) return;
    else if (this.racing && (START_KEYS as readonly string[]).includes(code)) this.honk();
    else if (this.racing && code === 'Escape' && this.menuCd <= 0) this.back();
  }

  /** Card time: the board entry, the verdict and the fanfare. */
  private showOver(): void {
    const score = this.race.score;
    const place = addToBoard(this.save.board, { score, heroId: this.hero.id, date: Date.now() });
    const newBest = place === 1;
    this.over = { score, place, newBest, heroId: this.hero.id, id: ++this.overId };
    this.menuCd = 0.5;
    this.cheer = null;
    this.audio.play(newBest ? 'record' : 'gameover');
    this.persist();
  }

  private menuInput(): void {
    if (this.boot < 4 || this.menuCd > 0) return;
    if (this.input.isDown(...START_KEYS)) {
      this.start();
      return;
    }
    const dir = this.input.axis(LEFT_KEYS, RIGHT_KEYS);
    if (dir !== 0) this.menuStep(dir);
  }

  /** A tap on the game canvas (logical px). */
  tap(x: number, y: number): void {
    this.audio.unlock();
    if (this.ended) return;
    if (!this.racing) {
      if (this.boot < 4 || this.menuCd > 0) return;
      const fx = x / this.view.w;
      if (fx < 0.33) this.menuStep(-1);
      else if (fx > 0.67) this.menuStep(1);
      else this.start();
      return;
    }
    if (Math.hypot(x - this.race.heroX, y - (this.race.carY - 40)) < 80) this.honk();
    else this.race.tapDir = x < this.race.carX ? -1 : 1;
  }

  private voice(): void {
    const h = this.hero;
    this.sayT = 1.1;
    this.audio.voice(h.id, h.snd, h.dur);
  }

  private honk(): void {
    if (this.honkCd > 0) return;
    this.honkCd = 0.45;
    this.voice();
  }

  private startCheer(title: string, sub: string): void {
    this.cheer = { title, sub, t: CHEER_TIME, total: CHEER_TIME, id: ++this.cheerId };
    const pal = [0xff4d5a, 0xffe14a, 0x3d8bff, 0x3cb44a, 0xc084fc, 0xff9f1c];
    for (let i = 0; i < 70; i++) {
      this.fx.confetti(
        Math.random() * this.view.w, -10 - Math.random() * 70, (Math.random() - 0.5) * 120, 20 + Math.random() * 120,
        1.6 + Math.random(), 5 + Math.random() * 4, pal[i % pal.length],
      );
    }
    this.audio.play('cheer');
    this.persist();
  }

  // --- UI actions ---------------------------------------------------------------

  menuStep(dir: -1 | 1): void {
    this.audio.unlock();
    this.pick = fposmod(this.pick + dir, HEROES.length);
    this.menuCd = 0.26;
    this.voice();
  }

  pickHero(index: number): void {
    this.audio.unlock();
    if (index === this.pick) return;
    this.pick = fposmod(index, HEROES.length);
    this.menuCd = 0.26;
    this.voice();
  }

  start(): void {
    this.audio.unlock();
    if (this.racing) return;
    this.picking = false;
    this.race.tapDir = 0;
    this.menuCd = 0.4;
    this.audio.play('go');
    // Every race starts from zero stars (the best result is kept as the record).
    if (this.started) this.freshRace();
    this.started = true;
    this.race.begin(this.menuScroll);
    this.persist();
  }

  private freshRace(): void {
    this.race.reset();
    this.fx.clear();
    this.cheer = null;
    this.over = null;
    this.overT = -1;
    this.world.setSeason(0);
  }

  /** Game-over card: race again with the same hero and mode. */
  restart(): void {
    this.audio.unlock();
    if (!this.racing) return;
    this.freshRace();
    this.race.tapDir = 0;
    this.pedal = 0;
    this.menuCd = 0.4;
    this.audio.play('go');
    this.race.begin(this.menuScroll);
    this.persist();
  }

  setGameMode(mode: GameMode): void {
    this.audio.unlock();
    if (this.racing) return;
    this.save.mode = mode;
    this.race.normal = mode === 'normal';
    this.persist();
  }

  uiClick(): void {
    this.audio.unlock();
    this.audio.play('click');
  }

  back(): void {
    if (!this.racing) return;
    // An abandoned «На рекорд» race is not written to the board.
    this.over = null;
    this.overT = -1;
    this.picking = true;
    this.menuCd = 0.35;
    this.pedal = 0;
    this.persist();
  }

  toggleMusic(): void {
    this.audio.unlock();
    this.save.music = !this.save.music;
    this.audio.setMusic(this.save.music);
    this.persist();
  }

  cycleFps(): void {
    const i = (FPS_CAPS as readonly number[]).indexOf(this.save.fps);
    this.save.fps = FPS_CAPS[(i + 1) % FPS_CAPS.length];
    this.onFpsCap(this.save.fps);
    this.persist();
  }

  cycleLanes(): void {
    this.audio.unlock();
    const i = (LANE_OPTS as readonly number[]).indexOf(this.view.lanes);
    this.view.setLanes(LANE_OPTS[(i + 1) % LANE_OPTS.length]);
    this.race.relane(this.started, this.menuScroll);
    this.audio.play('collect');
    this.persist();
  }

  setPedal(dir: -1 | 0 | 1): void {
    this.audio.unlock();
    this.pedal = dir;
  }

  steer(dir: -1 | 1): void {
    this.audio.unlock();
    if (this.racing) this.race.tapDir = dir;
  }
}
