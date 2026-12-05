/** What every render layer gets each frame. Layers read it; they never change game state. */

import type { HonkReact } from '../world/HonkReact';
import type { View } from '../world/View';
import type { WorldState } from '../world/WorldState';
import type { FenceSpan, Placed } from '../world/types';

export interface FrameCtx {
  view: View;
  world: WorldState;
  /** World position (road units travelled; menu scroll included). */
  w: number;
  dt: number;
  /** Seconds since start. */
  clock: number;
  /** The hero runs (animals, kid): the road is a sandy path with footprints instead of tarmac. */
  run: boolean;
  /** Racing (false in the menu). */
  racing: boolean;
  /** Honk replies: hop / flutter offsets of animals and people. */
  honk: HonkReact;
  /** Hero ground position in screen px. */
  heroX: number;
  heroY: number;
  /** 0..1 speed (0 cruising, 1 top). */
  speed01: number;
  /** Roadside rhythm this frame: fences along the road and posts (poles, lamps...). */
  fences: readonly FenceSpan[];
  posts: readonly Placed[];
}
