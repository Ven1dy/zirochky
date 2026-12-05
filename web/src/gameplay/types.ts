import type { MoveMode, ObstacleKind } from '../config/biomes';

export interface Pickup {
  kind: 'star' | 'rainbow';
  lane: number;
  /** Road position (units); distance ahead = roadY - race.road. */
  roadY: number;
  /** 0..1 while the rainbow magnet pulls it to the hero. */
  pull: number;
}

export interface Obstacle {
  kind: ObstacleKind;
  /** Home lane and the star-free lane pacers amble to. */
  lane: number;
  to: number;
  roadY: number;
  /** Random seed 0..1. */
  sd: number;
  /** Current (fractional) lane position. */
  lx: number;
  /** -1 facing left, 1 right. */
  face: number;
  mv: MoveMode | null;
  t: number;
  dir: number;
  x0: number;
  rate: number;
  frac: number;
  go: boolean;
  walking: boolean;
  /** Already reacted, stays on the road (puddle, molehill, piglet). */
  hit: boolean;
}
