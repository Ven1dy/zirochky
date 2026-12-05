/** Extra sounds of the "shop" feature (synthesised locally with ../dsp, 3 variants each). */

import { add, amp, bell, biquad, burst, decay, grains, modal, noise, osc, rr, scale, seq } from '../dsp';
import type { HitVariant } from '../hits/types';
import type { ExtraGroup } from './types';

const v = (label: string, make: () => Float32Array): HitVariant => ({ label, make });
const hz = (semi: number): number => 440 * 2 ** ((semi - 9) / 12); // semitones above C4

/** Soft glassy note: sine + octave, quick decay. */
const chime = (f: number, dur: number, k = 6): Float32Array =>
  add(decay(osc('sine', dur, { f }), k), scale(decay(osc('sine', dur, { f: f * 2 }), k * 1.5), 0.35));

const sparkle = (dur: number, rate: number, lo = 3500, hi = 7500): Float32Array =>
  grains(dur, rate, () => decay(osc('sine', 0.1, { f: rr(lo, hi) }), 50, 0.001));

/** Soft rounded "boop": sine with a slight pitch droop, tiny triangle body. */
const boop = (f: number, dur: number, k = 12): Float32Array =>
  decay(add(osc('sine', dur, { f: [[0, f * 1.04], [dur, f * 0.97]] }), scale(osc('tri', dur, { f }), 0.2)), k, 0.004);

/** Soft pop: quick falling sine, lowpassed. */
const pop = (f0: number, f1: number, dur = 0.07): Float32Array =>
  decay(osc('sine', dur, { f: [[0, f0], [dur, f1]] }), 35, 0.002);

/** Fades the tail so the sound ends by `end` seconds. */
const cap = (x: Float32Array, end: number): Float32Array => amp(x, [[0, 1], [end * 0.6, 1], [end, 0]]);

export const SHOP_SFX: ExtraGroup = {
  shop_buy: {
    name: 'Магазин: купили',
    rmsDb: -19,
    variants: [
      v('ка-чінг + арпеджіо', () => cap(seq(
        [0, bell(hz(19), 0.25, 8), 0.7],
        [0.07, bell(hz(24), 0.5, 6), 0.8],
        [0.2, chime(hz(12), 0.4), 0.5],
        [0.27, chime(hz(16), 0.4), 0.55],
        [0.34, chime(hz(19), 0.4), 0.6],
        [0.41, chime(hz(24), 0.7, 4), 0.7],
        [0.45, sparkle(0.4, 40), 0.25],
      ), 0.9)),
      v('чарівні дзвіночки вгору', () => cap(seq(
        ...[0, 4, 7, 11, 14, 16, 19].map((n, i) => [i * 0.075, bell(hz(n + 12), 0.5, 6), 0.55 + i * 0.03] as const),
        [0.55, chime(hz(31), 0.5, 5), 0.5],
        [0.1, sparkle(0.6, 30), 0.25],
      ), 0.9)),
      v('подарунок: пуф + дзвін', () => cap(seq(
        [0, pop(420, 160, 0.09), 0.9],
        [0, amp(biquad(noise(0.08), 'bp', 2500, 0.8), [[0, 0], [0.01, 1], [0.08, 0]]), 0.2],
        [0.12, bell(hz(16), 0.4, 6), 0.6],
        [0.2, bell(hz(21), 0.4, 6), 0.65],
        [0.28, bell(hz(24), 0.9, 4), 0.8],
        [0.3, chime(hz(28), 0.7, 4), 0.4],
        [0.3, sparkle(0.5, 35), 0.25],
      ), 0.9)),
    ],
  },
  shop_nope: {
    name: 'Магазин: ще не вистачає',
    rmsDb: -19.5,
    variants: [
      v('бум-буп вниз', () => seq([0, boop(hz(7), 0.18)], [0.13, boop(hz(2), 0.22, 10), 0.9])),
      v('дерев\'яний стук', () => seq(
        [0, modal([[300, 1, 22], [620, 0.4, 30], [980, 0.15, 40]], 0.18, { hit: 0.25, hitF: 1200, bend: 0.96 })],
        [0.12, modal([[260, 1, 24], [540, 0.4, 32], [850, 0.15, 42]], 0.2, { hit: 0.2, hitF: 1100, bend: 0.96 }), 0.85],
      )),
      v('м\'яке «хм-м»', () => seq(
        [0, biquad(boop(hz(9), 0.2, 9), 'lp', 1400, 0.7)],
        [0.14, biquad(boop(hz(5), 0.26, 8), 'lp', 1100, 0.7), 0.9],
      )),
    ],
  },
  shop_equip: {
    name: 'Магазин: вдягнути / зняти',
    rmsDb: -19,
    variants: [
      v('поп + блиск', () => seq([0, pop(500, 200), 0.9], [0.04, chime(hz(24), 0.2, 12), 0.35], [0.06, sparkle(0.15, 40, 5000, 8000), 0.25])),
      v('бульбашка', () => seq(
        [0, decay(osc('sine', 0.12, { f: [[0, 300], [0.1, 700]] }), 22, 0.003), 0.8],
        [0.07, bell(hz(28), 0.2, 12), 0.3],
      )),
      v('тік-дзинь', () => seq(
        [0, burst(0.03, 'bp', 1800, 1.2, 150, 0.001), 0.5],
        [0, pop(380, 220, 0.06), 0.7],
        [0.05, chime(hz(19), 0.2, 12), 0.3],
        [0.09, chime(hz(26), 0.18, 14), 0.3],
      )),
    ],
  },
};
