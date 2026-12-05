/**
 * The roadside rhythm: fences, marker posts, lamps, telegraph poles, street fronts, plus the
 * one-off landmarks (bridges over rivers, the lighthouse, the mountain viaduct with its train), and
 * the cyclists on the paths. Unlike the random decor it is a pure function of the world position
 * and the clock, rebuilt every frame.
 */

import { Biome } from '../config/biomes';
import { BIOME_LEN, RHYTHM, RIVER_W, VERGE, VIEW_DIST } from '../config/constants';
import { fposmod, hash, TAU } from '../core/math';
import { CAR_HALF, CENTRE_HALF, COUPLE_GAP, LOCO_BACK, SPAN_W } from '../render/art/decor/railway';
import type { FenceKind, FenceSpan, Placed } from './types';
import type { WorldState } from './WorldState';

export interface Rhythm {
  fences: FenceSpan[];
  posts: Placed[];
}

/** Viaduct spans on each side of the centre piece (reaches past the screen edges even far away). */
const SPANS = 7;
const TRAIN_REACH = CENTRE_HALF + SPANS * SPAN_W;

/** Cyclist streams per biome: road side, off from the road edge (on the path), speed along the road. */
const CYCLISTS: Partial<Record<Biome, readonly (readonly [-1 | 1, number, number])[]>> = {
  [Biome.Town]: [[1, 120, -120], [-1, 120, 105]],
  [Biome.Village]: [[-1, 214, -95], [-1, 214, 85]],
  [Biome.Kingdom]: [[1, 198, -100], [-1, 198, 95]],
};
/** One cyclist slot per this many road units of a stream; most slots stay empty. */
const CYCLE_GAP = 3200;

// The span / post objects are recycled between frames (only the first `used` entries of each pool
// are live; the layers read them within the frame and never keep them).
const fencePool: FenceSpan[] = [];
const postPool: Placed[] = [];
let fenceUsed = 0;
let postUsed = 0;

function addFence(out: FenceSpan[], kind: FenceKind, w: number, wb: number, side: -1 | 1, off: number, tint: number): void {
  let f = fencePool[fenceUsed];
  if (!f) fencePool[fenceUsed] = f = { kind, w, wb, side, off, tint };
  else {
    f.kind = kind;
    f.w = w;
    f.wb = wb;
    f.side = side;
    f.off = off;
    f.tint = tint;
  }
  fenceUsed++;
  out.push(f);
}

function addPost(
  out: Placed[], kind: string, w: number, side: -1 | 0 | 1, off: number, s: number, tint: number, ph: number, flip: boolean,
  biome: number, dx?: number, variant?: number,
): void {
  let p = postPool[postUsed];
  if (!p) postPool[postUsed] = p = { kind, w, side, off, s, tint, ph, flip, biome, dx, variant };
  else {
    p.kind = kind;
    p.w = w;
    p.side = side;
    p.off = off;
    p.s = s;
    p.tint = tint;
    p.ph = ph;
    p.flip = flip;
    p.biome = biome;
    p.dx = dx;
    p.variant = variant;
  }
  postUsed++;
  out.push(p);
}

export function buildRhythm(world: WorldState, w: number, out: Rhythm, clock = 0): Rhythm {
  const fences = out.fences;
  const posts = out.posts;
  fences.length = 0;
  posts.length = 0;
  fenceUsed = 0;
  postUsed = 0;

  const fence2 = (kind: FenceKind, wk: number, off: number, seed: number) => {
    const tint = fposmod(seed, 4);
    addFence(fences, kind, wk, wk + RHYTHM, -1, off, tint);
    addFence(fences, kind, wk, wk + RHYTHM, 1, off, tint);
  };
  const post = (kind: string, wk: number, side: -1 | 0 | 1, off: number, tint: number, s = 1) => {
    addPost(posts, kind, wk, side, off, s, tint, tint, false, world.biomeAt(wk));
  };

  const k0 = Math.floor((w - 250) / RHYTHM);
  const k1 = Math.floor((w + VIEW_DIST) / RHYTHM);
  for (let k = k0; k <= k1; k++) {
    const wk = k * RHYTHM;
    const mid = wk + RHYTHM * 0.5;
    const bi = world.biomeAt(mid);
    const wet = world.riverGap(mid) < RIVER_W * 0.5 + RHYTHM * 0.5 + 40;
    const m = fposmod(k, 20);
    switch (bi) {
      case Biome.Meadow:
        if (!wet && !world.inField(mid)) {
          if (m < 4) fence2('rail', wk, VERGE + 40, k);
          else if (m >= 10 && m < 13) fence2('hedge', wk, VERGE + 40, k);
        }
        if (fposmod(k, 2) === 0 && !wet) post('marker', wk, fposmod(k, 4) === 0 ? 1 : -1, VERGE * 0.5, 0);
        break;
      case Biome.Forest:
        if (!wet) post('marker', wk, fposmod(k, 2) === 0 ? 1 : -1, VERGE * 0.5, 0);
        break;
      case Biome.Mount:
        addFence(fences, 'guard', wk, wk + RHYTHM, 1, 22, 0);
        if (fposmod(k, 2) === 0) post('marker', wk, -1, VERGE * 0.5, 0);
        break;
      case Biome.Lake:
        if (fposmod(k, 2) === 0) post('lamp', wk, -1, VERGE + 24, 1);
        break;
      case Biome.Village:
        if (!wet && fposmod(k, 7) < 5) fence2('picket', wk, VERGE + 34, Math.floor(k / 7));
        if (fposmod(k, 2) === 0 && !wet) post('pole', wk + 2, -1, VERGE + 100, 0);
        break;
      case Biome.Farm:
        if (!wet && fposmod(k, 9) < 6) fence2('rail', wk, VERGE + 40, k);
        if (fposmod(k, 2) === 1 && !wet) post('marker', wk, fposmod(k, 4) === 1 ? 1 : -1, VERGE * 0.5, 0);
        break;
      case Biome.Town:
        post('building', wk + 60, -1, 300, fposmod(k * 7 + 3, 16));
        post('building', wk + 210, 1, 300, fposmod(k * 5 + 1, 16));
        post('lamp', wk, fposmod(k, 2) === 0 ? -1 : 1, VERGE + 22, 0);
        if (fposmod(k, 2) === 1) post('tree_pot', wk + 150, fposmod(k, 4) === 1 ? 1 : -1, VERGE + 118, fposmod(k, 5));
        if (fposmod(k, 8) === 4) post('bunting', wk + 100, 0, 0, 0);
        break;
      case Biome.Sea:
        addFence(fences, 'guard', wk, wk + RHYTHM, 1, 22, 0);
        if (fposmod(k, 2) === 0) post('lamp', wk, -1, VERGE + 24, 1);
        break;
      case Biome.Canyon:
        if (m < 3 || (m >= 11 && m < 13)) fence2('rail', wk, VERGE + 40, k);
        if (fposmod(k, 2) === 0) post('marker', wk, fposmod(k, 4) === 0 ? 1 : -1, VERGE * 0.5, 0);
        break;
      case Biome.Kingdom:
        if (m < 6 || (m >= 10 && m < 16)) fence2('hedge', wk, VERGE + 40, k);
        if (fposmod(k, 3) === 0) post('banner', wk + 40, fposmod(k, 6) === 0 ? -1 : 1, VERGE + 14, fposmod(Math.floor(k / 3), 5));
        break;
      case Biome.Candy:
        if (fposmod(k, 7) < 4) fence2('picket', wk, VERGE + 34, Math.floor(k / 7));
        if (fposmod(k, 2) === 0) post('candy_cane', wk + 20, fposmod(k, 4) === 0 ? -1 : 1, VERGE + 6, fposmod(k, 2), 0.8);
        break;
    }
  }

  // Landmarks: bridge rails over rivers, a lighthouse by the lake, a viaduct in the mountains.
  const e0 = Math.floor((w - 400) / BIOME_LEN);
  const e1 = Math.floor((w + VIEW_DIST) / BIOME_LEN);
  for (let k = e0; k <= e1; k++) {
    const rc = world.riverC(k);
    if (rc > -1e8 && rc - w > -400 && rc - w < VIEW_DIST + 200) {
      const hw = RIVER_W * 0.5 + 34;
      addFence(fences, 'bridge', rc - hw, rc + hw, -1, 14, 0);
      addFence(fences, 'bridge', rc - hw, rc + hw, 1, 14, 0);
    }
    const b = world.segBiome(k);
    if (b === Biome.Lake) {
      const lw = (k + 0.5) * BIOME_LEN;
      if (lw - w > -300 && lw - w < VIEW_DIST) post('lighthouse', lw, 1, 1150, 0, 1.25);
    }
    if (b === Biome.Sea) {
      const lw = (k + 0.7) * BIOME_LEN;
      if (lw - w > -300 && lw - w < VIEW_DIST) post('lighthouse', lw, 1, 1900, 0, 1.6);
    }
    if (b === Biome.Kingdom) {
      // The castle stands on its hill far to the left, seen for most of the stretch.
      const cw = (k + 0.55) * BIOME_LEN;
      if (cw - w > -300 && cw - w < VIEW_DIST + 2000) post('castle', cw, -1, 2600, 0, 2.2);
    }
    if (b === Biome.Mount) {
      const vw = (k + 0.45) * BIOME_LEN;
      if (vw - w > -300 && vw - w < VIEW_DIST) railway(vw, k);
    }
  }

  // Cyclists riding along the paths, some toward the hero (seen head-on), some away.
  const b0 = world.biomeAt(w);
  const b1 = world.biomeAt(w + VIEW_DIST);
  CYCLISTS[b0]?.forEach((st, i) => cyclists(st, b0, i));
  if (b1 !== b0) CYCLISTS[b1]?.forEach((st, i) => cyclists(st, b1, i));
  return out;

  function cyclists([side, off, v]: readonly [-1 | 1, number, number], biome: Biome, id: number): void {
    const base = v * clock;
    const j0 = Math.floor((w - 250 - base) / CYCLE_GAP) - 1;
    const j1 = Math.floor((w + VIEW_DIST - base) / CYCLE_GAP);
    for (let j = j0; j <= j1; j++) {
      const seed = j * 31 + id * 7 + biome * 101;
      if (hash(seed) > 0.6) continue;
      const wj = j * CYCLE_GAP + base + hash(seed + 1) * CYCLE_GAP * 0.5;
      if (wj - w < -250 || wj - w > VIEW_DIST) continue;
      if (world.biomeAt(wj) !== biome || world.riverGap(wj) < RIVER_W * 0.5 + 120) continue;
      addPost(
        posts, 'cyclist', wj, side, off + (hash(seed + 2) - 0.5) * 24, 0.95 + hash(seed + 3) * 0.15,
        Math.floor(hash(seed + 4) * 5), hash(seed + 5) * TAU, false, biome, undefined, v < 0 ? 0 : 1,
      );
    }
  }

  /** The viaduct across the whole view, and the train that crosses it while the hero drives up. */
  function railway(vw: number, k: number): void {
    const biome = world.biomeAt(vw);
    const piece = (kind: string, wk: number, dx: number, flip: boolean, tint = 0, ph = 0) =>
      addPost(posts, kind, wk, 0, 0, 1, tint, ph, flip, biome, dx);
    piece('viaduct', vw, 0, false);
    for (let i = 0; i < SPANS; i++) {
      piece('viaduct_span', vw, CENTRE_HALF + i * SPAN_W, false);
      piece('viaduct_span', vw, -CENTRE_HALF - i * SPAN_W, true);
    }
    // Every train is different: direction, speed, when it crosses and what it pulls.
    const h = (n: number) => hash(k * 17 + n);
    const dir = h(1) < 0.5 ? 1 : -1;
    const pace = 2.2 + h(2) * 1.8;
    const mid = 350 + h(3) * 1900;
    const dist = vw - w;
    // The train runs `pace` times the hero's way: far off it is beyond the screen edge, it crosses
    // the middle when the hero is `mid` units away, and rolls on out the other side.
    const front = dir * pace * (mid - dist);
    const kind = Math.floor(h(4) * 3);
    const cars: string[] = [];
    const n = 3 + Math.floor(h(5) * 3);
    for (let i = 0; i < n; i++) {
      if (kind === 0) cars.push('train_coach');
      else if (kind === 1) cars.push(h(10 + i) < 0.55 ? 'train_wagon' : 'train_tank');
      else cars.push(i < 2 ? 'train_coach' : 'train_wagon');
    }
    if (kind !== 0) cars.push('train_caboose');
    const tw = vw - 1;
    const ph = h(6) * TAU;
    const put = (kind: string, x: number, tint: number) => {
      if (Math.abs(x) < TRAIN_REACH + 300) piece(kind, tw, x, dir < 0, tint, ph);
    };
    put('train_loco', front, Math.floor(h(7) * 5));
    let back = LOCO_BACK + COUPLE_GAP + CAR_HALF;
    cars.forEach((car, i) => {
      put(car, front - dir * back, Math.floor(h(20 + i) * 5));
      back += CAR_HALF * 2 + COUPLE_GAP;
    });
  }
}
