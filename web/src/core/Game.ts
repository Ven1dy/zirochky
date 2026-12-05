/**
 * The game orchestrator: owns the simulation (world, decor, race, effects), maps input and UI
 * actions onto it, keeps the save up to date and exposes per-frame snapshots for the renderer and
 * the UI. It knows nothing about Pixi or the DOM.
 */

import type { GameAudio } from '../audio/types';
import { CAM_FOLLOW, CAM_SMOOTH, CHEER_TIME, LANE_OPTS, MAX_DT, MAX_LIVES, ONE_TOUCH_SPEED01, OVER_DELAY, type LaneCount } from '../config/constants';
import { HEROES, type HeroDef } from '../config/heroes';
import { LANES5_ID, decoById, isUnlocked, priceOf, shopId, shopItem, tripUnlocked, type PlayStyle, type ShopKind } from '../config/shop';
import { STICKERS } from '../config/stickers';
import { TRIPS } from '../config/trips';
import { Effects } from '../gameplay/Effects';
import { Race } from '../gameplay/Race';
import { Trip } from '../gameplay/Trip';
import type { FrameCtx } from '../render/FrameCtx';
import type { SettingKey, UiActions, UiBought, UiCheer, UiGameOver, UiShort, UiState, UiStickerToast, UiTrip } from '../ui/types';
import { bus } from './bus';
import { DecorField } from '../world/Decor';
import { HonkReact } from '../world/HonkReact';
import { buildRhythm, type Rhythm } from '../world/rhythm';
import { View } from '../world/View';
import { WorldState } from '../world/WorldState';
import { BRAKE_KEYS, GAS_KEYS, Input, LEFT_KEYS, RIGHT_KEYS, START_KEYS } from './Input';
import { t } from '../i18n';
import { fposmod } from './math';
import { Tilt } from './Tilt';
import { addToBoard, FPS_CAPS, loadSave, resetProgress, writeSave, type GameMode, type SaveData } from './Storage';

/**
 * «Грати» from the menu: the menu hero leaps off the top of the screen (DOM, ui/styles.css
 * `.menu-leave`), then the racing hero falls onto the road, lands with a puff and bounces once.
 * Seconds: hidden while the menu flies apart, the fall, the bounce.
 */
const INTRO_HIDE = 0.32;
const INTRO_FALL = 0.36;
const INTRO_BOUNCE = 0.3;

/** Cheer banner title after a purchase (the subtitle is the item's name). */
const BUY_CHEER: Record<ShopKind, () => string> = {
  hero: () => t('gameplay.buyHero'), mode: () => t('gameplay.buyMode'), trip: () => t('gameplay.buyTrip'), deco: () => t('gameplay.buyDeco'),
};

export class Game implements UiActions {
  readonly view = new View();
  readonly world = new WorldState();
  readonly decor = new DecorField(this.world);
  readonly fx = new Effects();
  /** The world answers the honk (hops and calls). */
  readonly honkReact = new HonkReact(this);
  readonly race: Race;
  /** «Подорож»: progress, landmark, arrival (idle in other modes). */
  readonly trip: Trip;
  /** Debug (?tripfast): trip length multiplier. */
  tripFast = 1;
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

  /** Progress and settings (localStorage); features may read and change it, then call persist(). */
  readonly save: SaveData;
  /** Set by resetGame(): the page reloads, nothing may write the old progress back. */
  private wiping = false;
  private menuCd = 0;
  private camVel = 0;
  private honkCd = 0;
  private boot = 0;
  private pedal: -1 | 0 | 1 = 0;
  /** Tilt steering (device angle -> target lane) and its own lane-change cooldown. */
  private readonly tilt = new Tilt();
  private tiltCd = 0;
  /** Motion permission asked this session (see askTilt). */
  private tiltAsked = false;
  private cheerId = 0;
  private overId = 0;
  /** Seconds since the last life was lost (-1 = still racing). */
  private overT = -1;
  /** Seconds since «Грати» from the menu (see INTRO_HIDE); -1 = no intro running. */
  introT = -1;
  /** Bumps on every race start («Поїхали!» banner); goMenu = that start came from the menu. */
  private goId = 0;
  private goMenu = false;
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
    this.world.weather.onSound = (id) => audio.fx(id, { own: true });
    this.tilt.setEnabled(this.save.tilt);
    this.race =new Race(this.view, this.world, this.fx, audio, {
      cheer: (t, s) => this.startCheer(t, s),
      stars: (amount) => {
        this.save.totalStars += amount;
        this.save.wallet += amount;
        // The «Легка» record is live; «На рекорд» goes to the board when the race ends.
        if (this.save.mode === 'easy' && this.race.score > this.save.best) this.save.best = this.race.score;
      },
      lost: () => {
        this.overT = 0;
        this.pedal = 0;
      },
    });
    this.race.stickers.found = () => this.save.stickers;
    this.race.stickers.add = (id) => {
      if (this.save.stickers.includes(id)) return false;
      this.save.stickers.push(id);
      this.persist();
      return true;
    };
    bus.on('sticker', (e) => {
      this.stickerToast = { id: e.id, isNew: e.isNew, t: 3, n: (this.stickerToast?.n ?? 0) + 1 };
    });
    this.race.normal = this.save.mode === 'normal';
    this.trip = new Trip(this.race, this.world, this.decor, this.fx, this.view, audio, {
      cheer: (t, s) => this.startCheer(t, s),
      arrived: (dest) => {
        this.save.trips[dest] = (this.save.trips[dest] ?? 0) + 1;
        this.tripGift = this.giveTripGift(dest);
        this.giftSfx = this.tripGift !== '';
        this.menuCd = 0.5;
        this.persist();
      },
    });
    const idx = HEROES.findIndex((h) => h.id === this.save.pickId);
    this.pick = idx >= 0 ? idx : 0;
    this.fitPlay();
    this.view.setLanes(this.save.lanes);
    this.race.relane(false);
    this.decor.reset(this.w);
    this.frame = {
      view: this.view, world: this.world, w: 0, dt: 0, clock: 0, run: false, racing: false,
      honk: this.honkReact, heroX: 0, heroY: 0, speed01: 0, fences: this.rhythm.fences, posts: this.rhythm.posts,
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
  get sfxOn(): boolean {
    return this.save.sfx;
  }
  get musicVol(): number {
    return this.save.musicVol;
  }
  get sfxVol(): number {
    return this.save.sfxVol;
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
  /** Debug (?play, or any of ?race ?demo ?hero ?mode ?dest): play style for this session only, not saved. */
  playForce: PlayStyle | null = null;
  get play(): PlayStyle {
    return this.playForce ?? this.save.play;
  }
  /** Open to play with (always in «Пісочниця»), see config/shop.ts. */
  unlocked(id: string): boolean {
    return isUnlocked({ play: this.play, owned: this.save.owned }, id);
  }
  get heroOpen(): boolean {
    return this.unlocked(shopId('hero', this.hero.id));
  }
  /** The car is rolling to a stop or the game-over card is up. */
  get ended(): boolean {
    return this.racing && this.overT >= 0;
  }

  persist(): void {
    if (this.wiping) return;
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
    if (this.stickerToast && (this.stickerToast.t -= dt) <= 0) this.stickerToast = null;
    // The arrival gift sounds when the «Приїхали!» card (which shows it) comes up.
    if (this.giftSfx && this.trip.card) {
      this.giftSfx = false;
      this.audio.fx('sticker_new');
    }
    this.world.weather.update(dt, { season: this.world.season, night: this.world.night, racing: this.racing });
    this.audio.ambience(this.racing ? 'weather_rain' : null, this.world.weather.rain * 0.9);
    this.world.update(dt, this.w);
    // Critically damped spring (SmoothDamp): eases in and out instead of jerking toward the new lane.
    const camTo = this.racing ? (this.race.heroX - this.view.cx) * CAM_FOLLOW : 0;
    const om = 2 / CAM_SMOOTH;
    const ox = om * dt;
    const ex = 1 / (1 + ox + 0.48 * ox * ox + 0.235 * ox * ox * ox);
    const off = this.view.cam - camTo;
    const tmp = (this.camVel + om * off) * dt;
    this.camVel = (this.camVel - om * tmp) * ex;
    this.view.cam = camTo + (off + tmp) * ex;

    if (!this.racing) {
      this.menuScroll += 70 * dt;
      this.menuInput();
    } else {
      const steer = this.input.axis(LEFT_KEYS, RIGHT_KEYS);
      const keyPedal = this.input.isDown(...GAS_KEYS) ? 1 : this.input.isDown(...BRAKE_KEYS) ? -1 : 0;
      this.race.holdGas = this.pedal;
      // One-touch: ease up to a comfortable speed on its own (brake key still works).
      if (this.save.oneTouch) this.race.holdGas = this.race.speed01() < ONE_TOUCH_SPEED01 ? 1 : 0;
      this.tiltCd = Math.max(0, this.tiltCd - dt);
      if (this.save.tilt && !this.demo) {
        const to = this.tilt.target(this.view.lanes, dt);
        if (to >= 0 && to !== this.race.lane && this.tiltCd === 0 && this.race.tapDir === 0) {
          this.race.tapDir = Math.sign(to - this.race.lane);
          this.tiltCd = 0.17;
        }
      }
      if (this.demo) {
        this.race.holdGas = 1;
        this.demoT -= dt;
        if (this.demoT <= 0) {
          this.demoT = 0.6 + Math.random() * 0.8;
          this.race.tapDir = Math.random() < 0.5 ? -1 : 1;
        }
      }
      if (this.introT >= 0) this.tickIntro(dt);
      this.race.update(dt, steer, keyPedal, this.menuScroll);
      this.trip.update(dt);
      this.fx.updateWeather(dt, this.world.fx, this.view.w, this.view.h, this.race.speed, this.world.weather.gust);
      if (this.overT >= 0) {
        this.overT += dt;
        if (!this.over && this.overT >= OVER_DELAY) this.showOver();
      }
    }
    this.audio.setScene(this.ended ? 'over' : this.racing ? 'race' : 'menu');
    this.fx.update(dt);
    this.honkReact.update();
    this.decor.update(this.w);
    buildRhythm(this.world, this.w, this.rhythm, this.clock);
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
      go: { id: this.goId, menu: this.goMenu, trip: this.save.mode === 'trip' },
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
      sfxOn: this.save.sfx,
      musicVol: this.save.musicVol,
      sfxVol: this.save.sfxVol,
      lanes: this.view.lanes,
      fpsCap: this.save.fps,
      magnet: this.race.magnetT,
      cheer: this.cheer,
      sayT: this.sayT,
      clock: this.clock,
      stickers: this.albumAll ? STICKERS.map((s) => s.id) : this.save.stickers,
      stickersSeen: this.albumAll ? STICKERS.length - 2 : this.save.stickersSeen,
      stickerToast: this.stickerToast,
      totalStars: this.save.totalStars,
      trip: this.tripUi(),
      tripDest: this.save.tripDest,
      trips: this.save.trips,
      settings: {
        oneTouch: this.save.oneTouch, tilt: this.save.tilt, haptics: this.save.haptics,
        canVibrate: typeof navigator !== 'undefined' && 'vibrate' in navigator,
        canTilt: typeof window !== 'undefined' && 'DeviceOrientationEvent' in window,
      },
      powers: { shield: this.race.powers.shieldT, grow: this.race.powers.growT, turbo: this.race.powers.turboT },
      play: this.play,
      wallet: this.save.wallet,
      owned: this.save.owned,
      deco: this.save.deco,
      bought: this.bought,
      short: this.short,
    };
  }

  /** Last purchase / last purchase short of stars (UI animations). */
  private bought: UiBought | null = null;
  private short: UiShort | null = null;

  /**
   * «Проходження»: a locked mode or destination can't stay chosen (it falls back to a free one).
   * A locked hero may stay picked: the menu shows it with its price and «Грати» buys it.
   */
  private fitPlay(): void {
    if (!this.unlocked(shopId('mode', this.save.mode))) {
      this.save.mode = 'easy';
      this.race.normal = false;
    }
    // The wide road is bought too; without it the road goes back to 3 lanes.
    if (this.save.lanes === 5 && !this.unlocked(LANES5_ID)) this.save.lanes = 3;
    // Decorations put on in «Пісочниця» come off when they aren't bought.
    for (const [slot, id] of Object.entries(this.save.deco)) {
      if (!this.unlocked(shopId('deco', id))) delete this.save.deco[slot as keyof typeof this.save.deco];
    }
    if (this.save.tripDest && !tripUnlocked({ play: this.play, owned: this.save.owned }, this.save.tripDest)) this.save.tripDest = TRIPS[0].id;
  }

  /** Sticker toast (set by the sticker feature through the bus). */
  stickerToast: UiStickerToast | null = null;
  /** Dev (?album=all): the album shows every sticker as found (not saved), the last two as new. */
  albumAll = false;

  /** «Подорож» HUD state; null outside trips. */
  private tripUi(): UiTrip | null {
    const t = this.trip;
    if (!this.racing || !t.active) return null;
    return { dest: t.dest.id, progress: t.progress, arrived: t.card, id: t.id, gift: this.tripGift };
  }

  /** Sticker given on this arrival (see tripGift). */
  private tripGift = '';
  private giftSfx = false;

  /** «Подорож» arrival gift: one of the destination's stickers not collected yet ('' = all collected). */
  private giveTripGift(dest: string): string {
    const fresh = STICKERS.filter((s) => s.trip === dest && !this.save.stickers.includes(s.id));
    if (!fresh.length) return '';
    const id = fresh[Math.floor(Math.random() * fresh.length)].id;
    this.save.stickers.push(id);
    return id;
  }

  /** Starts (or restarts) the trip when the mode is «Подорож», otherwise makes sure none is running. */
  private startTrip(): void {
    this.giftSfx = false;
    if (this.save.mode === 'trip') this.trip.begin(this.save.tripDest, this.menuScroll, this.tripFast);
    else this.trip.end();
  }

  /** A race starts: «Поїхали!»; from the menu the hero also leaps in (see INTRO_HIDE). */
  private beginIntro(fromMenu: boolean): void {
    this.goId++;
    this.goMenu = fromMenu;
    this.introT = fromMenu ? 0 : -1;
    if (fromMenu) this.audio.play('swish');
  }

  private tickIntro(dt: number): void {
    const land = INTRO_HIDE + INTRO_FALL;
    const was = this.introT;
    this.introT += dt;
    if (was < land && this.introT >= land) {
      // Touchdown: a puff of dust both sides of the wheels, a small thump of the camera.
      const r = this.race;
      const pal = [0xfff3d6, 0xf3dfb8, 0xffffff];
      for (const side of [-1, 1]) {
        this.fx.burst(r.carX + side * 62, r.carY + 44, 10, (i) => pal[i % pal.length], [60, 170], [0.3, 0.55], [6, 12]);
      }
      r.shakeAmp = Math.max(r.shakeAmp, 6);
      this.audio.fx('power_land');
    }
    if (this.introT >= land + INTRO_BOUNCE) this.introT = -1;
  }

  /** The intro leap: hero alpha (0 while the menu flies apart) and lift (px, negative = up). */
  introAlpha(): number {
    return this.introT >= 0 && this.introT < INTRO_HIDE ? 0 : 1;
  }
  introLift(): number {
    const t = this.introT;
    if (t < INTRO_HIDE) return 0;
    if (t < INTRO_HIDE + INTRO_FALL) {
      const k = (t - INTRO_HIDE) / INTRO_FALL;
      return -(this.view.carY + 220) * (1 - k * k);
    }
    const b = Math.min(1, (t - INTRO_HIDE - INTRO_FALL) / INTRO_BOUNCE);
    return -Math.sin(b * Math.PI) * 34;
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
    else if (code === 'KeyN') this.toggleSfx();
    else if (code === 'KeyF') this.cycleFps();
    else if (code === 'KeyL' && !this.racing) this.cycleLanes();
    else if (this.over) {
      if (this.menuCd > 0) return;
      if (code === 'Escape') this.back();
      else if ((START_KEYS as readonly string[]).includes(code)) this.restart();
    } else if (this.trip.card) {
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
    // Menu: a stray tap does nothing; heroes change only by the arrow buttons or the keyboard.
    if (!this.racing) return;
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
    bus.emit('honk', { x: this.race.heroX, y: this.race.carY });
  }

  private startCheer(title: string, sub: string, sound = true): void {
    this.cheer = { title, sub, t: CHEER_TIME, total: CHEER_TIME, id: ++this.cheerId };
    const pal = [0xff4d5a, 0xffe14a, 0x3d8bff, 0x3cb44a, 0xc084fc, 0xff9f1c];
    for (let i = 0; i < 70; i++) {
      this.fx.confetti(
        Math.random() * this.view.w, -10 - Math.random() * 70, (Math.random() - 0.5) * 120, 20 + Math.random() * 120,
        1.6 + Math.random(), 5 + Math.random() * 4, pal[i % pal.length],
      );
    }
    if (sound) this.audio.play('cheer');
    bus.emit('cheer', { title });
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
    // «Проходження»: a locked hero is bought first (one press), the next press starts.
    if (!this.heroOpen) {
      this.buy(shopId('hero', this.hero.id));
      this.menuCd = 0.6;
      return;
    }
    this.picking = false;
    this.race.tapDir = 0;
    this.menuCd = 0.4;
    // Every race starts from zero stars (the best result is kept as the record).
    if (this.started) this.freshRace();
    this.started = true;
    this.race.begin(this.menuScroll);
    this.startTrip();
    this.beginIntro(true);
    this.askTilt();
    this.tilt.calibrate();
    bus.emit('raceStart', { mode: this.save.mode });
    this.persist();
  }

  /**
   * iOS forgets the motion permission on reload, and asking needs a user gesture: the first start
   * (a tap, click or key) of the session asks again when tilt steering is saved as on.
   */
  private askTilt(): void {
    if (!this.save.tilt || this.tiltAsked) return;
    this.tiltAsked = true;
    void Tilt.requestPermission().then((ok) => {
      if (ok) return;
      this.save.tilt = false;
      this.tilt.setEnabled(false);
      this.persist();
    });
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
    this.race.begin(this.menuScroll);
    this.startTrip();
    this.beginIntro(false);
    this.tilt.calibrate();
    bus.emit('raceStart', { mode: this.save.mode });
    this.persist();
  }

  setGameMode(mode: GameMode): void {
    this.audio.unlock();
    if (this.racing || !this.unlocked(shopId('mode', mode))) return;
    this.save.mode = mode;
    this.race.normal = mode === 'normal';
    this.persist();
  }

  uiClick(): void {
    this.audio.unlock();
    this.audio.play('click');
  }

  albumSeen(): void {
    if (this.albumAll || this.save.stickersSeen === this.save.stickers.length) return;
    this.save.stickersSeen = this.save.stickers.length;
    this.persist();
  }

  back(): void {
    if (!this.racing) return;
    // An abandoned «На рекорд» race is not written to the board.
    this.over = null;
    this.overT = -1;
    this.trip.end();
    this.introT = -1;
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

  toggleSfx(): void {
    this.audio.unlock();
    this.save.sfx = !this.save.sfx;
    this.audio.setSfx(this.save.sfx);
    this.persist();
  }

  /** Dragging a slider of a switched-off channel switches it back on. */
  setMusicVolume(v: number): void {
    this.audio.unlock();
    this.save.musicVol = Math.max(0, Math.min(1, v));
    this.audio.setMusicVolume(this.save.musicVol);
    if (!this.save.music) this.toggleMusic();
    else this.persist();
  }

  setSfxVolume(v: number): void {
    this.audio.unlock();
    this.save.sfxVol = Math.max(0, Math.min(1, v));
    this.audio.setSfxVolume(this.save.sfxVol);
    if (!this.save.sfx) this.toggleSfx();
    else this.persist();
  }

  cycleFps(): void {
    const i = (FPS_CAPS as readonly number[]).indexOf(this.save.fps);
    this.save.fps = FPS_CAPS[(i + 1) % FPS_CAPS.length];
    this.onFpsCap(this.save.fps);
    this.persist();
  }

  cycleLanes(): void {
    const i = (LANE_OPTS as readonly number[]).indexOf(this.view.lanes);
    this.setLanes(LANE_OPTS[(i + 1) % LANE_OPTS.length]);
  }

  setLanes(n: LaneCount): void {
    this.audio.unlock();
    // «Проходження»: 5 lanes must be bought first (the menu button buys them on a tap).
    if (n === this.view.lanes || (n === 5 && !this.unlocked(LANES5_ID))) return;
    this.view.setLanes(n);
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

  toggleSetting(key: SettingKey): void {
    this.audio.unlock();
    const v = !this.save[key];
    this.save[key] = v;
    if (key === 'tilt') {
      this.tilt.setEnabled(v);
      if (v) {
        // iOS 13+: the permission prompt must start inside this click; denied -> back off.
        void Tilt.requestPermission().then((ok) => {
          if (ok) return;
          this.save.tilt = false;
          this.tilt.setEnabled(false);
          this.persist();
        });
      }
    } else if (key === 'haptics' && v && 'vibrate' in navigator) navigator.vibrate(30);
    this.persist();
  }

  setTripDest(id: string): void {
    this.audio.unlock();
    if (!tripUnlocked({ play: this.play, owned: this.save.owned }, id)) return;
    this.save.tripDest = id;
    this.persist();
  }

  resetGame(): void {
    if (this.racing || this.wiping) return;
    this.wiping = true;
    Object.assign(this.save, resetProgress(this.save));
    writeSave(this.save);
    // Every part (shop, album, records, trips...) starts clean from the fresh save.
    location.reload();
  }

  setPlay(play: PlayStyle): void {
    this.audio.unlock();
    if (this.racing || play === this.play) return;
    this.playForce = null;
    this.save.play = play;
    this.fitPlay();
    if (this.save.lanes !== this.view.lanes) {
      this.view.setLanes(this.save.lanes);
      this.race.relane(this.started, this.menuScroll);
    }
    this.persist();
  }

  buy(id: string): boolean {
    this.audio.unlock();
    const item = shopItem(id);
    if (!item) return false;
    if (this.unlocked(id)) {
      // «Пісочниця» or already bought: a decoration is still put on.
      if (item.kind === 'deco' && this.save.deco[item.slot!] !== item.ref) this.toggleDeco(item.ref);
      return true;
    }
    const price = priceOf(id);
    if (this.save.wallet < price) {
      this.short = { id, need: price - this.save.wallet, n: (this.short?.n ?? 0) + 1 };
      this.audio.fx('shop_nope');
      return false;
    }
    this.save.wallet -= price;
    this.save.owned.push(id);
    if (item.kind === 'deco') this.save.deco[item.slot!] = item.ref;
    this.bought = { id, n: (this.bought?.n ?? 0) + 1 };
    this.audio.fx('shop_buy');
    this.startCheer(id === LANES5_ID ? t('gameplay.buyLanes') : BUY_CHEER[item.kind](), item.name, false);
    bus.emit('buy', { id });
    this.persist();
    return true;
  }

  toggleDeco(decoId: string): void {
    this.audio.unlock();
    const d = decoById(decoId);
    if (!d || !this.unlocked(shopId('deco', d.id))) return;
    if (this.save.deco[d.slot] === d.id) delete this.save.deco[d.slot];
    else this.save.deco[d.slot] = d.id;
    this.audio.fx('shop_equip');
    this.persist();
  }
}
