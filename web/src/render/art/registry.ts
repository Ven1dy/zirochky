/** All sticker art, merged into the two registries the texture bank serves. */

import { CANDY_ART } from './decor/candy';
import { CANYON_ART } from './decor/canyon';
import { COAST_ART } from './decor/coast';
import { KINGDOM_ART } from './decor/kingdom';
import { NATURE_ART } from './decor/nature';
import { PANORAMA_ART } from './decor/panorama';
import { STRUCTURE_ART } from './decor/structures';
import { OBSTACLE_ART_A } from './obstacles/partA';
import { OBSTACLE_ART_B } from './obstacles/partB';
import { OBSTACLE_ART_C } from './obstacles/partC';
import { SKY_ART } from './sky';
import type { ArtRegistry } from './types';

/** Roadside decor (origin = ground point). */
export const DECOR_ART: ArtRegistry = {
  ...NATURE_ART, ...STRUCTURE_ART, ...PANORAMA_ART, ...COAST_ART, ...CANYON_ART, ...KINGDOM_ART, ...CANDY_ART,
};

/** Road obstacles are served as "ob:<kind>" (their names overlap decor); flyers keep "fly_*". */
const obstacles = (r: ArtRegistry): ArtRegistry =>
  Object.fromEntries(Object.entries(r).map(([k, e]) => [k.startsWith('fly_') ? k : `ob:${k}`, e]));

/** Obstacles, flyers, stars and sky stickers. */
export const ITEM_ART: ArtRegistry = { ...obstacles(OBSTACLE_ART_A), ...obstacles(OBSTACLE_ART_B), ...obstacles(OBSTACLE_ART_C), ...SKY_ART };

if (import.meta.env.DEV) {
  const dup = Object.keys(DECOR_ART).filter((k) => k in ITEM_ART);
  if (dup.length) console.warn('art keys defined twice (item art wins):', dup);
}
