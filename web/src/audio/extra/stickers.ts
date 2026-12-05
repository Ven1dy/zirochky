/** Extra sounds of the "stickers" feature (synthesised locally with ../dsp, a few variants each). */

import { add, amp, bell, decay, osc, scale, seq } from '../dsp';
import type { ExtraGroup } from './types';

const hz = (semi: number): number => 440 * 2 ** ((semi - 9) / 12); // semitones above C4

/** Soft glassy note: sine + octave, quick decay. */
function chime(f: number, dur: number): Float32Array {
  return add(decay(osc('sine', dur, { f }), 6), scale(decay(osc('sine', dur, { f: f * 2 }), 9), 0.4));
}

/** Rising arpeggio of bells ending in a held sparkly chord. */
function fanfare(notes: readonly number[], step: number, tail: number): Float32Array {
  const clips: (readonly [number, Float32Array, number?])[] = notes.map((n, i) => [i * step, bell(hz(n), 0.7, 4), 0.8] as const);
  const t = notes.length * step;
  for (const n of [notes[notes.length - 1]!, notes[notes.length - 1]! + 4, notes[notes.length - 1]! + 7]) {
    clips.push([t, amp(chime(hz(n), tail), [[0, 0], [0.01, 1], [tail, 0]]), 0.5]);
  }
  return seq(...clips);
}

export const STICKERS_SFX: ExtraGroup = {
  sticker_new: {
    name: 'Нова наліпка',
    variants: [
      { label: 'арпеджіо', make: () => fanfare([0, 4, 7, 12, 16], 0.09, 0.9) },
      { label: 'вище', make: () => fanfare([4, 7, 11, 16, 19], 0.08, 1) },
      { label: 'мажор+', make: () => fanfare([0, 4, 7, 9, 12, 16], 0.07, 0.9) },
    ],
  },
  sticker_again: {
    name: 'Ще одна наліпка',
    variants: [
      { label: 'дзинь-дзинь', make: () => seq([0, bell(hz(12), 0.4, 6)], [0.1, bell(hz(16), 0.5, 6), 0.9]) },
      { label: 'вгору', make: () => seq([0, bell(hz(7), 0.4, 6)], [0.08, bell(hz(14), 0.5, 6), 0.9]) },
      { label: 'трель', make: () => seq([0, chime(hz(16), 0.3)], [0.07, chime(hz(19), 0.35), 0.9], [0.14, chime(hz(24), 0.4), 0.8]) },
    ],
  },
};
