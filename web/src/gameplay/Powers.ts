/**
 * Power-ups: shield bubble (absorbs one obstacle), grow (giant, bounces obstacles away), turbo pads
 * (speed boost) and ramps (a jump over obstacles). Items are spawned in afterRow(); the effects live
 * in plain fields that HeroLayer / FxLayer / the HUD read.
 *
 * speedMul convention: several features multiply Race.speedMul and nobody resets it per frame, so
 * every feature keeps the factor it applied last and swaps it: mul = mul / old * new.
 */

import { HERO_SC, MIN_SPEED, ROW_GAP, SPRITE_GROUND, STAR_LIFT } from '../config/constants';
import { bus } from '../core/bus';
import { damp, pickOne, randf, randRange, TAU } from '../core/math';
import type { RaceFeature } from './feature';
import type { Race } from './Race';
import type { Obstacle, Pickup, PickupKind } from './types';

/** Effect durations in seconds (the HUD rings use them too). */
export const SHIELD_TIME = 12;
export const GROW_TIME = 6;
export const TURBO_TIME = 2.5;
const JUMP_TIME = 1.0;
const JUMP_HEIGHT = 120;
/** Hero scale gain while giant, and the road speed gain at full turbo. */
export const GROW_SCALE = 0.5;
const TURBO_GAIN = 0.6;

type PowerKind = 'shield' | 'grow' | 'turbo' | 'ramp';
const KINDS: readonly PowerKind[] = ['shield', 'grow', 'turbo', 'ramp'];
const WEIGHT: Record<PowerKind, number> = { shield: 0.3, grow: 0.26, turbo: 0.24, ramp: 0.2 };

const RAINBOW = [0xff5a6e, 0xffb23f, 0xffe14a, 0x5fd66b, 0x4fb8ff, 0xb07aff];

export class Powers implements RaceFeature {
  /** Seconds left of each effect (0 = off). */
  shieldT = 0;
  growT = 0;
  turboT = 0;
  /** Jump height in units above the road (0 = on the ground). */
  air = 0;
  /** 0..1 eased: giant size, turbo strength (render + speed). */
  growK = 0;
  turboK = 0;
  /** Debug (?power=): '' normal, a kind or 'all' = spawn that power often. */
  debug = '';

  private jt = -1;
  private mulApplied = 1;
  private rows = 0;
  private nextAt = 12;
  private lastY = Infinity;
  private last: PowerKind | '' = '';
  private lastTrigger: Pickup | null = null;
  private puffCd = 0;
  /** Lane kept free of obstacles after a ramp (road range). */
  private resLane = -1;
  private resFrom = 0;
  private resTo = 0;
  private readonly mine = new WeakSet<Obstacle>();

  reset(race: Race): void {
    for (const k of ['shield', 'grow', 'turbo'] as const) {
      if (this[`${k}T`] > 0) bus.emit('power', { kind: k, on: false });
    }
    if (this.jt >= 0) bus.emit('power', { kind: 'jump', on: false });
    this.shieldT = this.growT = this.turboT = this.air = this.growK = this.turboK = 0;
    this.jt = -1;
    this.mulApplied = 1;
    this.rows = 0;
    this.lastY = Infinity;
    this.last = '';
    this.lastTrigger = null;
    this.resLane = -1;
    this.nextAt = this.interval(true);
    void race;
  }

  private interval(first = false): number {
    if (this.debug) return first ? 3 : 4 + Math.floor(randf() * 3);
    return first ? 10 + Math.floor(randf() * 8) : 20 + Math.floor(randf() * 11);
  }

  // --- spawning ---------------------------------------------------------------

  afterRow(race: Race, roadY: number, menuScroll: number): void {
    if (roadY < this.lastY) {
      // The road was refilled from scratch (new race / lane change).
      this.rows = 0;
      this.resLane = -1;
      this.nextAt = this.interval(true);
    }
    this.lastY = roadY;
    this.rows++;
    this.keepRampLaneClear(race, roadY);
    if (this.rows < this.nextAt) return;
    const lane = this.freeLane(race, roadY);
    if (lane < 0) return;
    const kind = this.pickKind();
    this.nextAt = this.rows + this.interval();
    this.last = kind;
    race.pickups.push({ kind: kind as PickupKind, lane, roadY, pull: 0 });
    if (kind === 'ramp') this.ramp(race, lane, roadY, menuScroll);
  }

  private pickKind(): PowerKind {
    if (this.debug && this.debug !== 'all' && (KINDS as readonly string[]).includes(this.debug)) return this.debug as PowerKind;
    let r = randf();
    const pool = KINDS.filter((k) => k !== this.last);
    let sum = 0;
    for (const k of pool) sum += WEIGHT[k];
    r *= sum;
    for (const k of pool) {
      r -= WEIGHT[k];
      if (r <= 0) return k;
    }
    return pickOne(pool);
  }

  /** A random lane with nothing around this row (-1 = none). */
  private freeLane(race: Race, roadY: number): number {
    const gap = ROW_GAP * 0.6;
    let pick = -1;
    let seen = 0;
    for (let lane = 0; lane < race.view.lanes; lane++) {
      let busy = false;
      for (const p of race.pickups) if (p.lane === lane && Math.abs(p.roadY - roadY) < gap) busy = true;
      for (const ob of race.obstacles) {
        if (Math.abs(ob.roadY - roadY) >= gap) continue;
        if (ob.lane === lane || ob.to === lane || (ob.mv && ob.mv !== 'pace')) busy = true;
      }
      if (busy) continue;
      seen++;
      if (randf() * seen < 1) pick = lane;
    }
    return pick;
  }

  /** A small arc of stars after the ramp and, sometimes, an obstacle to jump over. */
  private ramp(race: Race, lane: number, roadY: number, menuScroll: number): void {
    const dist = Math.max(race.speed, MIN_SPEED) * JUMP_TIME;
    this.resLane = lane;
    this.resFrom = roadY + 60;
    this.resTo = roadY + dist + ROW_GAP;
    const stars: readonly (readonly [number, number])[] = [[0.2, 12], [0.7, 26], [0.92, 10]];
    for (const [k, fall] of stars) race.pickups.push({ kind: 'star', lane, roadY: roadY + dist * k, pull: 0, fall });
    if (randf() < 0.65) {
      // Static obstacle only (a crosser standing still would look odd).
      for (let i = 0; i < 6; i++) {
        race.spawnObstacle(lane, lane, roadY + dist * 0.45, menuScroll);
        const ob = race.obstacles[race.obstacles.length - 1];
        if (!ob.mv) {
          this.mine.add(ob);
          return;
        }
        race.obstacles.pop();
      }
    }
  }

  /** Other rows must not drop obstacles into the lane the jump arc uses. */
  private keepRampLaneClear(race: Race, roadY: number): void {
    if (this.resLane < 0 || roadY < this.resFrom - ROW_GAP || roadY > this.resTo + ROW_GAP) return;
    const list = race.obstacles;
    let n = 0;
    for (const ob of list) {
      const inside = ob.roadY > this.resFrom && ob.roadY < this.resTo;
      const hits = ob.lane === this.resLane || (ob.mv === 'pace' && ob.to === this.resLane);
      if (inside && hits && !this.mine.has(ob)) continue;
      list[n++] = ob;
    }
    list.length = n;
  }

  // --- pickups ----------------------------------------------------------------

  pickup(race: Race, it: Pickup, x: number, y: number): boolean {
    switch (it.kind) {
      case 'shield':
        this.shieldT = SHIELD_TIME;
        bus.emit('power', { kind: 'shield', on: true });
        race.audio.fx('power_shield');
        this.sparkle(race, x, y);
        return true;
      case 'grow':
        if (this.growT <= 0) bus.emit('power', { kind: 'grow', on: true });
        this.growT = GROW_TIME;
        race.audio.fx('power_grow');
        race.shakeAmp = Math.max(race.shakeAmp, 3);
        this.sparkle(race, x, y);
        return true;
      case 'turbo':
        if (it === this.lastTrigger) return false;
        this.lastTrigger = it;
        if (this.turboT <= 0) bus.emit('power', { kind: 'turbo', on: true });
        this.turboT = TURBO_TIME;
        race.audio.fx('power_turbo');
        return false;
      case 'ramp':
        if (it === this.lastTrigger) return false;
        this.lastTrigger = it;
        if (this.jt < 0) {
          this.jt = 0;
          race.audio.fx('power_jump');
          bus.emit('power', { kind: 'jump', on: true });
        }
        return false;
      default:
        return false;
    }
  }

  private sparkle(race: Race, x: number, y: number): void {
    race.fx.burst(x, y, 16, (i) => RAINBOW[i % RAINBOW.length], [120, 280], [0.45, 0.8], [5, 10]);
  }

  // --- obstacle contact ---------------------------------------------------------

  guard(race: Race, ob: Obstacle): 'pass' | 'clear' | null {
    if (this.air > 10) return 'pass';
    if (this.growT > 0) {
      this.knock(race, ob, 520, 0.9);
      race.audio.fx('power_boing');
      race.shakeAmp = Math.max(race.shakeAmp, 4);
      return 'clear';
    }
    if (this.shieldT > 0) {
      this.shieldT = 0;
      bus.emit('power', { kind: 'shield', on: false });
      this.knock(race, ob, 260, 0.45);
      const v = race.view;
      const d = ob.roadY - race.road;
      this.sparkle(race, v.projX(race.obstacleX(ob), d), v.projY(d) - 30 * v.scaleAt(d));
      race.audio.fx('power_pop');
      return 'clear';
    }
    return null;
  }

  /** The obstacle sprite flies off (big: far and spinning; small: a quick pop). */
  private knock(race: Race, ob: Obstacle, speed: number, life: number): void {
    const v = race.view;
    const d = ob.roadY - race.road;
    const gx = v.projX(race.obstacleX(ob), d);
    const gy = v.projY(d);
    const dir = gx < race.heroX ? -1 : gx > race.heroX ? 1 : randf() < 0.5 ? -1 : 1;
    const fast = speed > 400;
    race.fx.fly(`ob:${ob.kind}`, gx, gy, dir * speed, fast ? -900 : -520, dir * randRange(5, 9), life, {
      cy: 24, bounce: 0.5, sc: v.scaleAt(d), floor: gy + 700, fv: 0, dsc: fast ? -0.5 : -2.4, face: ob.face < 0 ? -1 : 1,
    });
  }

  // --- per frame ----------------------------------------------------------------

  update(race: Race, dt: number): void {
    if (race.over) {
      this.shieldT = this.growT = this.turboT = 0;
    }
    if (this.shieldT > 0) {
      this.shieldT -= dt;
      if (this.shieldT <= 0) {
        this.shieldT = 0;
        bus.emit('power', { kind: 'shield', on: false });
      }
    }
    if (this.growT > 0) {
      this.growT -= dt;
      if (this.growT <= 0) {
        this.growT = 0;
        bus.emit('power', { kind: 'grow', on: false });
        race.audio.fx('power_shrink');
        race.shakeAmp = Math.max(race.shakeAmp, 2);
      } else this.grabStars(race);
    }
    this.growK = damp(this.growK, this.growT > 0 ? 1 : 0, this.growT > 0 ? 7 : 5, dt);
    if (this.growK < 0.002) this.growK = 0;

    if (this.turboT > 0) {
      this.turboT -= dt;
      if (this.turboT <= 0) {
        this.turboT = 0;
        bus.emit('power', { kind: 'turbo', on: false });
      }
    }
    this.turboK = damp(this.turboK, this.turboT > 0 ? 1 : 0, this.turboT > 0 ? 5 : 2.5, dt);
    if (this.turboK < 0.002) this.turboK = 0;
    const factor = 1 + TURBO_GAIN * this.turboK;
    race.speedMul = (race.speedMul / this.mulApplied) * factor;
    this.mulApplied = factor;
    if (this.turboK > 0.25) this.flames(race, dt);

    if (this.jt >= 0) {
      this.jt += dt;
      const u = this.jt / JUMP_TIME;
      if (u >= 1) this.land(race);
      else this.air = JUMP_HEIGHT * 4 * u * (1 - u);
    }
  }

  private land(race: Race): void {
    this.jt = -1;
    this.air = 0;
    bus.emit('power', { kind: 'jump', on: false });
    race.audio.fx('power_land');
    race.shakeAmp = Math.max(race.shakeAmp, 3);
    const gy = race.carY + SPRITE_GROUND * HERO_SC;
    race.fx.burst(race.heroX, gy, 10, (i) => (i % 2 === 0 ? 0xffffff : 0xf0d9b0), [60, 190], [0.3, 0.55], [5, 9]);
  }

  /** Giant: stars one lane aside are caught too. */
  private grabStars(race: Race): void {
    const v = race.view;
    const hx = race.heroX;
    const list = race.pickups;
    let n = 0;
    for (const it of list) {
      if (it.kind === 'star' && (it.fall ?? 0) <= 30) {
        const d = it.roadY - race.road;
        if (Math.abs(d) <= 52 && Math.abs(v.laneX(it.lane) - hx) < v.laneW * 1.1) {
          race.collect(v.projX(v.laneX(it.lane), d), v.projY(d) - STAR_LIFT * v.scaleAt(d), 1);
          continue;
        }
      }
      list[n++] = it;
    }
    list.length = n;
  }

  /** Warm puffs streaming back (down the screen) from under the hero. */
  private flames(race: Race, dt: number): void {
    this.puffCd -= dt;
    if (this.puffCd > 0) return;
    this.puffCd = 0.035;
    const gy = race.carY + SPRITE_GROUND * HERO_SC - 10;
    for (let i = 0; i < 2; i++) {
      const a = randf() * TAU;
      const life = randRange(0.25, 0.45);
      race.fx.pops.push({
        x: race.heroX + randRange(-34, 34), y: gy + randRange(-8, 8),
        vx: Math.cos(a) * 30, vy: randRange(140, 260), life, maxl: life,
        rad: randRange(5, 10), col: [0xffe14a, 0xffa23a, 0xff6a4a][i % 3], conf: false,
      });
    }
  }
}
