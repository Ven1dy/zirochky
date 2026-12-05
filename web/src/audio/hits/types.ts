import type { ObstacleKind } from '../../config/biomes';

/** One hit sound per obstacle kind; a rock in winter is a snow lump and gets its own. */
export type HitSfx = ObstacleKind | 'snowrock';

/** One candidate sound for an obstacle: a short label for the picker and a pure synth recipe. */
export interface HitVariant {
  readonly label: string;
  /** Raw mono samples at dsp.SR; loudness is normalised afterwards by dsp.finish(). */
  readonly make: () => Float32Array;
}

export type HitGroup<K extends HitSfx> = Record<K, readonly HitVariant[]>;
