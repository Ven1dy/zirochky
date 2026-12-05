import type { MoveMode, ObstacleKind } from '../config/biomes';

/**
 * star / rainbow — classic. sticker — a rare album find (id = sticker id, config/stickers.ts).
 * shield / grow — power-up items floating like stars. turbo / ramp — flat road fixtures you drive over.
 */
export type PickupKind = 'star' | 'rainbow' | 'sticker' | 'shield' | 'grow' | 'turbo' | 'ramp';

export interface Pickup {
  kind: PickupKind;
  /** Sticker id (kind 'sticker'). */
  id?: string;
  /** Height above its normal spot (units, star rain): > 30 = still falling, can't be collected yet. */
  fall?: number;
  /** Fall speed (units/s) for star rain. */
  vy?: number;
  /** Star pattern id (gameplay/Patterns.ts) this star belongs to. */
  pat?: number;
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
