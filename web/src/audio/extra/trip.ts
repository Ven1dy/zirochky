/** Extra sounds of the "trip" feature (synthesised locally with ../dsp, a few variants each). */

import { add, ahr, amp, bell, biquad, burst, decay, grains, noise, osc, rr, scale, seq } from '../dsp';
import type { HitVariant } from '../hits/types';
import type { ExtraGroup } from './types';

const v = (label: string, make: () => Float32Array): HitVariant => ({ label, make });

/** Soft brass note: detuned saw + square through a lowpass that opens with the attack. */
function brass(f: number, dur: number, peak = 1): Float32Array {
  const a = osc('saw', dur, { f, vib: 0.006, vibHz: 5.5 });
  const b = osc('square', dur, { f: f * 1.004, duty: 0.4 });
  const src = add(a, scale(b, 0.5));
  const lp = biquad(src, 'lp', [[0, f * 2], [0.06, f * 5], [dur, f * 3]], 0.8);
  return amp(lp, ahr(0.015, dur * 0.55, dur * 0.45, peak));
}

/** Round music-box / glockenspiel note. */
const chime = (f: number, dur = 0.5): Float32Array => bell(f, dur, 4.5);

/** Cheerful pluck: triangle with a quick decay and a sparkle octave. */
function pluck(f: number, dur = 0.22): Float32Array {
  return add(decay(osc('tri', dur, { f }), 9, 0.003), scale(decay(osc('sine', dur, { f: f * 2 }), 14, 0.002), 0.35));
}

// C major: C5 E5 G5 C6 ...
const C5 = 523.25;
const D5 = 587.33;
const E5 = 659.25;
const G5 = 783.99;
const A5 = 880;
const C6 = 1046.5;
const E6 = 1318.5;
const G4 = 392;

const arrive: readonly HitVariant[] = [
  v('фанфари', () =>
    seq(
      [0, brass(G4, 0.16), 0.8], [0.17, brass(G4, 0.16), 0.8], [0.34, brass(G4, 0.16), 0.8],
      [0.52, brass(C5, 0.5), 1],
      [0.52, brass(E5, 0.5), 0.6], [0.52, brass(G4, 0.5), 0.5],
      [1.05, brass(E5, 0.18), 0.8], [1.24, brass(G5, 0.18), 0.85],
      [1.45, brass(C6, 0.9, 1), 1], [1.45, brass(E5, 0.9), 0.55], [1.45, brass(G5, 0.9), 0.55], [1.45, brass(C5, 0.9), 0.6],
    )),
  v('дзвіночки ура', () =>
    seq(
      ...[C5, E5, G5, C6, E6].map((f, i) => [i * 0.12, chime(f, 0.7), 0.9] as const),
      [0.7, chime(C6, 1.2), 1], [0.7, chime(G5, 1.2), 0.7], [0.7, chime(E5, 1.2), 0.6], [0.7, chime(C5, 1.2), 0.6],
      [0.82, scale(pluck(E6, 0.3), 0.6)], [0.95, scale(pluck(G5 * 2, 0.3), 0.6)],
    )),
  v('веселий марш', () =>
    seq(
      [0, pluck(C5, 0.2)], [0.14, pluck(E5, 0.2)], [0.28, pluck(G5, 0.2)], [0.42, pluck(C6, 0.2)],
      [0.62, brass(G5, 0.14), 0.7], [0.78, brass(A5, 0.14), 0.7],
      [0.95, brass(C6, 0.8), 1], [0.95, brass(E5, 0.8), 0.5], [0.95, brass(G5, 0.8), 0.5],
      [1.0, chime(C6 * 2, 0.9), 0.4],
    )),
];

const half: readonly HitVariant[] = [
  v('три нотки вгору', () => seq([0, pluck(C5)], [0.11, pluck(E5)], [0.22, pluck(G5, 0.3)], [0.34, chime(C6, 0.5), 0.6])),
  v('дзінь-дзінь', () => seq([0, chime(G5, 0.4), 0.9], [0.14, chime(C6, 0.5), 0.9], [0.14, chime(E6, 0.5), 0.4])),
  v('пташине арпеджіо', () =>
    seq(...[C5, D5, E5, G5, A5].map((f, i) => [i * 0.075, pluck(f * 1.5, 0.14), 0.8] as const), [0.4, chime(C6, 0.5), 0.6])),
];

/** Soft firework: a dull "pomf" up, then a sparkly crackle (gentle, never sharp). */
const firework: readonly HitVariant[] = [
  v('м’який бах', () => {
    const pomf = decay(osc('sine', 0.25, { f: [[0, 180], [0.2, 70]] }), 14, 0.004);
    const puff = amp(biquad(noise(0.3), 'lp', [[0, 1800], [0.25, 500]], 0.7), [[0, 0], [0.01, 0.6], [0.3, 0]]);
    const crackle = grains(0.5, [[0, 50], [0.5, 6]], () => burst(0.012, 'bp', rr(2500, 6000), 1.2, 200, 0.0005));
    return add(scale(pomf, 0.7), scale(puff, 0.5), seq([0.12, scale(crackle, 0.35)]));
  }),
  v('свист і пух', () => {
    const whistle = amp(osc('sine', 0.3, { f: [[0, 500], [0.28, 1500]] }), [[0, 0], [0.05, 0.25], [0.28, 0.1], [0.3, 0]]);
    const pop = burst(0.12, 'bp', 900, 0.6, 38, 0.002);
    const spark = grains(0.4, 40, () => decay(osc('sine', 0.08, { f: rr(3000, 6500) }), 60, 0.001));
    return seq([0, whistle, 0.5], [0.28, pop, 0.6], [0.3, scale(spark, 0.18)]);
  }),
  v('тихе потріскування', () => {
    const thump = decay(osc('sine', 0.18, { f: [[0, 130], [0.15, 60]] }), 18, 0.003);
    const sp = grains(0.6, [[0, 70], [0.6, 5]], () => burst(0.01, 'hp', rr(3500, 7000), 0.9, 250, 0.0004));
    return add(scale(thump, 0.6), seq([0.03, scale(sp, 0.3)]));
  }),
];

export const TRIP_SFX: ExtraGroup = {
  trip_arrive: { name: 'Подорож: приїхали (фанфари)', variants: arrive },
  trip_half: { name: 'Подорож: пів шляху', variants: half },
  trip_firework: { name: 'Подорож: феєрверк', variants: firework, rmsDb: -23 },
};
