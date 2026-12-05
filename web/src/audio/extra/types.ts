import type { HitVariant } from '../hits/types';

/** id -> candidate recipes (first = default unless EXTRA_PICK says otherwise) + a Ukrainian name for the picker. */
export interface ExtraSound {
  readonly name: string;
  readonly variants: readonly HitVariant[];
  /** Loudness target for dsp.finish, K-weighted (default HIT_RMS_DB = -17). Quieter ambience: e.g. -24. */
  readonly rmsDb?: number;
}

export type ExtraGroup = Record<string, ExtraSound>;
