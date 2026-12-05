/**
 * Extra one-shot sounds of the newer features (honk replies, power-ups, stickers, trips, road
 * events, weather...). Each feature keeps its recipes in its own file; ids must be unique across
 * files (prefix them with the feature, e.g. 'honk_cow', 'power_shield'). Everything is synthesised
 * locally with ../dsp — no recorded or generated files. Variants are picked by ear on `/?sfx`.
 */

import { finish } from '../dsp';
import { EVENTS_SFX } from './events';
import { HONK_SFX } from './honk';
import { PATTERNS_SFX } from './patterns';
import { POWERS_SFX } from './powers';
import { SHOP_SFX } from './shop';
import { STICKERS_SFX } from './stickers';
import { TRIP_SFX } from './trip';
import type { ExtraGroup } from './types';
import { WEATHER_SFX } from './weather';

export type { ExtraGroup, ExtraSound } from './types';

export const EXTRA_SFX: ExtraGroup = {
  ...HONK_SFX, ...PATTERNS_SFX, ...STICKERS_SFX, ...TRIP_SFX, ...POWERS_SFX, ...EVENTS_SFX, ...WEATHER_SFX, ...SHOP_SFX,
};

/** Chosen variant per extra sound (picked by ear on `/?sfx`); missing = 0. */
export const EXTRA_PICK: Partial<Record<string, number>> = {};

export const EXTRA_IDS = (): string[] => Object.keys(EXTRA_SFX);

/** Renders an extra sound, loudness-normalised; null if the id is unknown. */
export function renderExtra(id: string, variant = EXTRA_PICK[id] ?? 0): Float32Array | null {
  const s = EXTRA_SFX[id];
  if (!s || s.variants.length === 0) return null;
  const v = s.variants[Math.min(s.variants.length - 1, Math.max(0, variant))]!;
  return s.rmsDb === undefined ? finish(v.make()) : finish(v.make(), s.rmsDb);
}
