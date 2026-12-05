/**
 * Contract between the art modules (pure drawing code) and the renderer.
 *
 * Every piece of art is a "sticker": a function that draws with a {@link Pen} in its own local
 * coordinates. The origin (0, 0) is the point where the thing touches the ground; y grows DOWN, so
 * everything above the ground has negative y. 1 unit = 1 px when the thing stands at the hero's
 * depth (perspective scale 1). These are exactly the coordinates of the Godot `_d_*` / `_ob_*`
 * functions, so those can be ported number for number.
 *
 * The renderer bakes each (kind, variant) once into a texture and then draws it as a sprite, so art
 * functions can be as detailed as they like: they never run per frame.
 */

import type { SeasonId, ThemeColors } from '../../config/themes';
import type { Pen } from './Pen';

export interface ArtCtx {
  /** 0..4 colour variant (buildings use 0..15). Entries with `tints: 1` always get 0. */
  tint: number;
  /** Free extra parameter of a kind (e.g. block colour index, "head only" flag); 0 by default. */
  variant: number;
  /** Animation frame, 0..frames-1 (see {@link ArtEntry.frames}). */
  frame: number;
  season: SeasonId;
  /** season === 'winter': add snow caps, swap flowers for drifts, etc. */
  winter: boolean;
  /** Night variant (only baked for entries with `night: true`): windows lit, lamps glowing. */
  night: boolean;
  /** Season foliage, darkest to lightest (Godot `_leaf(i)`). */
  leaf: readonly [number, number, number, number];
  /** Season palette (Godot `_tc(key)`). */
  theme: ThemeColors;
}

export type ArtFn = (p: Pen, c: ArtCtx) => void;

export interface ArtPart {
  /** Registry key of the child art (baked separately). */
  key: string;
  /** Position of the child's origin in the parent's local units. */
  x: number;
  y: number;
  /** Spin speed in rad/s around the child's origin (windmill blades). */
  spin?: number;
}

export interface ArtEntry {
  draw: ArtFn;
  /** Ground shadow ellipse half-width (height = 0.28 of it); 0 or missing = no shadow. */
  shadow?: number;
  /** Number of distinct tint variants the art reacts to (default 1: tint ignored). */
  tints?: number;
  /** Number of distinct `variant` values (default 1). */
  variants?: number;
  /** Animation frames (default 1) cycled at `fps` (default 4). */
  frames?: number;
  fps?: number;
  /** Uses ctx.leaf / ctx.theme / ctx.season, so it is re-baked per season. */
  seasonal?: boolean;
  /** Has a separate night look (lit windows, glowing lamp). */
  night?: boolean;
  /** Cheap transform animation applied by the renderer. bob: up-down; float: bob + rock (water); sway: rock. */
  anim?: 'bob' | 'float' | 'sway';
  /** Child sprites drawn on top (e.g. spinning windmill blades). */
  parts?: readonly ArtPart[];
  /** Line weight of the ink outline in local units (default 3.4; obstacles use 3.6). */
  ink?: number;
}

export type ArtRegistry = Readonly<Record<string, ArtEntry>>;
