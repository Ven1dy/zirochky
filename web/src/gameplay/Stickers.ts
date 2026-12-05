/** Sticker album finds: a rare collectible per biome appears on the road now and then. */

import { SPEED } from '../config/constants';
import { STICKERS, type StickerDef } from '../config/stickers';
import { bus } from '../core/bus';
import { pickOne, randf, randRange } from '../core/math';
import type { Race } from './Race';
import type { RaceFeature } from './feature';
import type { Pickup } from './types';

/** Stars given for every sticker. */
const STICKER_STARS = 5;
const BASE_ROWS_GAP = 3;
/** Rows around a sticker that must keep their lane free. */
const CLEAR_DIST = 130;

export class StickerSpawner implements RaceFeature {
  /** Debug (?stickers=often): a sticker every few rows. */
  often = false;
  /** Found ids (wired from Game to the save). */
  found: () => readonly string[] = () => [];
  /** Marks a sticker found; returns true if it was new (wired from Game: saves + persists). */
  add: (id: string) => boolean = () => true;

  /** Road position of the next planned find (<0 = not planned yet). */
  private nextY = -1;

  reset(): void {
    this.nextY = -1;
  }

  afterRow(race: Race, roadY: number, menuScroll: number): void {
    if (this.nextY < 0) this.nextY = this.plan(race.road, true);
    if (roadY < this.nextY) return;
    const lane = this.freeLane(race, roadY);
    if (lane < 0) return; // try again on the next row
    const def = this.choose(race, roadY + menuScroll);
    race.pickups.push({ kind: 'sticker', id: def.id, lane, roadY, pull: 0 });
    this.nextY = this.plan(roadY, false);
  }

  private plan(from: number, first: boolean): number {
    if (this.often) return from + 300 * BASE_ROWS_GAP;
    // Rare: the first one a minute or two into a ride, then one every two to three minutes.
    return from + SPEED * (first ? randRange(60, 120) : randRange(110, 170));
  }

  /** A lane with no pickup or obstacle near roadY (-1 = none). */
  private freeLane(race: Race, roadY: number): number {
    const blocked = new Set<number>();
    for (const p of race.pickups) if (Math.abs(p.roadY - roadY) < CLEAR_DIST) blocked.add(p.lane);
    for (const o of race.obstacles) {
      if (Math.abs(o.roadY - roadY) >= CLEAR_DIST + 40) continue;
      if (o.mv && o.mv !== 'pace') return -1; // sweeps across the whole road
      const a = Math.min(o.lane, o.to);
      const b = Math.max(o.lane, o.to);
      for (let l = Math.floor(a); l <= Math.ceil(b); l++) blocked.add(l);
    }
    const free: number[] = [];
    for (let l = 0; l < race.view.lanes; l++) if (!blocked.has(l)) free.push(l);
    return free.length ? pickOne(free) : -1;
  }

  private choose(race: Race, w: number): StickerDef {
    const biome = race.world.biomeAt(w);
    const season = race.world.season;
    const r = randf();
    // «Подорож» stickers are arrival gifts, never found on the road.
    const road = STICKERS.filter((s) => !s.trip);
    let pool: StickerDef[];
    if (r < 0.03) pool = road.filter((s) => s.rare);
    else if (r < 0.25) pool = road.filter((s) => s.season === season);
    else pool = road.filter((s) => s.biome === biome && !s.season && !s.rare);
    if (pool.length === 0) pool = road.filter((s) => s.biome === biome);
    if (pool.length === 0) pool = road;
    const have = this.found();
    const fresh = pool.filter((s) => !have.includes(s.id));
    return fresh.length > 0 && randf() < 0.75 ? pickOne(fresh) : pickOne(pool);
  }

  pickup(race: Race, it: Pickup, x: number, y: number): boolean {
    if (it.kind !== 'sticker' || !it.id) return false;
    const isNew = this.add(it.id);
    bus.emit('sticker', { id: it.id, isNew });
    race.audio.fx(isNew ? 'sticker_new' : 'sticker_again');
    const n = isNew ? 26 : 16;
    race.fx.burst(x, y, n, (i) => (i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xffd23f : 0xff9bd2), [130, 320], [0.5, 0.95], [5, 11]);
    race.collect(x, y, STICKER_STARS);
    return true;
  }
}
