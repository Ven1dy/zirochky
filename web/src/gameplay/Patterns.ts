/**
 * Star patterns: instead of plain rows the stars sometimes come as a heart, an arc, a zigzag snake,
 * stairs, a ring or a big star laid over several row slots; rarely a cloud drops a star rain.
 * Owns the row generation (see Race.spawnRow). Collecting a (large enough) part of a pattern
 * gives a small celebration + bonus stars.
 */

import { bus } from '../core/bus';
import { clamp, pickOne, randf, randRange } from '../core/math';
import { ROW_GAP } from '../config/constants';
import { t } from '../i18n';
import type { RaceFeature } from './feature';
import type { Race } from './Race';
import type { Pickup } from './types';

export type PatternKind = 'heart' | 'arc' | 'zigzag' | 'line' | 'stairs' | 'ring' | 'bigstar';
const KINDS: readonly PatternKind[] = ['heart', 'arc', 'zigzag', 'line', 'stairs', 'ring', 'bigstar'];

/** Celebration text per shape. */
const WORDS: Record<PatternKind, () => string> = {
  heart: () => t('gameplay.patHeart'), arc: () => t('gameplay.patArc'), zigzag: () => t('gameplay.patZigzag'),
  line: () => t('gameplay.patLine'), stairs: () => t('gameplay.patStairs'), ring: () => t('gameplay.patRing'),
  bigstar: () => t('gameplay.patBigstar'),
};

/** Distance between star steps along the road. */
const STEP = 140;
/** Rows of plain play between patterns: [min, max]; the first rows of a race stay plain. */
const GAP_ROWS: readonly [number, number] = [6, 10];
const FIRST_ROWS = 8;
const BONUS = 3;

/** Star rain: cloud geometry (distance ahead, height, sweep time) and gravity. */
const RAIN_D = 1000;
const RAIN_H = 420;
const RAIN_SWEEP = 5;
const GRAVITY = 1500;
/** Seconds between rains [min, max]. */
const RAIN_EVERY: readonly [number, number] = [60, 90];

interface PatRec {
  kind: PatternKind;
  stars: Pickup[];
  gone: boolean[];
  collected: number;
  resolved: number;
  need: number;
  fired: boolean;
}

type Cell = readonly [lane: number, step: number];

/** Star cells (lane, step) of a shape for the given lane count. */
function shape(kind: PatternKind, L: number): Cell[] {
  const out: Cell[] = [];
  const row = (s: number, lanes: number[]) => lanes.forEach((l) => out.push([l, s]));
  const five = L >= 5;
  switch (kind) {
    case 'line': {
      const lane = Math.floor(randf() * L);
      const n = 6 + Math.floor(randf() * 3);
      for (let i = 0; i < n; i++) out.push([lane, i]);
      break;
    }
    case 'zigzag': {
      const n = five ? 9 : 8;
      const period = 2 * (L - 1);
      for (let i = 0; i < n; i++) {
        const p = i % period;
        out.push([p <= L - 1 ? p : period - p, i]);
      }
      break;
    }
    case 'stairs':
      for (let i = 0; i < L; i++) row(2 * i, [i]), row(2 * i + 1, [i]);
      break;
    case 'arc': {
      const n = 2 * (L - 1) + 3;
      for (let i = 0; i < n; i++) out.push([Math.round((L - 1) * Math.sin((Math.PI * i) / (n - 1))), i]);
      break;
    }
    case 'heart':
      if (five) [[2], [1, 3], [0, 4], [0, 4], [1, 3]].forEach((r, s) => row(s, r));
      else [[1], [0, 2], [0, 2], [1]].forEach((r, s) => row(s, r));
      break;
    case 'ring':
      if (five) [[2], [1, 3], [0, 4], [1, 3], [2]].forEach((r, s) => row(s, r));
      else [[1], [0, 2], [1]].forEach((r, s) => row(s, r));
      break;
    case 'bigstar':
      [[1, 3], [2], [0, 1, 2, 3, 4], [1, 3], [2]].forEach((r, s) => row(s, r));
      break;
  }
  return out;
}

export class Patterns implements RaceFeature {
  /** Debug (?pattern=...): this shape comes often; 'rain' makes the star rain frequent. */
  force: PatternKind | 'rain' | null = null;

  /** Star rain cloud for the renderer: lane position (fractional), distance ahead, height. */
  cloudOn = false;
  cloudLane = 0;
  cloudD = RAIN_D;
  cloudH = RAIN_H;

  private until = 0;
  private lastY = Infinity;
  private nextPat = 0;
  private recs: PatRec[] = [];
  private patId = 0;
  private readonly present = new Set<Pickup>();
  private readonly falling: Pickup[] = [];

  private rainIn = 0;
  private rainT = 0;
  private rainDropped = 0;
  private rainTotal = 0;
  private rainDir = 1;

  reset(): void {
    this.until = 0;
    this.lastY = -1;
    this.nextPat = this.gap();
    this.recs.length = 0;
    this.falling.length = 0;
    this.present.clear();
    if (this.cloudOn) bus.emit('roadEvent', { kind: 'starRain', on: false });
    this.cloudOn = false;
    this.rainIn = this.force === 'rain' ? 6 : randRange(RAIN_EVERY[0] * 0.6, RAIN_EVERY[1]);
  }

  private gap(): number {
    if (this.force && this.force !== 'rain') return 2;
    return FIRST_ROWS + Math.floor(randRange(GAP_ROWS[0], GAP_ROWS[1] + 1)) - GAP_ROWS[0];
  }

  /**
   * Called for every row slot (ROW_GAP apart). Return true if this feature filled the row itself
   * (then the default row is skipped).
   */
  row(race: Race, roadY: number, _menuScroll: number): boolean {
    if (roadY < this.lastY) this.reset(); // road was refilled (new lane count / new race)
    this.lastY = roadY;
    if (roadY < this.until) {
      race.rowIndex++;
      return true;
    }
    if (race.rowIndex < FIRST_ROWS || this.force === 'rain') return false;
    if (--this.nextPat > 0) return false;
    this.nextPat = this.gap() + (this.force ? 0 : 4);
    const kind = this.force ?? pickOne(KINDS);
    this.place(race, roadY, kind);
    return true;
  }

  private place(race: Race, roadY: number, want: PatternKind): void {
    const L = race.view.lanes;
    const kind: PatternKind = want === 'bigstar' && L < 5 ? 'ring' : want;
    const cells = shape(kind, L);
    const mirror = randf() < 0.5;
    const id = ++this.patId;
    const step = kind === 'line' ? 110 : STEP;
    const rec: PatRec = { kind, stars: [], gone: [], collected: 0, resolved: 0, need: 0, fired: false };
    let last = 0;
    for (const [lane, s] of cells) {
      const st: Pickup = { kind: 'star', lane: mirror ? L - 1 - lane : lane, roadY: roadY + s * step, pull: 0, pat: id };
      race.pickups.push(st);
      rec.stars.push(st);
      rec.gone.push(false);
      last = Math.max(last, s);
    }
    // Single-file shapes need every star; wide ones (pairs in one step) forgive a miss or two.
    const wide = kind === 'heart' || kind === 'ring' || kind === 'bigstar';
    rec.need = wide ? Math.ceil(cells.length * 0.7) : cells.length;
    this.recs.push(rec);
    this.until = roadY + last * step + ROW_GAP * 0.5;
    race.rowIndex++;
  }

  update(race: Race, dt: number): void {
    if (this.recs.length > 0) this.track(race);
    this.fall(race, dt);
    this.rain(race, dt);
  }

  /** Detects collected stars of live patterns (a star leaving the list near the hero = caught). */
  private track(race: Race): void {
    const present = this.present;
    present.clear();
    for (const p of race.pickups) if (p.pat) present.add(p);
    let n = 0;
    for (const rec of this.recs) {
      for (let i = 0; i < rec.stars.length; i++) {
        if (rec.gone[i]) continue;
        const st = rec.stars[i]!;
        if (present.has(st)) continue;
        rec.gone[i] = true;
        rec.resolved++;
        if (st.roadY - race.road > -200) rec.collected++;
      }
      if (!rec.fired && rec.collected >= rec.need) {
        rec.fired = true;
        this.celebrate(race, rec);
      }
      if (rec.resolved < rec.stars.length && !race.over) this.recs[n++] = rec;
    }
    this.recs.length = n;
  }

  private celebrate(race: Race, rec: PatRec): void {
    const x = race.heroX;
    const y = race.carY - 70;
    race.fx.float(x, y - 40, WORDS[rec.kind](), 1.3);
    race.fx.burst(x, y, 26, (i) => (i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xffe14a : 0xff9ad5), [120, 340], [0.5, 0.9], [4, 10]);
    race.audio.fx('pattern_done');
    race.collect(x, y, BONUS);
  }

  // --- star rain --------------------------------------------------------------

  private rain(race: Race, dt: number): void {
    if (race.over) return;
    if (!this.cloudOn) {
      this.rainIn -= dt;
      if (this.rainIn > 0) return;
      this.cloudOn = true;
      this.rainT = 0;
      this.rainDropped = 0;
      this.rainTotal = 8 + Math.floor(randf() * 8);
      this.rainDir = randf() < 0.5 ? 1 : -1;
      race.audio.fx('pattern_rain');
      race.fx.float(race.view.cx, race.view.h * 0.3, t('gameplay.starRain'), 1.6);
      bus.emit('roadEvent', { kind: 'starRain', on: true });
    }
    const L = race.view.lanes;
    this.rainT += dt;
    const k = this.rainT / RAIN_SWEEP;
    const lo = -1.4;
    const hi = L - 1 + 1.4;
    this.cloudLane = this.rainDir > 0 ? lo + (hi - lo) * k : hi - (hi - lo) * k;
    this.cloudD = RAIN_D;
    this.cloudH = RAIN_H + Math.sin(this.rainT * 2.4) * 14;
    // Drops spread over the part of the sweep above the road.
    const span = (L + 0.8) / (hi - lo);
    const t0 = (1 - span) * 0.5;
    while (this.rainDropped < this.rainTotal && k >= t0 + (span * this.rainDropped) / this.rainTotal) {
      const lane = clamp(Math.round(this.cloudLane), 0, L - 1);
      const st: Pickup = { kind: 'star', lane, roadY: race.road + RAIN_D, pull: 0, fall: RAIN_H, vy: 0 };
      race.pickups.push(st);
      this.falling.push(st);
      this.rainDropped++;
    }
    if (k >= 1) {
      this.cloudOn = false;
      this.rainIn = this.force === 'rain' ? 14 : randRange(RAIN_EVERY[0], RAIN_EVERY[1]);
      bus.emit('roadEvent', { kind: 'starRain', on: false });
    }
  }

  /** Falling rain stars: gravity and a small bounce on landing. */
  private fall(race: Race, dt: number): void {
    let n = 0;
    for (const st of this.falling) {
      if (st.roadY - race.road < -240) continue;
      let f = st.fall ?? 0;
      let vy = st.vy ?? 0;
      vy += GRAVITY * dt;
      f -= vy * dt;
      if (f <= 0) {
        f = 0;
        if (vy > 260) vy = -vy * 0.38;
        else {
          st.fall = 0;
          st.vy = undefined;
          continue;
        }
      }
      st.fall = f;
      st.vy = vy;
      this.falling[n++] = st;
    }
    this.falling.length = n;
  }
}
