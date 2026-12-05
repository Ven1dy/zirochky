/**
 * The race: lanes and steering, speed, rows of stars and obstacles spawned ahead, pickups,
 * collisions, score, lives («На рекорд» only) and milestones (cheers, season changes).
 * In «Легка» there is no game over: bumps only wobble.
 */

import type { GameAudio } from '../audio/types';
import { OB_MODE, OB_RATE, OB_SETS, OB_SOFT, type ObstacleKind } from '../config/biomes';
import {
  ACCEL, BRAKE, COAST, MAGNET_TIME, MAX_SPEED, MIN_SPEED, OB_HEDGE_ROLL, OB_PAUSE, OB_VERGE, OB_WALK,
  LIFE_CD, MAX_LIVES, ROW_GAP, SPEED, STAR_CHEER_STEP, STAR_CHEERS, STAR_LIFT, STARS_PER_SEASON, VIEW_DIST,
} from '../config/constants';
import { TRIP_DECEL } from '../config/trips';
import { THEMES } from '../config/themes';
import { bus } from '../core/bus';
import { t } from '../i18n';
import { hsv } from '../core/color';
import { clamp, damp, pickOne, randf, randRange, shuffle, smoothstep } from '../core/math';
import type { View } from '../world/View';
import type { WorldState } from '../world/WorldState';
import type { Effects } from './Effects';
import type { RaceFeature } from './feature';
import { Patterns } from './Patterns';
import { Powers } from './Powers';
import { RoadEvents } from './RoadEvents';
import { StickerSpawner } from './Stickers';
import { reactObstacle } from './Obstacles';
import type { Obstacle, Pickup } from './types';

export interface RaceHooks {
  cheer(title: string, sub: string): void;
  /** A star was collected (all-time counter). */
  stars(amount: number): void;
  /** «На рекорд»: the last life is gone, the race is over. */
  lost(): void;
}

/**
 * The cheer milestone crossed going from `prev` to `score` stars (see STAR_CHEERS), or 0.
 * The word grows with it: Молодець → Клас → Супер → Чудово → Ура.
 */
function starCheer(prev: number, score: number): { n: number; word: `cheer${1 | 2 | 3 | 4 | 5}` } | null {
  let n = STAR_CHEERS.find((m) => prev < m && score >= m) ?? 0;
  const last = STAR_CHEERS[STAR_CHEERS.length - 1];
  if (!n && score > last) {
    const k = Math.floor(score / STAR_CHEER_STEP) * STAR_CHEER_STEP;
    if (k > prev && k > last) n = k;
  }
  if (!n) return null;
  const word = n < 50 ? 'cheer1' : n < 100 ? 'cheer5' : n < 150 ? 'cheer2' : n < 500 ? 'cheer4' : 'cheer3';
  return { n, word };
}
const SNOW_SWAP: readonly ObstacleKind[] = ['puddle', 'molehill', 'leaves', 'ring'];

export class Race {
  lane = 1;
  carX = 0;
  /** Sideways nudge when steering into the road edge. */
  edge = 0;
  road = 0;
  speed = MIN_SPEED;
  gas: -1 | 0 | 1 = 0;
  score = 0;
  scorePop = 0;
  hurtCd = 0;
  /** «На рекорд» (lives matter) instead of «Легка». Set by Game. */
  normal = false;
  lives = MAX_LIVES;
  /** Invulnerability left after losing a life. */
  lifeCd = 0;
  /** Increases every time a life is lost. */
  hurtId = 0;
  /** Out of lives: the car rolls to a stop, no input, no collisions. */
  over = false;
  /** «Подорож»: road position of the finish line; the hero brakes to stop exactly there (null = endless). */
  stopAt: number | null = null;
  /** The current hit costs a life (its 'hurt' sound replaces the thud). */
  private lifeHit = false;
  wobble = 0;
  wobbleT = 0;
  shakeAmp = 0;
  shakeT = 0;
  magnetT = 0;
  /** Seconds raced (aura animation). */
  shown = 0;

  readonly pickups: Pickup[] = [];
  readonly obstacles: Obstacle[] = [];

  // Feature plug-ins (see feature.ts). Order matters for guard(): the first non-null answer wins.
  readonly patterns = new Patterns();
  readonly stickers = new StickerSpawner();
  readonly powers = new Powers();
  readonly events = new RoadEvents();
  readonly features: RaceFeature[] = [this.patterns, this.stickers, this.powers, this.events];
  /** Extra speed multiplier set by features each frame (turbo, train crossing slow-down...). 1 = none. */
  speedMul = 1;

  private moveCd = 0;
  private nextRow = 0;
  /** Rows spawned this race (the first few stay obstacle-free). */
  rowIndex = 0;
  private rowsSinceRainbow = 0;
  private obLast: ObstacleKind | '' = '';
  /** Queued tap steering (-1 / 1). */
  tapDir = 0;
  /** On-screen pedal held. */
  holdGas: -1 | 0 | 1 = 0;

  constructor(
    readonly view: View,
    readonly world: WorldState,
    readonly fx: Effects,
    readonly audio: GameAudio,
    private readonly hooks: RaceHooks,
  ) {}

  get carY(): number {
    return this.view.carY;
  }

  /** Hero's on-screen x (incl. the edge nudge). */
  get heroX(): number {
    return this.carX + this.edge;
  }

  speed01(): number {
    return clamp((this.speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED), 0, 1);
  }

  /** A fresh race: stars back to zero, cruising speed, no magnet or wobble left over. */
  reset(): void {
    this.score = 0;
    this.scorePop = 0;
    this.speed = MIN_SPEED;
    this.gas = 0;
    this.magnetT = 0;
    this.hurtCd = 0;
    this.lives = MAX_LIVES;
    this.lifeCd = 0;
    this.hurtId = 0;
    this.over = false;
    this.wobble = 0;
    this.shakeAmp = 0;
    this.edge = 0;
    this.tapDir = 0;
    this.obLast = '';
    this.speedMul = 1;
    for (const f of this.features) f.reset?.(this);
  }

  /** Puts the hero in the middle lane and fills the road ahead with fresh rows. */
  begin(menuScroll = 0): void {
    this.lane = Math.floor(this.view.lanes * 0.5);
    this.carX = this.view.laneX(this.lane);
    this.prefill(menuScroll);
  }

  /** menuScroll offsets the world position (w = road + menuScroll) so rows match the visible biome. */
  prefill(menuScroll = 0): void {
    this.pickups.length = 0;
    this.obstacles.length = 0;
    this.rowIndex = 0;
    this.rowsSinceRainbow = 0;
    this.nextRow = this.road + 460;
    while (this.nextRow - this.road < VIEW_DIST) {
      this.spawnRow(this.nextRow, menuScroll);
      this.nextRow += ROW_GAP;
    }
  }

  /** Lane count changed: re-centre the hero (and refill the road if racing). */
  relane(refill: boolean, menuScroll = 0): void {
    this.lane = Math.floor(this.view.lanes * 0.5);
    this.carX = this.view.laneX(this.lane);
    if (refill) this.prefill(menuScroll);
  }

  // --- per frame --------------------------------------------------------------

  update(dt: number, steer: -1 | 0 | 1, pedal: -1 | 0 | 1, menuScroll: number): void {
    if (this.over) {
      steer = 0;
      pedal = -1;
      this.tapDir = 0;
    }
    this.steer(dt, steer);
    this.carX = damp(this.carX, this.view.laneX(this.lane), 14, dt);
    this.edge = damp(this.edge, 0, 10, dt);
    this.throttle(dt, pedal);
    this.road += this.roadSpeed * dt;
    this.shown += dt;
    this.scorePop = Math.max(0, this.scorePop - dt * 2.4);
    this.hurtCd = Math.max(0, this.hurtCd - dt);
    this.lifeCd = Math.max(0, this.lifeCd - dt);
    this.wobble = Math.max(0, this.wobble - dt * 1.5);
    this.wobbleT += dt * 28;
    this.shakeAmp = Math.max(0, this.shakeAmp - dt * 22);
    this.shakeT += dt * 46;
    this.magnetT = Math.max(0, this.magnetT - dt);

    while (this.nextRow - this.road < VIEW_DIST) {
      this.spawnRow(this.nextRow, menuScroll);
      this.nextRow += ROW_GAP;
    }

    const hx = this.heroX;
    // Pickups.
    let n = 0;
    for (const it of this.pickups) {
      const d = it.roadY - this.road;
      if (d < -220) continue;
      if (this.over) {
        this.pickups[n++] = it;
        continue;
      }
      // Star rain: still up in the air, can't be caught yet.
      if ((it.fall ?? 0) > 30) {
        this.pickups[n++] = it;
        continue;
      }
      if (it.kind === 'star' && this.magnetT > 0 && d < 330 && d > -30) {
        it.pull = Math.min(1, it.pull + dt * 2.6);
        if (it.pull >= 1) {
          this.collect(hx, this.carY - 40, 1);
          continue;
        }
      }
      if (Math.abs(d) <= 52 && Math.abs(this.view.laneX(it.lane) - hx) < this.view.laneW * 0.46) {
        const s = this.view.scaleAt(d);
        const ax = this.view.projX(this.view.laneX(it.lane), d);
        const ay = this.view.projY(d) - STAR_LIFT * s;
        if (it.kind === 'star') this.collect(ax, ay, 1);
        else if (it.kind === 'rainbow') this.collectRainbow(ax, ay);
        else if (!this.features.some((f) => f.pickup?.(this, it, ax, ay))) {
          // Nobody took it: leave it on the road.
          this.pickups[n++] = it;
        }
        continue;
      }
      this.pickups[n++] = it;
    }
    this.pickups.length = n;

    // Obstacles.
    n = 0;
    for (const ob of this.obstacles) {
      const d = ob.roadY - this.road;
      if (d < -220) continue;
      if (d > 2000) this.seasonFix(ob, menuScroll);
      if (ob.mv) this.moveObstacle(ob, dt, d);
      if (!this.over && Math.abs(d) <= 52 && this.obstacleHits(ob, hx) && this.contact(ob)) continue;
      this.obstacles[n++] = ob;
    }
    this.obstacles.length = n;

    for (const f of this.features) f.update?.(this, dt);
  }

  private steer(dt: number, held: -1 | 0 | 1): void {
    this.moveCd = Math.max(0, this.moveCd - dt);
    let dir = 0;
    if (this.tapDir !== 0) {
      dir = this.tapDir;
      this.tapDir = 0;
    } else if (this.moveCd > 0) return;
    else dir = held;
    if (dir === 0) return;
    const nxt = this.lane + dir;
    if (nxt < 0 || nxt >= this.view.lanes) {
      this.edge = dir * 16;
      this.shakeAmp = Math.max(this.shakeAmp, 3);
      this.moveCd = 0.16;
      bus.emit('steer', { dir, bump: true });
      return;
    }
    this.lane = nxt;
    this.moveCd = 0.17;
    this.audio.play('swish');
    bus.emit('steer', { dir, bump: false });
  }

  /** Gas: speed up (gentler near the top). Nothing: roll down to cruising. Brake: slow down harder. */
  private throttle(dt: number, key: -1 | 0 | 1): void {
    if (this.over) {
      // Rolls to a stop (below MIN_SPEED), smoothly; the brake never pushes it backwards.
      this.gas = -1;
      this.speed = damp(this.speed, 0, 2.4, dt);
      return;
    }
    this.gas = key !== 0 ? key : this.holdGas;
    if (this.gas > 0) this.speed += ACCEL * dt * (1 - (0.6 * (this.speed - MIN_SPEED)) / (MAX_SPEED - MIN_SPEED));
    else if (this.gas < 0) this.speed -= BRAKE * dt;
    else this.speed -= COAST * dt;
    this.speed = clamp(this.speed, MIN_SPEED, MAX_SPEED);
    if (this.stopAt !== null) {
      // «Подорож»: glide to a halt exactly at the finish (constant deceleration), whatever the pedal does.
      const cap = Math.sqrt(2 * TRIP_DECEL * Math.max(0, this.stopAt - this.road)) / Math.max(0.3, this.speedMul) + 2;
      if (cap < this.speed) this.speed = cap;
    }
  }

  /** Road speed this frame: the pedal speed times feature multipliers (turbo, crossing...). */
  get roadSpeed(): number {
    return this.speed * this.speedMul;
  }

  /** A new contact with an obstacle; in «На рекорд» it costs a life unless still invulnerable. Returns true if the obstacle goes away. */
  private contact(ob: Obstacle): boolean {
    for (const f of this.features) {
      const g = f.guard?.(this, ob) ?? null;
      if (g === 'pass') return false;
      if (g === 'clear') return true;
    }
    bus.emit('hit', { kind: ob.kind });
    const cost = this.normal && this.lifeCd <= 0;
    this.lifeHit = cost;
    const gone = reactObstacle(this, ob);
    this.lifeHit = false;
    if (cost) {
      this.lifeCd = LIFE_CD;
      this.hurtId++;
      this.lives = Math.max(0, this.lives - 1);
      this.audio.play('hurt');
      bus.emit('hurt', { lives: this.lives });
      if (this.lives <= 0) {
        this.over = true;
        this.hooks.lost();
      }
    }
    return gone;
  }

  /** Animation speed factor for hero sprites. */
  get pace(): number {
    // Wheels stop turning at a level crossing (speedMul < 1); turbo does not speed them up further.
    return (this.speed * Math.min(1, this.speedMul)) / SPEED;
  }

  // --- rows -------------------------------------------------------------------

  private spawnRow(roadY: number, menuScroll = 0): void {
    if (!this.patterns.row(this, roadY, menuScroll)) this.defaultRow(roadY, menuScroll);
    for (const f of this.features) f.afterRow?.(this, roadY, menuScroll);
  }

  /** A classic row: one star (or rainbow), maybe obstacles in two star-free lanes, maybe spare stars. */
  defaultRow(roadY: number, menuScroll = 0): void {
    const lanes = this.view.lanes;
    const allowCone = this.rowIndex >= 2 && roadY > 1860;
    this.rowIndex++;
    this.rowsSinceRainbow++;
    const order = shuffle(Array.from({ length: lanes }, (_, i) => i));
    let first: Pickup['kind'] = 'star';
    if (this.rowIndex > 6 && this.rowsSinceRainbow >= 9 && randf() < 0.3) {
      first = 'rainbow';
      this.rowsSinceRainbow = 0;
    }
    this.pickups.push({ kind: first, lane: order[0], roadY, pull: 0 });
    // Each obstacle takes two star-free lanes. 3 lanes: max one obstacle; 5 lanes: up to two.
    let obs = 0;
    if (allowCone && randf() < (lanes <= 3 ? 0.4 : 0.55)) obs = lanes >= 5 && randf() < 0.4 ? 2 : 1;
    for (let j = 0; j < obs; j++) this.spawnObstacle(order[1 + 2 * j], order[2 + 2 * j], roadY + 36, menuScroll);
    const spare = order.slice(1 + 2 * obs);
    if (spare.length > 0 && randf() < 0.7) {
      this.pickups.push({ kind: 'star', lane: spare[0], roadY, pull: 0 });
      if (lanes >= 5 && spare.length > 1 && randf() < 0.35) this.pickups.push({ kind: 'star', lane: spare[1], roadY, pull: 0 });
    }
  }

  private pickObstacle(w: number): ObstacleKind {
    const bi = this.world.biomeAt(w);
    const pool = OB_SETS[bi];
    let k = pickOne(pool);
    if (k === this.obLast) k = pickOne(pool);
    const se = this.world.season;
    if (se === 'winter' && SNOW_SWAP.includes(k)) k = 'snowman';
    else if (se === 'autumn' && (k === 'molehill' || k === 'ball' || k === 'log') && randf() < 0.4) k = 'leaves';
    else if (se === 'spring' && (bi === 0 || bi === 4 || bi === 5) && randf() < 0.25) k = 'puddle';
    else if (se !== 'winter' && k !== 'puddle' && randf() < this.world.weather.puddleBoost() * 0.35) k = 'puddle';
    this.obLast = k;
    return k;
  }

  /** Rows spawn far ahead, so swap summer things for snowmen in winter (and back) while still in the haze. */
  private seasonFix(ob: Obstacle, menuScroll: number): void {
    const snow = this.world.winter;
    if (snow && SNOW_SWAP.includes(ob.kind)) ob.kind = 'snowman';
    else if (!snow && ob.kind === 'snowman') {
      const pool = OB_SETS[this.world.biomeAt(ob.roadY + menuScroll)];
      for (let j = 0; j < pool.length; j++) {
        const c = pool[(j + Math.floor(ob.sd * 7)) % pool.length];
        if (!OB_MODE[c]) {
          ob.kind = c;
          ob.mv = null;
          return;
        }
      }
    }
  }

  /** Obstacle walking/standing between lanes a and b (b = the lane a pacer ambles to). */
  spawnObstacle(a: number, b: number, ry: number, menuScroll: number): void {
    const kind = this.pickObstacle(ry + menuScroll);
    const ob: Obstacle = {
      kind, lane: a, to: b, roadY: ry, sd: randf(), lx: a, face: Math.sign(b - a) || 1, mv: null,
      t: 0, dir: 1, x0: a, rate: 1, frac: 0.5, go: false, walking: false, hit: false,
    };
    let mode = OB_MODE[kind] ?? null;
    if (kind === 'hedgehog' && randf() < OB_HEDGE_ROLL) mode = 'roll';
    if (mode === 'pace') {
      ob.mv = mode;
      ob.t = randf() * 8;
    } else if (mode) {
      const dir = randf() < 0.5 ? -1 : 1;
      ob.mv = mode;
      ob.dir = dir;
      ob.x0 = dir > 0 ? -OB_VERGE : this.view.lanes - 1 + OB_VERGE;
      ob.lx = ob.x0;
      ob.face = dir;
      ob.rate = (OB_RATE[kind] ?? 1) * randRange(0.85, 1.15);
      ob.frac = randRange(0.3, 0.7);
      if (mode === 'bounce') ob.t = (randf() * 2 * (this.view.lanes - 1 + 2 * OB_VERGE)) / ob.rate;
    }
    this.obstacles.push(ob);
  }

  private moveObstacle(ob: Obstacle, dt: number, d: number): void {
    if (ob.mv === 'pace') {
      ob.t += dt;
      const sg = Math.sign(ob.to - ob.lane);
      const walk = OB_WALK * Math.abs(ob.to - ob.lane);
      const u = ob.t % (2 * (walk + OB_PAUSE));
      let k = 0;
      let moving = true;
      if (u < OB_PAUSE) {
        moving = false;
        ob.face = sg;
      } else if (u < OB_PAUSE + walk) {
        k = smoothstep(0, 1, (u - OB_PAUSE) / walk);
        ob.face = sg;
      } else if (u < 2 * OB_PAUSE + walk) {
        k = 1;
        moving = false;
        ob.face = -sg;
      } else {
        k = 1 - smoothstep(0, 1, (u - 2 * OB_PAUSE - walk) / walk);
        ob.face = -sg;
      }
      ob.lx = ob.lane + (ob.to - ob.lane) * k;
      ob.walking = moving;
      return;
    }
    const span = this.view.lanes - 1 + 2 * OB_VERGE;
    if (ob.mv === 'bounce') {
      ob.t += dt;
      const u = (ob.t * ob.rate) % (2 * span);
      ob.lx = ob.x0 + ob.dir * (u < span ? u : 2 * span - u);
      ob.face = u < span ? ob.dir : -ob.dir;
      ob.walking = true;
      return;
    }
    // Crossers / rollers: wait on the verge, set off so they are `frac` of the way over when the hero arrives.
    if (!ob.go) {
      ob.walking = false;
      ob.face = ob.dir;
      if (d / Math.max(this.speed, 1) <= (span / ob.rate) * ob.frac) ob.go = true;
      return;
    }
    ob.t += dt;
    const dist = Math.min(ob.rate * ob.t, span + 1.2);
    ob.lx = ob.x0 + ob.dir * dist;
    ob.walking = dist < span + 1.2;
  }

  obstacleX(ob: Obstacle): number {
    return this.view.laneX(ob.lx);
  }

  private obstacleHits(ob: Obstacle, hx: number): boolean {
    if (ob.hit) return false;
    if (this.hurtCd > 0 && !OB_SOFT.includes(ob.kind)) return false;
    const w = ob.kind === 'puddle' || ob.kind === 'ducks' ? 0.34 : 0.3;
    return Math.abs(this.obstacleX(ob) - hx) < this.view.laneW * w;
  }

  // --- scoring ----------------------------------------------------------------

  collect(x: number, y: number, amount: number): void {
    const prev = this.score;
    this.score += amount;
    this.scorePop = 1;
    this.hooks.stars(amount);
    bus.emit('collect', { amount, x, y });
    this.fx.float(x, y - 36, `+${amount}`);
    this.milestones(prev);
    this.fx.burst(x, y, 12, (i) => (i % 2 === 0 ? 0xffe14a : 0xffffff), [90, 230], [0.35, 0.65], [4, 9]);
    this.audio.play('collect');
  }

  private collectRainbow(x: number, y: number): void {
    this.magnetT = MAGNET_TIME;
    this.fx.burst(x, y, 18, (i) => hsv(i / 18, 0.7, 1), [140, 300], [0.5, 0.9], [5, 10]);
    this.audio.play('rainbow');
    bus.emit('power', { kind: 'rainbow', on: true });
    this.collect(x, y, 3);
  }

  private milestones(prev: number): void {
    const tier = (n: number) => Math.floor(n / STARS_PER_SEASON);
    if (tier(this.score) > tier(prev)) this.world.setSeason(tier(this.score) % THEMES.length);
    const c = starCheer(prev, this.score);
    if (c) this.hooks.cheer(t(`gameplay.${c.word}`), t('gameplay.starsCheer', { n: c.n }));
  }

  /** quiet: the obstacle plays its own sound (animals) instead of the thud. */
  bump(quiet = false): void {
    this.hurtCd = 0.55;
    this.wobble = 1;
    this.shakeAmp = 9;
    this.fx.burst(this.carX, this.carY, 8, () => 0xffb15a, [40, 120], [0.25, 0.45], [4, 7]);
    if (!quiet && !this.lifeHit) this.audio.play('bump');
  }

  slow(f: number): void {
    this.speed = Math.max(MIN_SPEED, this.speed * f);
  }
}
