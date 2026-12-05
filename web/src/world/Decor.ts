/**
 * Roadside decor laid out in "lots": each side of the road is cut into stretches LOT long and each
 * lot holds at most one small scene by the road and one further out, picked per biome by weight.
 * Things come in small believable groups with room between them.
 */

import {
  Biome,
  FAR_SCENES,
  FIELD_FAR,
  FIELD_NEAR,
  LANDMARKS,
  NEAR_SCENES,
  SAND_BITS,
  SEA_FAR,
  SEA_NEAR,
  SEA_VAST,
  VAST_SCENES,
  WATER_FAR,
  WATER_NEAR,
  WATER_VAST,
  WET_RIGHT,
  type WeightTable,
} from '../config/biomes';
import { BIOME_LEN, LOT, RIVER_W, VIEW_DIST } from '../config/constants';
import { pickOne, randf, randInt, randRange, TAU } from '../core/math';
import type { Placed } from './types';
import type { WorldState } from './WorldState';

type Side = -1 | 1;

/** Things that float: placed only over the open water on the right of a lake / sea stretch. */
const WATER_ONLY: ReadonlySet<string> = new Set(['boat', 'yacht', 'ship', 'buoy', 'island']);
/** Clearance (road units, times the thing's scale) from the end of the water stretch. */
const WATER_EDGE = 260;

export class DecorField {
  readonly items: Placed[] = [];
  private lotNext = 0;
  private readonly marks = new Map<string, number>();

  constructor(private readonly world: WorldState) {}

  /** Starts over around world position w. */
  reset(w: number): void {
    this.items.length = 0;
    this.marks.clear();
    this.lotNext = Math.floor((w - 300) / LOT);
    this.fill(w);
  }

  /** Drops what is behind and builds the lots that came into view. */
  update(w: number): void {
    let n = 0;
    for (const it of this.items) if (it.w - w >= -300) this.items[n++] = it;
    this.items.length = n;
    this.fill(w);
  }

  private fill(w: number): void {
    if (this.lotNext * LOT > w + VIEW_DIST + 3 * LOT || this.lotNext * LOT < w - 3 * LOT) {
      this.items.length = 0;
      this.lotNext = Math.floor((w - 300) / LOT);
    }
    while (this.lotNext * LOT < w + VIEW_DIST + 300) {
      this.buildLot(this.lotNext, -1);
      this.buildLot(this.lotNext, 1);
      this.lotNext++;
    }
  }

  private buildLot(k: number, side: Side): void {
    const wc = (k + 0.5) * LOT;
    const bi = this.world.biomeAt(wc);
    const seg = Math.floor(wc / BIOME_LEN);
    const field = this.world.inField(wc);
    const wet = WET_RIGHT.includes(bi) && side > 0;
    const sea = bi === Biome.Sea && side > 0;
    // tier 0: by the road, 1: further out, 2: panorama far out in the open land.
    for (const tier of [0, 1, 2] as const) {
      let table: WeightTable;
      if (sea) table = [SEA_NEAR, SEA_FAR, SEA_VAST][tier];
      else if (wet) table = [WATER_NEAR, WATER_FAR, WATER_VAST][tier];
      else if (field && tier < 2) table = tier === 0 ? FIELD_NEAR : FIELD_FAR;
      else table = [NEAR_SCENES, FAR_SCENES, VAST_SCENES][tier][bi];
      const name = pickWeighted(table);
      if (!name) continue;
      const cap = LANDMARKS[name];
      if (cap !== undefined) {
        const key = `${name}:${seg}`;
        const n = this.marks.get(key) ?? 0;
        if (n >= cap) continue;
        this.marks.set(key, n + 1);
      }
      const w = wc + randRange(-0.3, 0.3) * LOT;
      if (this.world.riverGap(w) < RIVER_W * 0.5 + 240) continue;
      // Water scenes (islets, ducks, reeds…) stay inside the lake / sea stretch they were picked for.
      if ((sea || wet) && (!this.wetAt(w - 200) || !this.wetAt(w + 200))) continue;
      this.scene(name, w, side, bi, tier);
    }
    // Shells, sandcastles and beach grass on the sand strip between the road and the sea.
    if (sea) {
      const bit = pickWeighted(SAND_BITS);
      const bw = wc + randRange(-0.4, 0.4) * LOT;
      if (bit && this.wetAt(bw)) this.put(bit, bw, side, randRange(30, 100));
    }
  }

  /** Adds one thing (never inside a river; boats only on open water, clear of where it ends). */
  private put(kind: string, w: number, side: Side, off: number, s = 1): Placed | null {
    if (this.world.riverGap(w) < RIVER_W * 0.5 + 70) return null;
    if (WATER_ONLY.has(kind)) {
      // The lot's scene was picked at the lot centre; its jitter may push it past the shore line
      // where the lake / sea stretch ends. Keep a margin for the sprite's width too.
      const m = WATER_EDGE * s;
      if (side < 0 || !this.wetAt(w - m) || !this.wetAt(w + m)) return null;
    }
    const d: Placed = {
      kind, w, side, off, s: s * randRange(0.92, 1.08),
      tint: randInt(0, 4), ph: randf() * TAU, flip: randf() < 0.5, biome: this.world.biomeAt(w),
    };
    if (off > 1300) d.far = true;
    this.items.push(d);
    return d;
  }

  private wetAt(w: number): boolean {
    return WET_RIGHT.includes(this.world.biomeAt(w));
  }

  /** A row of the same thing along the road. */
  private row(kind: string, w: number, side: Side, off: number, n: number, gap: number, s = 1): void {
    const w0 = w - gap * (n - 1) * 0.5;
    for (let i = 0; i < n; i++) this.put(kind, w0 + gap * i + randRange(-0.15, 0.15) * gap, side, off + randRange(-18, 18), s);
  }

  /** A loose bunch around (w, off), evenly spread on a little circle so they never overlap. */
  private bunch(kind: string, w: number, side: Side, off: number, n: number, rw: number, ro: number, s = 1): void {
    for (let i = 0; i < n; i++) {
      const a = (TAU * (i + randRange(-0.2, 0.2))) / n;
      const r = 0.45 + 0.55 * (i % 2);
      this.put(kind, w + Math.cos(a) * rw * r, side, off + Math.sin(a) * ro * r, s);
    }
  }

  private treeKind(bi: Biome): string {
    if (bi === Biome.Mount) return 'pine';
    if (bi === Biome.Sea) return 'palm';
    if (bi === Biome.Canyon) return 'cactus';
    if (bi === Biome.Candy) return 'lollipop';
    if (bi === Biome.Kingdom) return randf() < 0.5 ? 'topiary' : 'tree';
    if (bi === Biome.Forest) return pickOne(['pine', 'tree', 'birch', 'pine']);
    return randf() < 0.3 ? 'birch' : 'tree';
  }

  private scene(name: string, w: number, side: Side, bi: Biome, tier: 0 | 1 | 2 = 0): void {
    const R = randRange;
    const either = () => (randf() < 0.5 ? 1 : -1);
    /** Distance out for scenes shared between tiers: the given range, or far out in the panorama tier. */
    const O = (a: number, b: number) => (tier === 2 ? R(1600, 4800) : R(a, b));
    /** Bigger in the panorama tier so it still reads from far away. */
    const S = (s: number) => (tier === 2 ? s * R(1.4, 1.8) : s);
    const tinted = (d: Placed | null, t: number) => {
      if (d) d.tint = t;
    };
    switch (name) {
      // --- panorama (far out) -------------------------------------------------
      case 'knoll': {
        const off = R(1700, 5200);
        this.put('knoll', w, side, off, R(1.3, 2.1));
        if (randf() < 0.3) this.put(this.treeKind(bi), w - R(150, 300), side, off - 260, 1.6);
        break;
      }
      case 'big_tree':
        this.put('big_tree', w, side, R(1300, 3400), R(1.2, 1.6));
        break;
      case 'woodland': {
        const off = R(1500, 4200);
        const pines = bi === Biome.Forest ? randf() < 0.5 : bi === Biome.Mount;
        tinted(this.put('forest_wall', w, side, off, R(1.4, 2.0)), pines ? 1 : 0);
        if (randf() < 0.6) tinted(this.put('forest_wall', w + R(350, 650), side, off + R(600, 1400), R(1.6, 2.2)), pines ? 1 : 0);
        break;
      }
      case 'village_far':
        this.put('village_far', w, side, R(1800, 4600), R(1.4, 1.8));
        break;
      case 'church': {
        const off = R(1600, 3400);
        this.put('church', w, side, off, R(1.3, 1.5));
        this.put('big_tree', w + 260, side, off + 120, 1.2);
        break;
      }
      case 'pond':
        this.put('pond', w, side, R(1300, 3600), R(1.6, 2.6));
        break;
      case 'balloon':
        this.put('balloon', w, side, R(700, 4200), R(1.1, 1.7));
        break;
      case 'birds':
        this.put('birds', w, side, R(500, 3000), R(1, 1.4));
        break;
      case 'turbines': {
        const off = R(2200, 4600);
        for (let i = 0; i < 3; i++) this.put('wind_turbine', w + i * R(450, 600), side, off + i * R(150, 400), 1.3);
        break;
      }
      case 'orchard_rows':
        this.put('orchard_rows', w, side, R(1500, 4000), R(1.4, 1.8));
        break;
      case 'tractor': {
        const off = R(1100, 2400);
        this.put('tractor', w, side, off, 1.2);
        if (randf() < 0.6) this.put('haybale', w + 220, side, off + 80, 1.2);
        break;
      }
      case 'blocks_far': {
        const off = R(900, 2600);
        const n = randInt(3, 5);
        for (let i = 0; i < n; i++) tinted(this.put('building', w + i * 230 - n * 115, side, off + R(0, 300), R(1.3, 1.8)), randInt(0, 15));
        break;
      }
      case 'boulders_far': {
        const off = R(1500, 3800);
        this.put('boulder', w, side, off, 2);
        this.put('rock', w + 200, side, off - 150, 1.8);
        this.put('pine', w - 220, side, off + 200, 1.8);
        break;
      }
      case 'mesa':
        this.put('mesa', w, side, R(1900, 5600), R(1.5, 2.4));
        break;
      case 'arch':
        this.put('arch', w, side, R(1800, 4400), R(1.6, 2.0));
        break;
      case 'red_rocks_far': {
        const off = R(1500, 3600);
        this.put('red_rock', w, side, off, 2.2);
        this.put('red_rock', w + 230, side, off + 200, 1.7);
        if (randf() < 0.5) this.put('cactus', w - 200, side, off - 150, 1.8);
        break;
      }
      case 'ice_cream':
        this.put('ice_cream', w, side, R(2000, 5200), R(1.4, 2.0));
        break;
      case 'candy_hill':
        this.put('candy_hill', w, side, R(1600, 5000), R(1.4, 2.0));
        break;
      case 'ship':
        this.put('ship', w, side, R(1500, 4600), R(1.2, 1.5));
        break;
      case 'island':
        this.put('island', w, side, R(1900, 5200), R(1.4, 1.8));
        break;
      case 'yacht':
        this.put('yacht', w, side, O(500, 1500), S(R(0.9, 1.1)));
        break;
      // --- coast -------------------------------------------------------------
      case 'palms': {
        const off = R(150, 420);
        this.row('palm', w, side, off, randInt(2, 3), 110, R(1, 1.15));
        if (randf() < 0.5) this.put('dune_grass', w + 90, side, off - 60);
        break;
      }
      case 'beach_huts':
        this.row('beach_hut', w, side, tier === 0 ? R(240, 400) : R(650, 1200), randInt(2, 3), 135);
        break;
      case 'lifeguard': {
        const off = R(190, 300);
        this.put('lifeguard', w, side, off);
        this.put('umbrella', w + 110, side, off - 50);
        break;
      }
      case 'dunes':
        this.bunch('dune_grass', w, side, R(110, 320), 3, 80, 50);
        break;
      case 'gulls':
        this.put('seagull', w, side, R(150, 700), R(0.9, 1.1));
        break;
      case 'palm_grove': {
        const off = O(500, 1500);
        for (let i = 0; i < 4; i++) this.put('palm', w + (i % 2) * 150 + R(-30, 30), side, off + Math.floor(i / 2) * 170, S(R(1.1, 1.3)));
        break;
      }
      // --- canyon ------------------------------------------------------------
      case 'cacti': {
        const off = R(140, 450);
        this.put('cactus', w, side, off, R(0.95, 1.15));
        this.put('cactus_small', w + R(60, 90) * either(), side, off - 40);
        if (randf() < 0.5) this.put('cactus', w + 140, side, off + 70, 0.85);
        break;
      }
      case 'red_rocks': {
        const off = O(150, 480);
        this.put('red_rock', w, side, off, S(1));
        this.put('rock', w + 80, side, off - 50, S(0.7));
        break;
      }
      case 'desert_bits': {
        const off = R(110, 320);
        this.put('desert_flower', w, side, off);
        this.put(randf() < 0.5 ? 'lizard' : 'cactus_small', w + 70, side, off + 30);
        break;
      }
      case 'tumble':
        this.put('tumbleweed', w, side, R(110, 300));
        break;
      case 'cacti_far': {
        const off = O(500, 1500);
        this.bunch('cactus', w, side, off, randInt(3, 4), 180, 140, S(1.2));
        break;
      }
      case 'wagon': {
        const off = R(500, 1200);
        this.put('wagon', w, side, off, 1.1);
        if (randf() < 0.6) this.put('camel', w + 190, side, off + 40);
        break;
      }
      case 'windpump': {
        const off = R(600, 1500);
        this.put('windpump', w, side, off, 1.15);
        this.put('cactus_small', w + 110, side, off - 40);
        break;
      }
      case 'camels':
        this.row('camel', w, side, R(500, 1400), randInt(2, 3), 160, 1.05);
        break;
      // --- kingdom -----------------------------------------------------------
      case 'topiaries':
        this.row('topiary', w, side, R(120, 260), randInt(2, 3), 95);
        break;
      case 'fountain': {
        const off = R(220, 340);
        this.put('fountain', w, side, off);
        this.put('topiary', w - 130, side, off + 10);
        this.put('topiary', w + 130, side, off + 10);
        break;
      }
      case 'tents': {
        const off = R(230, 420);
        this.put('tent', w, side, off);
        this.put('tent', w + 150, side, off + 70, 0.9);
        this.put('banner', w - 100, side, off - 40, 0.9);
        break;
      }
      case 'unicorn': {
        const off = R(220, 460);
        this.put('unicorn', w, side, off);
        this.put('flowers', w + 80, side, off - 40);
        break;
      }
      case 'unicorns':
        this.bunch('unicorn', w, side, R(600, 1400), randInt(2, 3), 160, 120);
        break;
      case 'well_crown': {
        const off = R(200, 340);
        this.put('well_crown', w, side, off);
        this.put('flowers', w - 70, side, off - 30);
        break;
      }
      case 'tower':
        this.put('tower', w, side, O(600, 1400), S(1.1));
        break;
      case 'tent_camp': {
        const off = R(600, 1300);
        this.row('tent', w, side, off, randInt(3, 4), 150, 1.1);
        this.put('banner', w + 330, side, off - 60, 1.1);
        break;
      }
      case 'carriage': {
        const off = R(420, 900);
        this.put('carriage', w, side, off);
        this.put('unicorn', w + 150, side, off - 10);
        break;
      }
      // --- candy -------------------------------------------------------------
      case 'lollipops':
        this.row('lollipop', w, side, R(140, 420), randInt(2, 3), 105, R(0.95, 1.15));
        break;
      case 'canes': {
        const off = R(120, 300);
        this.put('candy_cane', w, side, off);
        this.put('candy_cane', w + 70, side, off + 30, 0.85);
        break;
      }
      case 'gumdrops': {
        const off = R(110, 320);
        this.put('gumdrops', w, side, off);
        if (randf() < 0.6) this.put('marshmallows', w + 80, side, off + 30);
        break;
      }
      case 'cupcake': {
        const off = R(180, 420);
        this.put('cupcake', w, side, off);
        this.put('gumdrops', w + 100, side, off - 40, 0.8);
        break;
      }
      case 'marshmallows':
        this.put('marshmallows', w, side, R(110, 320));
        break;
      case 'ginger_house': {
        const off = R(500, 1200);
        this.put('ginger_house', w, side, off, 1.1);
        this.put('lollipop', w + 150, side, off + 40, 1.15);
        this.put('candy_cane', w - 120, side, off - 50);
        break;
      }
      case 'lollipop_grove': {
        const off = O(500, 1400);
        this.bunch('lollipop', w, side, off, 4, 170, 140, S(1.2));
        break;
      }
      case 'cupcakes':
        this.row('cupcake', w, side, R(600, 1400), 3, 150, 1.2);
        break;
      case 'donut':
        this.put('donut', w, side, O(500, 1300), S(1.1));
        break;

      // --- by the road -------------------------------------------------------
      case 'tree': {
        const off = R(150, 480);
        this.put(this.treeKind(bi), w, side, off, R(0.95, 1.15));
        if (randf() < 0.5) this.put('bush', w + R(80, 120) * either(), side, off - 50);
        break;
      }
      case 'bushes': {
        const off = R(120, 380);
        this.put('bush', w, side, off);
        this.put('bush', w + 90, side, off + 40, 0.85);
        if (randf() < 0.6) this.put('flowers', w - 70, side, off - 30);
        break;
      }
      case 'flowers': {
        const off = R(100, 300);
        this.put('flowerbed', w, side, off);
        this.put('flowers', w + 70, side, off - 25);
        if (randf() < 0.5) this.put('flowers', w - 60, side, off + 30);
        if (randf() < 0.35) this.put('butterfly', w + 20, side, off + 10);
        break;
      }
      case 'rock': {
        const off = R(110, 420);
        this.put('rock', w, side, off);
        this.put(bi !== Biome.Mount ? 'flowers' : 'rock', w + 60, side, off + 30, 0.8);
        break;
      }
      case 'bunny': {
        const off = R(130, 360);
        this.put('bush', w, side, off);
        this.put('bunny', w - 60, side, off - 40);
        break;
      }
      case 'mushrooms': {
        const off = R(220, 480);
        this.put('tree', w, side, off);
        this.put('mushroom', w - 70, side, off - 60);
        this.put('mushroom', w - 30, side, off - 95, 0.8);
        break;
      }
      case 'edge': {
        const off = R(130, 260);
        const n = randInt(3, 4);
        for (let i = 0; i < n; i++) this.put(this.treeKind(bi), w + i * 125 - 190, side, off + R(0, 220), R(1.05, 1.3));
        if (randf() < 0.4) this.put('bush', w + 75, side, off - 40);
        break;
      }
      case 'clearing': {
        const off = R(130, 260);
        this.put('stump', w, side, off);
        this.put('mushroom', w + 50, side, off - 30);
        this.put('mushroom', w + 85, side, off + 10, 0.8);
        if (randf() < 0.3) this.put('hedgehog', w - 70, side, off - 20);
        this.put(this.treeKind(bi), w - 40, side, off + 220, 1.2);
        break;
      }
      case 'rocks': {
        const off = R(120, 400);
        this.put('rock', w, side, off);
        this.put('rock', w + 70, side, off + 50, 0.75);
        break;
      }
      case 'pines':
        this.row('pine', w, side, R(170, 450), randInt(2, 3), 120, 1.1);
        break;
      case 'alpine': {
        const off = R(100, 240);
        this.put('flowers', w, side, off);
        this.put('flowers', w + 60, side, off + 30);
        this.put('rock', w - 50, side, off + 40, 0.8);
        break;
      }
      case 'beach':
        this.row('umbrella', w, side, R(110, 200), randInt(2, 3), 120);
        break;
      case 'reeds':
        this.row('reeds', w, side, side > 0 ? 165 : R(80, 140), randInt(2, 3), 45);
        break;
      case 'ducks': {
        const off = R(260, 520);
        const flip = randf() < 0.5;
        const n = randInt(3, 4);
        for (let i = 0; i < n; i++) {
          const d = this.put('duck', w + i * 42, side, off + i * 6, i === 0 ? 1 : 0.68);
          if (d) d.flip = flip;
        }
        break;
      }
      case 'homestead': {
        const off = R(280, 380);
        const at = either();
        this.put('house', w, side, off, R(1, 1.12));
        this.put(randf() < 0.7 ? 'tree' : 'birch', w + at * 150, side, off + 40, 1.05);
        this.put('flowers', w - at * 40, side, off - 130);
        const r = randf();
        if (r < 0.2) this.put('well', w - at * 130, side, off - 80);
        else if (r < 0.5) {
          this.put('hen', w - at * 90, side, off - 110);
          this.put('hen', w - at * 55, side, off - 140, 0.9);
        } else if (r < 0.7) this.put('bush', w - at * 120, side, off - 60);
        break;
      }
      case 'garden': {
        const off = R(170, 300);
        this.row('sunflowers', w, side, off, 3, 55);
        if (randf() < 0.5) this.put('haystack', w + 160, side, off + 90);
        break;
      }
      case 'orchard': {
        const off = R(220, 420);
        this.put('tree', w, side, off);
        this.put('tree', w + 140, side, off + 20);
        this.put('tree', w + 70, side, off + 150);
        break;
      }
      case 'sunrow':
        this.row('sunflowers', w, side, R(108, 128), 4, 62);
        break;
      case 'wheat': {
        const off = R(200, 420);
        this.bunch('wheat', w, side, off, 3, 90, 60);
        if (randf() < 0.4) this.put('scarecrow', w, side, off + 10);
        break;
      }
      case 'haybales':
        this.row('haybale', w, side, R(320, 620), 3, 115);
        break;
      case 'field_flowers': {
        const off = R(100, 260);
        this.put('flowerbed', w, side, off);
        this.put('flowers', w + 60, side, off - 20);
        const n = randInt(0, 2);
        for (let i = 0; i < n; i++) this.put('butterfly', w + R(-40, 60), side, off + R(-20, 50));
        break;
      }
      case 'field_tree':
        this.put('tree', w, side, R(1750, 2600), 1.3);
        break;
      case 'bench':
        this.put('bench', w, side, 160);
        this.put('flowers', w + 45, side, 150);
        break;
      case 'hydrant':
        this.put('hydrant', w, side, 125);
        break;
      // --- further out -------------------------------------------------------
      case 'copse':
        this.put('grove', w, side, R(700, 1700));
        break;
      case 'lone_tree':
        this.put(this.treeKind(bi), w, side, R(650, 2200), R(1.15, 1.35));
        break;
      case 'tree_row':
        this.row(this.treeKind(bi), w, side, R(900, 2400), randInt(3, 4), 140, 1.15);
        break;
      case 'farmhouse': {
        const off = R(900, 1800);
        this.put('house', w, side, off, 1.1);
        this.put('tree', w + 160, side, off + 50, 1.2);
        this.put('bush', w - 140, side, off - 40);
        break;
      }
      case 'woods': {
        const off = R(520, 1000);
        this.put('grove', w, side, off, 1.15);
        this.put(this.treeKind(bi), w + 170, side, off + R(250, 500), 1.25);
        this.put(this.treeKind(bi), w - 190, side, off - R(120, 260), 1.2);
        if (randf() < 0.75) this.put('grove', w - 120, side, off + R(700, 1100), 1.2);
        break;
      }
      case 'pine_group': {
        const off = R(700, 1900);
        this.put('grove', w, side, off, 1.15);
        this.put('pine', w + 160, side, off - 90, 1.2);
        break;
      }
      case 'boulders': {
        const off = R(500, 1400);
        this.put('boulder', w, side, off);
        this.put('rock', w + 90, side, off - 70);
        break;
      }
      case 'cabin': {
        const off = R(600, 1300);
        this.put('cabin', w, side, off, 1.05);
        this.put('pine', w + 150, side, off + 80, 1.25);
        this.put('pine', w - 160, side, off + 140, 1.1);
        break;
      }
      case 'waterfall':
        this.put('waterfall', w, side, R(900, 1500));
        break;
      case 'lake_house': {
        const off = R(700, 1400);
        this.put('house', w, side, off, 1.1);
        this.put('tree', w + 150, side, off + 60, 1.15);
        break;
      }
      case 'boat':
        this.put('boat', w, side, R(500, 2600), R(0.9, 1.2));
        break;
      case 'buoys':
        this.row('buoy', w, side, R(320, 480), 3, 140);
        break;
      case 'islet': {
        const off = R(700, 1600);
        this.put('rock', w, side, off, 1.2);
        this.put('duck', w + 80, side, off - 60);
        break;
      }
      case 'orchard_far': {
        const off = R(700, 1700);
        for (let i = 0; i < 4; i++) this.put('tree', w + (i % 2) * 150, side, off + Math.floor(i / 2) * 170, 1.1);
        break;
      }
      case 'haystacks': {
        const off = R(500, 1300);
        this.put('haystack', w, side, off);
        this.put('haystack', w + 170, side, off + 60, 0.9);
        break;
      }
      case 'windmill':
        this.put('windmill', w, side, O(700, 1500), S(1));
        break;
      case 'pasture':
        this.bunch('cow', w, side, R(500, 1300), randInt(3, 4), 170, 140);
        break;
      case 'flock':
        this.bunch('sheep', w, side, R(450, 1200), randInt(4, 6), 130, 110, 0.95);
        break;
      case 'farmstead': {
        const off = O(900, 1600);
        this.put('barn', w, side, off);
        this.put('silo', w + 190, side, off + 70);
        this.put('haybale', w - 160, side, off - 120);
        this.put('tree', w + 360, side, off + 20, 1.2);
        break;
      }
      case 'hay_far': {
        const off = R(700, 1700);
        for (let i = 0; i < 4; i++) this.put('haybale', w + (i % 2) * 180 + R(-30, 30), side, off + Math.floor(i / 2) * 200);
        break;
      }
    }
  }
}

export function pickWeighted(table: WeightTable): string {
  let total = 0;
  for (const [, wt] of table) total += wt;
  let r = randf() * total;
  for (const [name, wt] of table) {
    r -= wt;
    if (r <= 0) return name;
  }
  return table[0][0];
}
