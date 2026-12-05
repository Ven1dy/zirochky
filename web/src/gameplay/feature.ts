/**
 * Plug-in contract for race features (star patterns, stickers, power-ups, road events, weather...).
 * Race owns one instance of each and calls these hooks; every method is optional. Features keep
 * their own state as public fields so render layers / the HUD can read it (e.g. race.powers.shieldT).
 */

import type { Race } from './Race';
import type { Obstacle, Pickup } from './types';

/** What a feature does with an obstacle contact: null = normal hit, 'pass' = no contact (e.g. jumping over), 'clear' = no hit and the obstacle is removed (shield pop, giant stomp). */
export type GuardResult = null | 'pass' | 'clear';

export interface RaceFeature {
  /** Fresh race (stars to zero). */
  reset?(race: Race): void;
  /** Every racing frame, after pickups/obstacles were processed. */
  update?(race: Race, dt: number): void;
  /** After a row was spawned at roadY (add pickups / obstacles / events around it). */
  afterRow?(race: Race, roadY: number, menuScroll: number): void;
  /** A non-star/non-rainbow pickup reached the hero (x/y = screen position). Return true if handled. */
  pickup?(race: Race, it: Pickup, x: number, y: number): boolean;
  /** The hero is about to touch an obstacle. */
  guard?(race: Race, ob: Obstacle): GuardResult;
}
