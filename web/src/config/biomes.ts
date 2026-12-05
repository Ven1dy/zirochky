/** Biomes follow each other along the road; each has its own roadside scenes and obstacles. */

export const Biome = {
  Meadow: 0,
  Forest: 1,
  Mount: 2,
  Lake: 3,
  Village: 4,
  Farm: 5,
  Town: 6,
} as const;
export type Biome = (typeof Biome)[keyof typeof Biome];
export const BIOME_COUNT = 7;
export const BIOME_NAMES = ['Луг', 'Ліс', 'Гори', 'Озеро', 'Село', 'Ферма', 'Місто'] as const;

/** Far hills / near hills per biome: base, wave 1, wave 2 (px above the horizon). */
export const HILLS: readonly (readonly number[])[] = [
  [54, 24, 12, 24, 15, 7],
  [62, 16, 8, 30, 10, 6],
  [50, 18, 10, 28, 14, 8],
  [40, 16, 8, 16, 10, 5],
  [52, 22, 12, 24, 14, 7],
  [44, 14, 8, 20, 10, 5],
  [46, 16, 8, 20, 10, 6],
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
];
export const FAR_SCENES: readonly WeightTable[] = [
  [['', 3], ['copse', 2], ['tree_row', 2], ['lone_tree', 2], ['farmhouse', 1]],
  [['', 0.2], ['woods', 6]],
  [['', 2], ['pine_group', 4], ['boulders', 2], ['cabin', 1], ['waterfall', 1]],
  [['', 4], ['tree_row', 2], ['lone_tree', 1], ['lake_house', 1]],
  [['', 3], ['orchard_far', 2], ['haystacks', 1], ['windmill', 1], ['lone_tree', 1], ['farmhouse', 1]],
  [['', 2], ['pasture', 2], ['flock', 2], ['farmstead', 1], ['hay_far', 1], ['tree_row', 1]],
  [['', 1]],
];
/** The meadow's flower field, and the open water on the right of the lake road. */
export const FIELD_NEAR: WeightTable = [['', 3], ['field_flowers', 2]];
export const FIELD_FAR: WeightTable = [['', 4], ['field_tree', 2]];
export const WATER_NEAR: WeightTable = [['', 4], ['reeds', 3], ['ducks', 1]];
export const WATER_FAR: WeightTable = [['', 4], ['boat', 3], ['buoys', 1], ['islet', 1]];
/** Landmark scenes: at most this many per biome stretch. */
export const LANDMARKS: Readonly<Record<string, number>> = {
  windmill: 2, farmstead: 2, farmhouse: 2, cabin: 2, waterfall: 1, lake_house: 2, islet: 2,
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
];

export type ObstacleKind =
  | 'puddle' | 'ball' | 'molehill' | 'log' | 'hedgehog' | 'leaves' | 'rock' | 'goat' | 'barrier'
  | 'ducks' | 'ring' | 'geese' | 'barrow' | 'hay' | 'pumpkin' | 'piglet' | 'sheep' | 'blocks'
  | 'balloons' | 'cone' | 'snowman';

export const OB_MOVERS: readonly ObstacleKind[] = ['ball', 'goat', 'ducks', 'geese', 'sheep'];
/** pace: amble between two lanes; cross: wait on the verge then cross; bounce: roll verge to verge forever. */
export type MoveMode = 'pace' | 'cross' | 'roll' | 'bounce';
export const OB_MODE: Partial<Record<ObstacleKind, MoveMode>> = { goat: 'pace', sheep: 'pace', ducks: 'cross', geese: 'cross', ball: 'bounce' };
/** Crossing speed in lanes per second. */
export const OB_RATE: Partial<Record<ObstacleKind, number>> = { ducks: 0.6, geese: 0.8, ball: 1.25, hedgehog: 1.35 };
/** Soft ones never hurt (no wobble / blink). */
export const OB_SOFT: readonly ObstacleKind[] = ['puddle', 'leaves', 'hay', 'balloons'];
/** Ground shadow radius per obstacle. */
export const OB_SHADOW: Partial<Record<ObstacleKind, number>> = {
  molehill: 44, log: 46, hedgehog: 40, leaves: 46, rock: 40, goat: 32, ring: 42, geese: 26, barrow: 40, hay: 32,
  pumpkin: 34, sheep: 30, blocks: 32, barrier: 46, balloons: 16, cone: 28, snowman: 28,
};
