/** Biomes follow each other along the road; each has its own roadside scenes and obstacles. */

import { t } from '../i18n';

export const Biome = {
  Meadow: 0,
  Forest: 1,
  Mount: 2,
  Lake: 3,
  Village: 4,
  Farm: 5,
  Town: 6,
  Sea: 7,
  Canyon: 8,
  Kingdom: 9,
  Candy: 10,
} as const;
export type Biome = (typeof Biome)[keyof typeof Biome];
export const BIOME_COUNT = 11;
/** Biome names in the current language; elements are getters, so read them at use time. */
export const BIOME_NAMES: readonly string[] = (() => {
  const keys = [
    'world.biomeMeadow', 'world.biomeForest', 'world.biomeMount', 'world.biomeLake', 'world.biomeVillage',
    'world.biomeFarm', 'world.biomeTown', 'world.biomeSea', 'world.biomeCanyon', 'world.biomeKingdom', 'world.biomeCandy',
  ] as const;
  const a: string[] = [];
  keys.forEach((k, i) => Object.defineProperty(a, i, { enumerable: true, get: () => t(k) }));
  return a;
})();
/** The order biome stretches follow each other along the road (then it repeats). */
export const BIOME_ORDER: readonly Biome[] = [
  Biome.Meadow, Biome.Forest, Biome.Sea, Biome.Mount, Biome.Canyon, Biome.Lake, Biome.Village, Biome.Kingdom,
  Biome.Farm, Biome.Candy, Biome.Town,
];
/** Biomes with open water on the right of the road (sand strip, then water). */
export const WET_RIGHT: readonly Biome[] = [Biome.Lake, Biome.Sea];

/** Far hills / near hills per biome: base, wave 1, wave 2 (px above the horizon). */
export const HILLS: readonly (readonly number[])[] = [
  [54, 24, 12, 24, 15, 7],
  [62, 16, 8, 30, 10, 6],
  [50, 18, 10, 28, 14, 8],
  [40, 16, 8, 16, 10, 5],
  [52, 22, 12, 24, 14, 7],
  [44, 14, 8, 20, 10, 5],
  [46, 16, 8, 20, 10, 6],
  [34, 12, 6, 16, 8, 4],
  [58, 20, 10, 26, 12, 6],
  [60, 22, 12, 28, 14, 7],
  [58, 26, 12, 30, 16, 8],
];

/** Mountain peaks on the backdrop: x as a share of the width, height in px. */
export const PEAKS: readonly [number, number][] = [
  [0.02, 118], [0.13, 150], [0.26, 104], [0.39, 138], [0.52, 112], [0.64, 96], [0.76, 84], [0.88, 104], [1.0, 92],
];

export type WeightTable = readonly (readonly [string, number])[];

/** Scenes by the road and further out: [name, weight]; "" leaves the lot empty. */
export const NEAR_SCENES: readonly WeightTable[] = [
  [['', 3], ['tree', 4], ['bushes', 2], ['flowers', 3], ['rock', 1], ['bunny', 1], ['mushrooms', 1]],
  [['', 0.5], ['edge', 8], ['clearing', 2], ['bushes', 1]],
  [['', 2], ['rocks', 3], ['pines', 4], ['alpine', 1]],
  [['', 2], ['beach', 3], ['reeds', 1], ['bushes', 1], ['tree', 2]],
  [['', 3], ['homestead', 5], ['garden', 1], ['orchard', 1]],
  [['', 3], ['sunrow', 3], ['wheat', 2], ['haybales', 1]],
  [['', 6], ['bench', 1], ['hydrant', 1]],
  [['', 2], ['palms', 4], ['beach_huts', 2], ['lifeguard', 1], ['dunes', 2], ['beach', 2]],
  [['', 3], ['cacti', 5], ['red_rocks', 2], ['desert_bits', 2], ['tumble', 1]],
  [['', 3], ['topiaries', 3], ['fountain', 1], ['tents', 2], ['unicorn', 1], ['well_crown', 1], ['bushes', 1]],
  [['', 2], ['lollipops', 4], ['canes', 2], ['gumdrops', 2], ['cupcake', 1], ['marshmallows', 1]],
];
export const FAR_SCENES: readonly WeightTable[] = [
  [['', 3], ['copse', 2], ['tree_row', 2], ['lone_tree', 2], ['farmhouse', 1]],
  [['', 0.2], ['woods', 6]],
  [['', 2], ['pine_group', 4], ['boulders', 2], ['cabin', 1], ['waterfall', 1]],
  [['', 4], ['tree_row', 2], ['lone_tree', 1], ['lake_house', 1]],
  [['', 3], ['orchard_far', 2], ['haystacks', 1], ['windmill', 1], ['lone_tree', 1], ['farmhouse', 1]],
  [['', 2], ['pasture', 2], ['flock', 2], ['farmstead', 1], ['hay_far', 1], ['tree_row', 1]],
  [['', 1]],
  [['', 3], ['palm_grove', 3], ['beach_huts', 1]],
  [['', 3], ['cacti_far', 3], ['wagon', 1], ['windpump', 1], ['camels', 1], ['red_rocks', 1]],
  [['', 3], ['tower', 2], ['tent_camp', 2], ['carriage', 1], ['orchard_far', 1], ['unicorns', 1]],
  [['', 2], ['ginger_house', 3], ['lollipop_grove', 2], ['cupcakes', 1], ['donut', 1]],
];
/**
 * Panorama: big scenes far out from the road (1500-6000 units) that fill the open land and give the
 * strongest parallax as they slide by. One pick per lot and side, most lots stay empty.
 */
export const VAST_SCENES: readonly WeightTable[] = [
  [['', 5], ['knoll', 3], ['big_tree', 2], ['woodland', 2], ['village_far', 1], ['pond', 1], ['balloon', 1], ['birds', 1], ['turbines', 1]],
  [['', 3], ['woodland', 6], ['knoll', 2], ['birds', 1], ['pond', 1]],
  [['', 4], ['woodland', 4], ['knoll', 2], ['boulders_far', 2], ['birds', 1]],
  [['', 5], ['woodland', 2], ['village_far', 2], ['church', 1], ['knoll', 2], ['balloon', 1]],
  [['', 5], ['village_far', 3], ['church', 1], ['orchard_rows', 2], ['knoll', 2], ['pond', 1], ['balloon', 1], ['windmill', 1]],
  [['', 5], ['turbines', 2], ['orchard_rows', 2], ['tractor', 1], ['knoll', 2], ['big_tree', 1], ['farmstead', 1], ['balloon', 1]],
  [['', 3], ['blocks_far', 6]],
  [['', 4], ['knoll', 2], ['palm_grove', 3], ['village_far', 1], ['birds', 1]],
  [['', 3], ['mesa', 4], ['arch', 1], ['red_rocks_far', 2], ['cacti_far', 1]],
  [['', 4], ['tower', 2], ['knoll', 3], ['woodland', 2], ['balloon', 2]],
  [['', 3], ['ice_cream', 2], ['candy_hill', 4], ['donut', 1], ['balloon', 2], ['lollipop_grove', 1]],
];
/** The meadow's flower field, and the open water on the right of the lake road. */
export const FIELD_NEAR: WeightTable = [['', 3], ['field_flowers', 2]];
export const FIELD_FAR: WeightTable = [['', 4], ['field_tree', 2]];
export const WATER_NEAR: WeightTable = [['', 4], ['reeds', 3], ['ducks', 1]];
export const WATER_FAR: WeightTable = [['', 4], ['boat', 3], ['buoys', 1], ['islet', 1]];
export const WATER_VAST: WeightTable = [['', 5], ['yacht', 2], ['islet', 1]];
export const SEA_NEAR: WeightTable = [['', 4], ['buoys', 1], ['gulls', 1]];
export const SEA_FAR: WeightTable = [['', 3], ['yacht', 3], ['boat', 2], ['buoys', 1]];
export const SEA_VAST: WeightTable = [['', 3], ['ship', 2], ['island', 2], ['yacht', 2]];
/** Things on the sand strip between the road and the sea. */
export const SAND_BITS: WeightTable = [['', 3], ['shells', 2], ['sandcastle', 2], ['dune_grass', 2]];
/** Landmark scenes: at most this many per biome stretch. */
export const LANDMARKS: Readonly<Record<string, number>> = {
  windmill: 2, farmstead: 2, farmhouse: 2, cabin: 2, waterfall: 1, lake_house: 2, islet: 2,
  church: 1, castle: 1, village_far: 3, ice_cream: 2, arch: 1, ship: 2, lifeguard: 2, fountain: 2, wagon: 2,
  windpump: 2, carriage: 1, turbines: 2, tractor: 2, balloon: 3, island: 2,
};

/** Obstacles per biome. */
export const OB_SETS: readonly (readonly ObstacleKind[])[] = [
  ['puddle', 'ball', 'molehill'],
  ['log', 'hedgehog', 'leaves'],
  ['rock', 'goat', 'barrier'],
  ['puddle', 'ducks', 'ring'],
  ['geese', 'barrow', 'hay'],
  ['pumpkin', 'piglet', 'sheep'],
  ['blocks', 'barrier', 'balloons', 'cone'],
  ['crab', 'ball', 'ring', 'puddle'],
  ['tumbleweed', 'rock', 'cone', 'barrier'],
  ['chest', 'balloons', 'barrier', 'hay'],
  ['candy', 'balloons', 'blocks', 'ball'],
];

export type ObstacleKind =
  | 'puddle' | 'ball' | 'molehill' | 'log' | 'hedgehog' | 'leaves' | 'rock' | 'goat' | 'barrier'
  | 'ducks' | 'ring' | 'geese' | 'barrow' | 'hay' | 'pumpkin' | 'piglet' | 'sheep' | 'blocks'
  | 'balloons' | 'cone' | 'snowman' | 'crab' | 'tumbleweed' | 'chest' | 'candy';

export const OB_MOVERS: readonly ObstacleKind[] = ['ball', 'goat', 'ducks', 'geese', 'sheep', 'crab', 'tumbleweed'];
/** pace: amble between two lanes; cross: wait on the verge then cross; bounce: roll verge to verge forever. */
export type MoveMode = 'pace' | 'cross' | 'roll' | 'bounce';
export const OB_MODE: Partial<Record<ObstacleKind, MoveMode>> = {
  goat: 'pace', sheep: 'pace', ducks: 'cross', geese: 'cross', ball: 'bounce', crab: 'pace', tumbleweed: 'bounce',
};
/** Crossing speed in lanes per second. */
export const OB_RATE: Partial<Record<ObstacleKind, number>> = { ducks: 0.6, geese: 0.8, ball: 1.25, hedgehog: 1.35, tumbleweed: 0.9 };
/** Soft ones never hurt (no wobble / blink). */
export const OB_SOFT: readonly ObstacleKind[] = ['puddle', 'leaves', 'hay', 'balloons'];
/** Ground shadow radius per obstacle. */
export const OB_SHADOW: Partial<Record<ObstacleKind, number>> = {
  molehill: 44, log: 46, hedgehog: 40, leaves: 46, rock: 40, goat: 32, ring: 42, geese: 26, barrow: 40, hay: 32,
  pumpkin: 34, sheep: 30, blocks: 32, barrier: 46, balloons: 16, cone: 28, snowman: 28,
  crab: 34, tumbleweed: 26, chest: 38, candy: 42,
};
