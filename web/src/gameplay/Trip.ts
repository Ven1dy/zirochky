/**
 * «Подорож» mode: a short drive to a chosen destination. The last stretch of the road runs in the
 * destination's biome, its landmark rises ahead, the hero glides to a stop in front of it and a
 * party (fireworks, confetti, fanfare) starts before the arrival card.
 */

import { BIOME_LEN, VIEW_DIST } from '../config/constants';
import { tripById, TRIP_DEST_FROM, TRIP_LANDMARK_GAP, type TripDef } from '../config/trips';
import { bus } from '../core/bus';
import { randRange } from '../core/math';
import { t } from '../i18n';
import type { GameAudio } from '../audio/types';
import type { View } from '../world/View';
import type { Placed } from '../world/types';
import type { DecorField } from '../world/Decor';
import type { WorldState } from '../world/WorldState';
import type { Effects } from './Effects';
import type { Race } from './Race';

export interface TripHooks {
  /** A milestone cheer banner. */
  cheer(title: string, sub: string): void;
  /** The destination is reached (count it, save). */
  arrived(dest: string): void;
}

/** Seconds of party between the stop and the arrival card. */
const PARTY_T = 2.6;
/** The hero counts as stopped when this close to the finish (road units) and slower than... */
const STOP_DIST = 9;
const FIREWORK_COLS = [0xff4d5a, 0xffe14a, 0x3d8bff, 0x4fd35f, 0xc084fc, 0xff9f1c, 0xffffff];

export class Trip {
  active = false;
  dest: TripDef = tripById('');
  /** 0..1 of the way. */
  progress = 0;
  /** The party is over and the card is up. */
  card = false;
  /** The hero has stopped at the landmark (party or card). */
  arrived = false;
  /** Increases with every arrival (restart animations in the UI). */
  id = 0;

  private road0 = 0;
  private roadEnd = 0;
  private menuScroll = 0;
  private half = false;
  private partyT = 0;
  private boomCd = 0;
  private booms = 0;
  private landmark: Placed | null = null;
  private placed = false;

  constructor(
    private readonly race: Race,
    private readonly world: WorldState,
    private readonly decor: DecorField,
    private readonly fx: Effects,
    private readonly view: View,
    private readonly audio: GameAudio,
    private readonly hooks: TripHooks,
  ) {}

  /** Starts a trip to `destId` from the current road position. `lenScale` shortens it for testing (?tripfast). */
  begin(destId: string, menuScroll: number, lenScale = 1): void {
    this.end();
    const d = tripById(destId);
    this.dest = d;
    this.active = true;
    this.progress = 0;
    this.card = false;
    this.arrived = false;
    this.half = false;
    this.partyT = 0;
    this.boomCd = 0;
    this.booms = 0;
    this.placed = false;
    this.menuScroll = menuScroll;
    this.road0 = this.race.road;
    this.roadEnd = this.road0 + d.len * lenScale;
    this.race.stopAt = this.roadEnd;
    const from = this.road0 + d.len * lenScale * TRIP_DEST_FROM + menuScroll;
    // The destination biome starts at the stretch boundary nearest `from` that lies inside the way
    // (stretches are long, so plain rounding down could land before the start).
    const startW = this.road0 + menuScroll;
    const endW = this.roadEnd + menuScroll;
    const inWay = (k: number): boolean => k * BIOME_LEN > startW + 2000 && k * BIOME_LEN < endW - 6000;
    const kf = Math.floor(from / BIOME_LEN);
    const kc = kf + 1;
    const fromK = inWay(kc) && (!inWay(kf) || kc * BIOME_LEN - from < from - kf * BIOME_LEN) ? kc : kf;
    this.world.trip = { fromK, biome: d.biome };
    this.landmark = {
      kind: d.art, w: this.roadEnd + menuScroll + TRIP_LANDMARK_GAP, side: 0, off: 0, s: d.scale, tint: 0, ph: 0,
      flip: false, biome: d.biome,
    };
  }

  /** Back to the endless world (menu, other mode). */
  end(): void {
    if (this.landmark) {
      const i = this.decor.items.indexOf(this.landmark);
      if (i >= 0) this.decor.items.splice(i, 1);
    }
    this.landmark = null;
    this.active = false;
    this.card = false;
    this.arrived = false;
    this.world.trip = null;
    this.race.stopAt = null;
  }

  /** Every racing frame, after Race.update. */
  update(dt: number): void {
    if (!this.active) return;
    const race = this.race;
    const total = this.roadEnd - this.road0;
    this.progress = Math.min(1, Math.max(0, (race.road - this.road0) / total));
    this.keepRoadClear();
    this.placeLandmark();

    if (!this.arrived) {
      if (!this.half && this.progress >= 0.5 && total > 4000) {
        this.half = true;
        this.hooks.cheer(t('gameplay.tripHalf'), t('gameplay.tripHalfSub'));
        this.audio.fx('trip_half');
      }
      if (this.roadEnd - race.road <= STOP_DIST && race.speed < 40) this.arrive();
      return;
    }
    // Party: soft fireworks over the landmark, then the card.
    this.partyT += dt;
    this.boomCd -= dt;
    if (this.boomCd <= 0 && this.booms < 9) {
      this.boomCd = 0.28 + Math.random() * 0.22;
      this.booms++;
      this.firework();
    }
    if (!this.card && this.partyT >= PARTY_T) this.card = true;
  }

  private arrive(): void {
    this.arrived = true;
    this.id++;
    this.race.over = true;
    this.audio.fx('trip_arrive');
    const v = this.view;
    for (let i = 0; i < 90; i++) {
      this.fx.confetti(
        Math.random() * v.w, -10 - Math.random() * 90, (Math.random() - 0.5) * 140, 30 + Math.random() * 120,
        2 + Math.random() * 1.2, 5 + Math.random() * 4, FIREWORK_COLS[i % FIREWORK_COLS.length],
      );
    }
    bus.emit('arrive', { dest: this.dest.id });
    this.hooks.arrived(this.dest.id);
  }

  private firework(): void {
    const v = this.view;
    const x = v.w * randRange(0.12, 0.88);
    const y = v.h * randRange(0.1, 0.38);
    const a = FIREWORK_COLS[Math.floor(Math.random() * FIREWORK_COLS.length)];
    const b = FIREWORK_COLS[Math.floor(Math.random() * FIREWORK_COLS.length)];
    this.fx.burst(x, y, 26, (i) => (i % 2 === 0 ? a : b), [110, 250], [0.7, 1.2], [4, 8]);
    this.fx.burst(x, y, 12, () => 0xffffff, [40, 120], [0.5, 0.8], [3, 5]);
    this.audio.fx('trip_firework', { own: true });
  }

  /** No obstacles or stars close to the finish: the last stretch is a calm glide. */
  private keepRoadClear(): void {
    const lim = this.roadEnd - 500;
    const keep = <T extends { roadY: number }>(a: T[]): void => {
      let n = 0;
      for (const it of a) if (it.roadY < lim) a[n++] = it;
      a.length = n;
    };
    keep(this.race.obstacles);
    keep(this.race.pickups);
  }

  /** Puts the landmark into the decor list once it is within view (decor resets must not lose it). */
  private placeLandmark(): void {
    const lm = this.landmark;
    if (!lm) return;
    const w = this.race.road + this.menuScroll;
    if (lm.w - w > VIEW_DIST) return;
    const items = this.decor.items;
    if (this.placed && items.includes(lm)) return;
    if (!this.placed) {
      // Clear the lot around it: nothing else may stand in front of or inside the landmark.
      let n = 0;
      for (const it of items) if (!(Math.abs(it.w - lm.w) < 380 && it.off < 800)) items[n++] = it;
      items.length = n;
      this.placed = true;
    }
    items.push(lm);
  }
}
