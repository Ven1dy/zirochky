/** Things placed along the road. */

/** One decor thing (tree, house, lamp...) at a world position. */
export interface Placed {
  /** Art registry key (see render/art). "grove" = a small cluster of trees laid out by the renderer. */
  kind: string;
  /** World position along the road. */
  w: number;
  /** -1 left, 1 right, 0 centred over the road. */
  side: -1 | 0 | 1;
  /** Distance out from the road edge (flat units). */
  off: number;
  /** Size factor. */
  s: number;
  tint: number;
  /** Phase 0..TAU for animations. */
  ph: number;
  flip: boolean;
  /** Biome the thing was placed in. */
  biome: number;
  /** Out in the distance (off > 1300): may use a coarser texture. */
  far?: boolean;
  /** Extra flat sideways shift (centred things, e.g. viaduct pieces and the train). */
  dx?: number;
  /** Art variant (e.g. a cyclist seen from the front or the back). */
  variant?: number;
}

export type FenceKind = 'picket' | 'rail' | 'guard' | 'bridge' | 'hedge';

/** A fence running along the road from w to wb. */
export interface FenceSpan {
  kind: FenceKind;
  w: number;
  wb: number;
  side: -1 | 1;
  off: number;
  tint: number;
}
