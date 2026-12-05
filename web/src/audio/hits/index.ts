/**
 * Obstacle hit sounds: every obstacle has its own synthesised reaction (ducks quack crossly, a rock
 * clonks, a hedgehog huffs…). Each has a few candidate recipes; HIT_PICK says which one the game uses
 * (chosen by ear on the `?sfx` page). Everything is made locally — no recorded or generated files.
 */

import { finish } from '../dsp';
import { ANIMAL_HITS } from './animals';
import { SOFT_HITS } from './soft';
import { THING_HITS } from './things';
import type { HitSfx, HitVariant } from './types';

export type { HitSfx, HitVariant } from './types';

export const HIT_VARIANTS: Record<HitSfx, readonly HitVariant[]> = { ...ANIMAL_HITS, ...THING_HITS, ...SOFT_HITS };

/** Chosen variant per sound (index into HIT_VARIANTS, picked by ear on the `?sfx` page); missing = 0. */
export const HIT_PICK: Partial<Record<HitSfx, number>> = {
  ducks: 1, goat: 2, sheep: 2, piglet: 1, hedgehog: 2, molehill: 2, crab: 1,
  log: 1, barrier: 2, barrow: 1, pumpkin: 2,
  hay: 1, snowman: 1,
};

/** Names for the `?sfx` picker page. */
export const HIT_NAMES: Record<HitSfx, string> = {
  ducks: 'Качечки', geese: 'Гуси', goat: 'Коза', sheep: 'Вівця', piglet: 'Порося', hedgehog: 'Їжачок',
  molehill: 'Кріт', crab: 'Краб',
  rock: 'Камінь', log: 'Колода', barrier: "Бар'єр", cone: 'Конус', blocks: 'Кубики', barrow: 'Тачка з яблуками',
  pumpkin: 'Гарбуз', chest: 'Скриня',
  puddle: 'Калюжа', leaves: 'Листя', hay: 'Сіно з курчам', tumbleweed: 'Перекотиполе', balloons: 'Кульки',
  ball: "М'яч", ring: 'Надувне коло', candy: 'Цукерка', snowman: 'Сніговик', snowrock: 'Сніжна грудка',
};

export const HIT_IDS = Object.keys(HIT_VARIANTS) as HitSfx[];

/** Renders a hit sound, loudness-normalised. variant defaults to the picked one. */
export function renderHit(name: HitSfx, variant = HIT_PICK[name] ?? 0): Float32Array {
  const list = HIT_VARIANTS[name];
  const v = list[Math.min(list.length - 1, Math.max(0, variant))]!;
  return finish(v.make());
}
