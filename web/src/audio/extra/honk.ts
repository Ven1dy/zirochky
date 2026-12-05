/** Extra sounds of the "honk" feature: the roadside animals answer the hero (synthesised locally with ../dsp, a few variants each). */

import { add, amp, biquad, drive, formant, noise, osc, scale, seq, syllable, vowels } from '../dsp';
import type { Curve, Vowel } from '../dsp';
import type { HitVariant } from '../hits/types';
import type { ExtraGroup } from './types';

type V = readonly (readonly [number, Vowel])[];

/** One animal call: a voiced syllable with a quick attack and a soft release. */
function call(dur: number, pitch: Curve, vow: V, o: { q?: number; shift?: number; vib?: number; vibHz?: number; breath?: number; jitter?: number; drv?: number } = {}): Float32Array {
  const y = syllable(dur, pitch, vow, [[0, 0], [0.012, 1], [dur * 0.7, 0.85], [dur, 0]], {
    q: o.q ?? 6, shift: o.shift, vib: o.vib ?? 0.02, vibHz: o.vibHz ?? 6, breath: o.breath ?? 0.08, jitter: o.jitter ?? 0.03,
  });
  return drive(y, o.drv ?? 1.6);
}

/** Bleat: fast vibrato + tremolo through nasal vowels. */
function bleat(dur: number, f0: number, f1: number, hz: number, vow: V, shift = 1): Float32Array {
  const src = osc('saw', dur, { f: [[0, f0 * 1.1], [0.06, f0], [dur, f1]], vib: 0.05, vibHz: hz, jitter: 0.04 });
  const s = add(src, scale(noise(dur), 0.18));
  const f = formant(s, vowels(vow, shift), 5, [1, 0.9, 0.4]);
  for (let i = 0; i < f.length; i++) f[i]! *= 0.7 + 0.3 * Math.sin((i / 44100) * hz * 6.28);
  return amp(drive(f, 2), [[0, 0], [0.025, 1], [dur * 0.75, 0.8], [dur, 0]]);
}

/** Nasal quack. */
function quack(dur: number, f0: number, f1: number, shift = 1): Float32Array {
  const src = osc('saw', dur, { f: [[0, f0 * 1.08], [dur * 0.25, f0], [dur, f1]], jitter: 0.05, vib: 0.025, vibHz: 55 });
  const s = add(src, scale(noise(dur), 0.22));
  const f = formant(s, vowels([[0, 'q'], [dur * 0.3, 'a'], [dur, 'q']], shift), 5, [1, 1, 0.7]);
  return amp(drive(f, 3), [[0, 0], [0.005, 1], [dur * 0.55, 0.85], [dur, 0]]);
}

/** Goose trumpet. */
function gooseHonk(dur: number, f0: number, f1: number): Float32Array {
  const src = osc('saw', dur, { f: [[0, f0 * 0.85], [0.03, f0], [dur * 0.7, f0 * 0.97], [dur, f1]], jitter: 0.03, vib: 0.02, vibHz: 40 });
  const s = add(src, scale(osc('square', dur, { f: [[0, f0], [dur, f1]], duty: 0.3 }), 0.4), scale(noise(dur), 0.1));
  const f = formant(s, vowels([[0, 'o'], [0.05, 'a'], [dur, 'o']]), 6, [1, 0.8, 0.4]);
  return amp(drive(f, 2.5), [[0, 0], [0.01, 1], [dur * 0.7, 0.9], [dur, 0]]);
}

/** Pig grunt: low, snorty, nasal. */
function oink(dur: number, f0: number, f1: number): Float32Array {
  const src = osc('saw', dur, { f: [[0, f0], [dur * 0.4, f0 * 1.05], [dur, f1]], jitter: 0.08, vib: 0.05, vibHz: 28 });
  const s = add(src, scale(noise(dur), 0.4));
  const f = formant(s, [[[0, 500], [dur, 420]], [[0, 1250], [dur, 1000]], 2700], 5, [1, 0.8, 0.3]);
  return amp(drive(f, 3), [[0, 0], [0.01, 1], [dur * 0.6, 0.8], [dur, 0]]);
}

/** Hen cluck: short, rounded, dropping. */
const cluck = (f: number, d = 0.09): Float32Array => call(d, [[0, f * 1.15], [d, f * 0.8]], [[0, 'o'], [d, 'e']], { q: 5, shift: 1.3, vib: 0.03, drv: 2 });

const v = (label: string, make: () => Float32Array): HitVariant => ({ label, make });

export const HONK_SFX: ExtraGroup = {
  honk_cow: {
    name: 'Відповідь: корова',
    variants: [
      v('му-у-у низьке', () => call(0.75, [[0, 120], [0.2, 135], [0.75, 90]], [[0, 'm'], [0.12, 'o'], [0.55, 'u'], [0.75, 'm']], { q: 5, vib: 0.025, vibHz: 5 })),
      v('му-у? з питанням', () => call(0.65, [[0, 115], [0.3, 125], [0.65, 165]], [[0, 'm'], [0.12, 'o'], [0.5, 'o']], { q: 5 })),
      v('му-му короткі', () => seq([0, call(0.22, [[0, 130], [0.22, 105]], [[0, 'm'], [0.07, 'o'], [0.22, 'u']])], [0.28, call(0.4, [[0, 125], [0.4, 90]], [[0, 'm'], [0.08, 'o'], [0.4, 'u']]), 0.95])),
    ],
  },
  honk_sheep: {
    name: 'Відповідь: вівця',
    variants: [
      v('бе-е-е м\'яке', () => biquad(bleat(0.6, 280, 240, 5.5, [[0, 'o'], [0.2, 'a'], [0.6, 'o']], 0.9), 'lp', 2800, 0.7)),
      v('бе-е? з запитанням', () => biquad(bleat(0.55, 240, 330, 6, [[0, 'o'], [0.3, 'a'], [0.55, 'e']], 0.9), 'lp', 3000, 0.7)),
      v('бе-бе овечка і ягня', () => seq([0, biquad(bleat(0.4, 270, 230, 6, [[0, 'o'], [0.15, 'a'], [0.4, 'o']], 0.9), 'lp', 2800, 0.7)], [0.45, biquad(bleat(0.22, 520, 440, 8, [[0, 'e'], [0.1, 'a'], [0.22, 'e']], 1.3), 'lp', 3600, 0.7), 0.7])),
    ],
  },
  honk_goat: {
    name: 'Відповідь: коза',
    variants: [
      v('ме-е-е', () => bleat(0.55, 420, 330, 8, [[0, 'e'], [0.2, 'a'], [0.55, 'e']])),
      v('ме-ме-ме', () => seq([0, bleat(0.17, 440, 380, 9, [[0, 'e'], [0.17, 'a']])], [0.2, bleat(0.17, 430, 370, 9, [[0, 'e'], [0.17, 'a']]), 0.9], [0.4, bleat(0.3, 420, 300, 8, [[0, 'e'], [0.3, 'e']]), 0.9])),
    ],
  },
  honk_hen: {
    name: 'Відповідь: курка / півень',
    variants: [
      v('ко-ко-ко', () => seq([0, cluck(520)], [0.13, cluck(500), 0.9], [0.26, cluck(480), 0.85], [0.4, cluck(430, 0.16), 0.9])),
      v('кудкудах', () => seq([0, cluck(600, 0.08)], [0.11, cluck(580, 0.08), 0.9], [0.24, call(0.28, [[0, 460], [0.08, 560], [0.28, 380]], [[0, 'a'], [0.28, 'e']], { shift: 1.2 }), 1])),
      v('ку-ку-рі-ку!', () => seq(
        [0, call(0.13, [[0, 520], [0.13, 700]], [[0, 'u'], [0.13, 'o']], { shift: 1.2 })],
        [0.15, call(0.1, [[0, 700], [0.1, 760]], [[0, 'u'], [0.1, 'o']], { shift: 1.2 }), 0.9],
        [0.27, call(0.2, [[0, 760], [0.2, 900]], [[0, 'i'], [0.2, 'i']], { shift: 1.15 })],
        [0.5, call(0.5, [[0, 900], [0.12, 1050], [0.5, 560]], [[0, 'i'], [0.2, 'e'], [0.5, 'o']], { shift: 1.15, vib: 0.04, vibHz: 14 })],
      )),
    ],
  },
  honk_duck: {
    name: 'Відповідь: качка',
    variants: [
      v('кря-кря', () => seq([0, quack(0.17, 330, 230)], [0.22, quack(0.15, 300, 205), 0.9])),
      v('кря!', () => quack(0.22, 360, 220, 1.05)),
      v('кря-кря-кря', () => seq([0, quack(0.11, 350, 240)], [0.15, quack(0.11, 335, 230), 0.9], [0.3, quack(0.13, 310, 200), 0.85])),
    ],
  },
  honk_goose: {
    name: 'Відповідь: гуска',
    variants: [
      v('га-га-га', () => seq([0, gooseHonk(0.2, 280, 230)], [0.25, gooseHonk(0.2, 270, 220), 0.95], [0.5, gooseHonk(0.26, 260, 180), 0.9])),
      v('га-а-а довге', () => seq([0, gooseHonk(0.15, 300, 280)], [0.2, gooseHonk(0.4, 260, 170)])),
    ],
  },
  honk_pig: {
    name: 'Відповідь: поросятко',
    variants: [
      v('хрю-хрю', () => seq([0, oink(0.2, 180, 150)], [0.26, oink(0.22, 170, 130), 0.9])),
      v('рохх', () => oink(0.36, 200, 120)),
    ],
  },
  honk_horse: {
    name: 'Відповідь: коник',
    variants: [
      v('і-го-го!', () => call(0.85, [[0, 520], [0.12, 900], [0.35, 780], [0.6, 560], [0.85, 380]], [[0, 'i'], [0.25, 'e'], [0.6, 'a'], [0.85, 'o']], { q: 6, vib: 0.05, vibHz: 14, jitter: 0.05 })),
      v('іго-го короткий', () => seq([0, call(0.3, [[0, 600], [0.1, 880], [0.3, 640]], [[0, 'i'], [0.3, 'e']], { vib: 0.05, vibHz: 16 })], [0.34, call(0.32, [[0, 520], [0.32, 360]], [[0, 'a'], [0.32, 'o']], { vib: 0.05, vibHz: 14 }), 0.9])),
    ],
  },
  honk_gull: {
    name: 'Відповідь: чайка',
    variants: [
      v('кіі-а', () => seq([0, call(0.16, [[0, 1500], [0.16, 1850]], [[0, 'i'], [0.16, 'e']], { shift: 1.1, q: 7 })], [0.2, call(0.3, [[0, 1900], [0.3, 1100]], [[0, 'e'], [0.3, 'a']], { shift: 1.1, vib: 0.04, vibHz: 18 }), 0.95])),
      v('кіа-кіа', () => seq([0, call(0.2, [[0, 1700], [0.2, 1100]], [[0, 'i'], [0.2, 'a']], { shift: 1.1 })], [0.26, call(0.2, [[0, 1650], [0.2, 1050]], [[0, 'i'], [0.2, 'a']], { shift: 1.1 }), 0.9])),
    ],
  },
};
