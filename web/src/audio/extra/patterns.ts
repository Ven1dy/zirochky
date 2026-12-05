/** Extra sounds of the "patterns" feature (synthesised locally with ../dsp, a few variants each). */

import { add, bell, scale, seq } from '../dsp';
import type { HitVariant } from '../hits/types';
import type { ExtraGroup } from './types';

const v = (label: string, make: () => Float32Array): HitVariant => ({ label, make });

/** Rising run of bells: [start s, note Hz, gain]. */
const run = (notes: readonly (readonly [number, number, number])[], dur: number): Float32Array =>
  seq(...notes.map(([t, f, g]) => [t, bell(f, dur, 4), g] as const));

export const PATTERNS_SFX: ExtraGroup = {
  pattern_done: {
    name: 'Візерунок зібрано',
    variants: [
      v('дзвіночки вгору', () => run([[0, 784, 0.8], [0.09, 988, 0.8], [0.18, 1319, 0.9], [0.3, 1568, 1]], 0.6)),
      v('тріумф', () => add(run([[0, 659, 0.7], [0.1, 880, 0.8], [0.2, 1175, 0.9]], 0.5), seq([0.3, scale(bell(1760, 0.7, 3), 0.9)], [0.3, scale(bell(1319, 0.7, 3), 0.7)]))),
      v('цукерка', () => run([[0, 1047, 0.8], [0.07, 1319, 0.8], [0.14, 1568, 0.8], [0.21, 2093, 0.9], [0.3, 1568, 0.5], [0.36, 2093, 0.9]], 0.4)),
    ],
  },
  pattern_rain: {
    name: 'Зірковий дощ',
    variants: [
      v('мерехтіння', () => run([[0, 1568, 0.6], [0.08, 2093, 0.5], [0.15, 1760, 0.6], [0.24, 2349, 0.5], [0.34, 2093, 0.5], [0.45, 2637, 0.6]], 0.5)),
      v('спадна арфа', () => run([[0, 2637, 0.6], [0.07, 2093, 0.6], [0.14, 1760, 0.6], [0.21, 1568, 0.6], [0.28, 1319, 0.7], [0.4, 1047, 0.7]], 0.55)),
      v('хмаринка', () => run([[0, 880, 0.7], [0.12, 1175, 0.6], [0.24, 1480, 0.6], [0.36, 1760, 0.6], [0.5, 2349, 0.5]], 0.6)),
    ],
  },
};
