/**
 * The roadside rhythm: fences, marker posts, lamps, telegraph poles, street fronts, plus the
 * one-off landmarks (bridges over rivers, the lighthouse, the mountain viaduct). Unlike the random
 * decor it is a pure function of the world position, rebuilt every frame.
 */

import { Biome } from '../config/biomes';
import { BIOME_LEN, RHYTHM, RIVER_W, VERGE, VIEW_DIST } from '../config/constants';
import { fposmod } from '../core/math';
import type { FenceKind, FenceSpan, Placed } from './types';
import type { WorldState } from './WorldState';

export interface Rhythm {
  fences: FenceSpan[];
  posts: Placed[];
}

export function buildRhythm(world: WorldState, w: number, out: Rhythm): Rhythm {
  const fences = out.fences;
  const posts = out.posts;
  fences.length = 0;
  posts.length = 0;

  const fence2 = (kind: FenceKind, wk: number, off: number, seed: number) => {
    for (const side of [-1, 1] as const) fences.push({ kind, w: wk, wb: wk + RHYTHM, side, off, tint: fposmod(seed, 4) });
  };
  const post = (kind: string, wk: number, side: -1 | 0 | 1, off: number, tint: number, s = 1) => {
    posts.push({ kind, w: wk, side, off, s, tint, ph: tint, flip: false, biome: world.biomeAt(wk) });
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
        fences.push({ kind: 'guard', w: wk, wb: wk + RHYTHM, side: 1, off: 22, tint: 0 });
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
    }
  }

  // Landmarks: bridge rails over rivers, a lighthouse by the lake, a viaduct in the mountains.
  const e0 = Math.floor((w - 400) / BIOME_LEN);
  const e1 = Math.floor((w + VIEW_DIST) / BIOME_LEN);
  for (let k = e0; k <= e1; k++) {
    const rc = world.riverC(k);
    if (rc > -1e8 && rc - w > -400 && rc - w < VIEW_DIST + 200) {
      const hw = RIVER_W * 0.5 + 34;
      for (const side of [-1, 1] as const) fences.push({ kind: 'bridge', w: rc - hw, wb: rc + hw, side, off: 14, tint: 0 });
    }
    const b = world.segBiome(k);
    if (b === Biome.Lake) {
      const lw = (k + 0.5) * BIOME_LEN;
      if (lw - w > -300 && lw - w < VIEW_DIST) post('lighthouse', lw, 1, 1150, 0, 1.25);
    }
    if (b === Biome.Mount) {
      const vw = (k + 0.45) * BIOME_LEN;
      if (vw - w > -300 && vw - w < VIEW_DIST) post('viaduct', vw, 0, 0, 0);
    }
  }
  return out;
}
