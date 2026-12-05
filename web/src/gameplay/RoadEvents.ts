/**
 * Road events: tunnels and a level crossing with a passing train (a hot-air balloon etc. may join later).
 *
 * Events are planned far ahead (in afterRow, out in the haze) and live in plain fields that
 * EventsLayer reads: `tunnel`, `cross`, `dark`. Positions are in race.road coordinates (the world
 * position is road + menuScroll; `ms` remembers the offset so decor can be matched).
 *
 *  - Tunnel: 1500..2500 units long in Mount / Canyon / Town (sometimes Forest). `dark` (0..1) follows
 *    the hero's position (smooth in and out) and the renderer dims the world grade by it.
 *  - Level crossing (Village / Farm / Meadow, sometimes): warning (bell, lights, barrier) -> a train
 *    crosses the road -> barrier lifts. While the train is on the road the hero's speed factor eases
 *    to 0 just before the crossing and back to 1 afterwards (never longer than ~4 s of waiting).
 *
 * speedMul convention (see Powers.ts): this feature owns `mulApplied` and swaps it in Race.speedMul
 * (mul = mul / old * new), so it combines multiplicatively with turbo. The factor never drops to 0
 * exactly (floor MUL_MIN) so the division stays safe.
 */

import { Biome } from '../config/biomes';
import { BIOME_LEN, EVENT_SLOTS, MIN_SPEED } from '../config/constants';
import { bus } from '../core/bus';
import { clamp, damp, randf, randInt, randRange, smoothstep } from '../core/math';
import type { RaceFeature } from './feature';
import type { Race } from './Race';

/** Tunnel interior height / half width margin and car art metrics (shared with the layer). */
export const TUNNEL_H = 520;
/** Train scale and geometry (flat units; art metrics from decor/railway.ts). */
export const TRAIN_SC = 1.5;
export const TRAIN_RANGE = 4300;
export const TRAIN_SPEED = 1300;
const LOCO_FRONT = 138;
const MID_OFF = 216;
const MID_STEP = 202;
const CABOOSE_STEP = 186;
const CABOOSE_HALF = 82;
/** Where the hero stops: road units before the crossing line. */
export const CROSS_STOP = 240;
/** Lights, bell and barrier start at most this far ahead. */
const WARN_MAX = 2600;
const WARN_ETA = 5;
/** The train sets off when the hero is this many seconds from the stop point. */
const START_ETA = 2.4;
/** Brake distance: the speed factor is (gap to the stop point) / BRAKE_DIST. */
const BRAKE_DIST = 800;
const MUL_MIN = 0.001;
const MAX_WAIT = 4.2;
const MID_KEYS = ['train_coach', 'train_wagon', 'train_tank'] as const;

export interface Tunnel {
  s: number;
  e: number;
  /** 0 mountain rock, 1 canyon, 2 brick (town), 3 green hill. */
  style: number;
}

export interface Crossing {
  /** Crossing line (road coords). */
  x: number;
  dir: 1 | -1;
  /** 0 idle, 1 warning (lights + barrier), 2 train passing, 3 barrier lifting, 4 finished. */
  state: 0 | 1 | 2 | 3 | 4;
  /** Seconds since the train set off. */
  t: number;
  /** Barrier arms: 0 up .. 1 down. */
  arm: number;
  keys: string[];
  tints: number[];
  /** Car origins behind the loco, in art units (before TRAIN_SC). */
  offs: number[];
  front: number;
  back: number;
  /** Time (s since set off) when the whole train has left the road. */
  tClear: number;
  bellT: number;
  chugT: number;
  waitT: number;
}

export class RoadEvents implements RaceFeature {
  tunnel: Tunnel | null = null;
  cross: Crossing | null = null;
  /** 0..1 how dark the hero's surroundings are (tunnel); the renderer dims the grade by it. */
  dark = 0;
  /** True while the hero is inside the tunnel. */
  inTunnel = false;
  /** menuScroll of the last spawned row (world position = road + ms). */
  ms = 0;
  /** Debug: force this kind ('tunnel' | 'train') soon after the start and then often. */
  force: '' | 'tunnel' | 'train' = '';
  /** Debug: minimum distance ahead of the hero where an event may appear (screenshots use ?eventd=). */
  minAhead = 3500;

  private unHonk: (() => void) | null = null;
  private mulApplied = 1;
  private cmul = 1;
  private echoT = -1;
  private nextForce = 0;
  private planK = -1;
  private plan: { kind: 'tunnel' | 'train'; pos: number } | null = null;

  reset(race: Race): void {
    this.tunnel = null;
    this.cross = null;
    this.dark = 0;
    this.inTunnel = false;
    this.mulApplied = 1;
    this.cmul = 1;
    this.echoT = -1;
    this.nextForce = 0;
    this.planK = -1;
    this.plan = null;
    if (!this.unHonk) {
      this.unHonk = bus.on('honk', () => {
        if (this.inTunnel) this.echoT = 0.28;
      });
    }
  }

  /** True if decor standing at world position w should be hidden (inside a tunnel, near the rails). */
  hidesDecor(w: number): boolean {
    const r = w - this.ms;
    const t = this.tunnel;
    if (t && r > t.s - 80 && r < t.e + 80) return true;
    const c = this.cross;
    return !!c && c.state < 4 && Math.abs(r - c.x) < 280;
  }

  // --- planning -----------------------------------------------------------------

  afterRow(race: Race, roadY: number, menuScroll: number): void {
    this.ms = menuScroll;
    this.purge(race);
    if (roadY - race.road < this.minAhead) return;
    // «Подорож»: the final approach to the destination stays calm (no tunnel or crossing there).
    if (race.stopAt !== null && roadY > race.stopAt - 7000) return;
    if (this.force) {
      if (roadY >= this.nextForce) this.spawn(race, this.force, roadY, true);
      return;
    }
    const k = Math.floor(((roadY + menuScroll) / BIOME_LEN) * EVENT_SLOTS);
    if (k !== this.planK) {
      this.planK = k;
      this.plan = this.makePlan(race, k, menuScroll);
    }
    const p = this.plan;
    if (p && roadY >= p.pos && this.spawn(race, p.kind, roadY, false)) this.plan = null;
    else if (p && roadY >= p.pos + 2000) this.plan = null;
  }

  private makePlan(race: Race, k: number, ms: number): { kind: 'tunnel' | 'train'; pos: number } | null {
    const b = race.world.segBiome(Math.floor(k / EVENT_SLOTS));
    let kind: 'tunnel' | 'train' | null = null;
    if (b === Biome.Mount || b === Biome.Canyon || b === Biome.Town) kind = randf() < 0.85 ? 'tunnel' : null;
    else if (b === Biome.Forest) kind = randf() < 0.4 ? 'tunnel' : null;
    else if (b === Biome.Village || b === Biome.Farm || b === Biome.Meadow) kind = randf() < 0.6 ? 'train' : null;
    if (!kind) return null;
    return { kind, pos: ((k + randRange(0.15, 0.6)) * BIOME_LEN) / EVENT_SLOTS - ms };
  }

  /** Creates the event at roadY. Returns false if it does not fit (then the plan is dropped or retried). */
  private spawn(race: Race, kind: 'tunnel' | 'train', roadY: number, forced: boolean): boolean {
    const ms = this.ms;
    const world = race.world;
    if (kind === 'tunnel') {
      const len = randRange(1500, 2500);
      const biome = world.biomeAt(roadY + ms);
      if (!forced && world.biomeAt(roadY + len + 300 + ms) !== biome) return true;
      if (this.tunnel && this.tunnel.e > roadY - 800) return forced ? false : true;
      const style = biome === Biome.Mount ? 0 : biome === Biome.Canyon ? 1 : biome === Biome.Town ? 2 : biome === Biome.Forest ? 3 : 0;
      this.tunnel = { s: roadY, e: roadY + len, style };
      if (forced) this.nextForce = roadY + len + 3500;
      return true;
    }
    if (!forced && world.nearRiver(roadY + ms, 700)) return false;
    if (this.cross && this.cross.state < 4 && this.cross.x > roadY - 1500) return forced ? false : true;
    const keys: string[] = ['train_loco'];
    const tints: number[] = [randInt(0, 4)];
    const offs: number[] = [0];
    const n = randInt(3, 4);
    for (let i = 0; i < n; i++) {
      keys.push(MID_KEYS[randInt(0, MID_KEYS.length - 1)]);
      tints.push(randInt(0, 4));
      offs.push(i === 0 ? MID_OFF : offs[i] + MID_STEP);
    }
    keys.push('train_caboose');
    tints.push(0);
    offs.push(offs[offs.length - 1] + CABOOSE_STEP);
    const back = (offs[offs.length - 1] + CABOOSE_HALF) * TRAIN_SC;
    const front = LOCO_FRONT * TRAIN_SC;
    const half = race.view.laneW * race.view.lanes * 0.5 + 24 + 120;
    this.cross = {
      x: roadY, dir: randf() < 0.5 ? 1 : -1, state: 0, t: 0, arm: 0, keys, tints, offs, front, back,
      tClear: (TRAIN_RANGE + half + back) / TRAIN_SPEED, bellT: 0, chugT: 0, waitT: 0,
    };
    if (forced) this.nextForce = roadY + 4500;
    return true;
  }

  /** No obstacles inside tunnels and none around the crossing; no stars on the rails. */
  private purge(race: Race): void {
    const t = this.tunnel;
    const c = this.cross;
    if (!t && !c) return;
    const obs = race.obstacles;
    let n = 0;
    for (const o of obs) {
      const y = o.roadY;
      if ((t && y > t.s - 120 && y < t.e + 120) || (c && Math.abs(y - c.x) < 200)) continue;
      obs[n++] = o;
    }
    obs.length = n;
    if (c) {
      const pk = race.pickups;
      n = 0;
      for (const p of pk) {
        if (Math.abs(p.roadY - c.x) < 90) continue;
        pk[n++] = p;
      }
      pk.length = n;
    }
  }

  // --- per frame ------------------------------------------------------------------

  update(race: Race, dt: number): void {
    const road = race.road;

    const t = this.tunnel;
    if (t) {
      const inside = road >= t.s && road <= t.e;
      if (inside !== this.inTunnel) {
        this.inTunnel = inside;
        bus.emit('roadEvent', { kind: 'tunnel', on: inside });
        race.audio.fx('event_tunnel', { rate: inside ? 1 : 1.2 });
      }
      this.dark = smoothstep(t.s - 60, t.s + 260, road) * (1 - smoothstep(t.e - 300, t.e + 120, road));
      if (road > t.e + 900) this.tunnel = null;
    } else {
      this.dark = 0;
      this.inTunnel = false;
    }
    if (this.echoT >= 0) {
      this.echoT -= dt;
      if (this.echoT < 0) race.audio.fx('event_echo', { own: true });
    }

    let target = 1;
    const c = this.cross;
    if (c) target = this.stepCross(race, c, dt);
    this.cmul = target < this.cmul ? damp(this.cmul, target, 4, dt) : damp(this.cmul, target, 2.2, dt);
    // Close to the stop line the factor may never lag behind the distance-based target.
    if (c && c.x - race.road - CROSS_STOP < 120 && target < this.cmul) this.cmul = target;
    const factor = Math.max(MUL_MIN, race.over ? 1 : this.cmul);
    race.speedMul = (race.speedMul / this.mulApplied) * factor;
    this.mulApplied = factor;
  }

  /** Runs the crossing; returns the speed factor the hero should have. */
  private stepCross(race: Race, c: Crossing, dt: number): number {
    const g = c.x - race.road;
    const stopGap = g - CROSS_STOP;
    const v = Math.max(MIN_SPEED, race.speed * race.speedMul);
    const audio = race.audio;
    if (c.state === 4) {
      if (g < -900) this.cross = null;
      return 1;
    }
    if (c.state === 0 && g < -200) {
      // Never seen (e.g. the road was refilled): drop it silently.
      this.cross = null;
      return 1;
    }
    if (c.state === 0 && g <= Math.min(WARN_MAX, CROSS_STOP + v * WARN_ETA)) {
      c.state = 1;
      bus.emit('roadEvent', { kind: 'train', on: true });
      audio.fx('event_train_horn');
    }
    let blocked = false;
    if (c.state >= 1 && c.state <= 3) {
      c.bellT -= dt;
      if (c.bellT <= 0 && c.state < 3) {
        c.bellT = 1.05;
        audio.fx('event_bell');
      }
    }
    if (c.state === 1) {
      c.arm = Math.min(1, c.arm + dt * 1.4);
      if (stopGap <= v * START_ETA) {
        c.state = 2;
        c.t = 0;
        c.chugT = 0;
        audio.fx('event_train_horn', { rate: 1.08 });
      }
    } else if (c.state === 2) {
      c.t += dt;
      c.chugT -= dt;
      if (c.chugT <= 0 && c.t < c.tClear - 1) {
        c.chugT = 0.5;
        audio.fx('event_train_chug', { detune: 0.04 });
      }
      blocked = true;
      if (c.t >= c.tClear) c.state = 3;
    } else if (c.state === 3) {
      c.arm = Math.max(0, c.arm - dt * 1.3);
      blocked = c.arm > 0.4;
      if (c.arm <= 0) {
        c.state = 4;
        bus.emit('roadEvent', { kind: 'train', on: false });
      }
    }
    if (!blocked) {
      c.waitT = 0;
      return 1;
    }
    if (this.cmul < 0.06) {
      c.waitT += dt;
      if (c.waitT > MAX_WAIT && c.state === 2) {
        c.state = 3;
        c.t = c.tClear;
      }
    }
    return clamp(stopGap / BRAKE_DIST, 0, 1);
  }

  /** Flat x (relative to the road centre) of the loco origin. */
  trainX(c: Crossing): number {
    return c.dir * (-TRAIN_RANGE + TRAIN_SPEED * c.t);
  }
}
