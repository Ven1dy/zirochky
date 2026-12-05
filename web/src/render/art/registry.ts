/** All sticker art, merged into the two registries the texture bank serves. */

import { CANDY_ART } from './decor/candy';
import { CANYON_ART } from './decor/canyon';
import { COAST_ART } from './decor/coast';
import { CYCLIST_ART } from './decor/cyclist';
import { KINGDOM_ART } from './decor/kingdom';
import { NATURE_ART } from './decor/nature';
import { PANORAMA_ART } from './decor/panorama';
import { RAILWAY_ART } from './decor/railway';
import { STRUCTURE_ART } from './decor/structures';
import { EVENTS_ART } from './features/events';
import { HONK_ART } from './features/honk';
import { PATTERNS_ART } from './features/patterns';
import { POWERS_ART } from './features/powers';
import { STICKERS_ART } from './features/stickers';
import { TRIP_ART } from './features/trip';
import { WEATHER_ART } from './features/weather';
import { OBSTACLE_ART_A } from './obstacles/partA';
import { OBSTACLE_ART_B } from './obstacles/partB';
import { OBSTACLE_ART_C } from './obstacles/partC';
import { SKY_ART } from './sky';
import type { ArtRegistry } from './types';

/** Roadside decor (origin = ground point). */
export const DECOR_ART: ArtRegistry = {
  ...NATURE_ART, ...STRUCTURE_ART, ...PANORAMA_ART, ...COAST_ART, ...CANYON_ART, ...KINGDOM_ART, ...CANDY_ART,
  ...RAILWAY_ART, ...CYCLIST_ART,
};

/** Road obstacles are served as "ob:<kind>" (their names overlap decor); flyers keep "fly_*". */
const obstacles = (r: ArtRegistry): ArtRegistry =>
  Object.fromEntries(Object.entries(r).map(([k, e]) => [k.startsWith('fly_') ? k : `ob:${k}`, e]));

/** Obstacles, flyers, stars and sky stickers. */
export const ITEM_ART: ArtRegistry = {
  ...obstacles(OBSTACLE_ART_A), ...obstacles(OBSTACLE_ART_B), ...obstacles(OBSTACLE_ART_C), ...SKY_ART,
  // Newer features keep their own prefixes: pk: st: ev: dest: pt: hk: wx:
  ...POWERS_ART, ...STICKERS_ART, ...EVENTS_ART, ...TRIP_ART, ...PATTERNS_ART, ...HONK_ART, ...WEATHER_ART,
};

if (import.meta.env.DEV) {
  const dup = Object.keys(DECOR_ART).filter((k) => k in ITEM_ART);
  if (dup.length) console.warn('art keys defined twice (item art wins):', dup);
}
