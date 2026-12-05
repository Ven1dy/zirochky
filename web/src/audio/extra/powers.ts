/** Extra sounds of the "powers" feature (synthesised locally with ../dsp, a few variants each). */

import { SR, add, ahr, amp, bell, biquad, burst, decay, frames, grains, noise, osc, rr, scale, seq } from '../dsp';
import type { Curve } from '../dsp';
import type { HitVariant } from '../hits/types';
import type { ExtraGroup } from './types';

const v = (label: string, make: () => Float32Array): HitVariant => ({ label, make });

/** Cartoon boing: pitch glide with a decaying wobble, softened with a lowpass. */
function boing(dur: number, f0: number, depth: number, rate: number, k: number, glide = 1): Float32Array {
  const n = frames(dur);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = f0 * (1 + (glide - 1) * Math.min(1, t / dur)) * (1 + depth * Math.exp(-t * k) * Math.sin(Math.PI * 2 * rate * t));
    ph += f / SR;
    out[i] = Math.sin(Math.PI * 2 * ph) + 0.3 * (1 - 4 * Math.abs((ph % 1) - 0.5));
  }
  return amp(biquad(out, 'lp', f0 * 5, 0.7), ahr(0.004, dur * 0.2, dur * 0.8));
}

const sparkle = (dur: number, rate: number, lo = 3000, hi = 7500): Float32Array =>
  grains(dur, rate, () => decay(osc('sine', 0.12, { f: rr(lo, hi) }), 45, 0.001));

/** Soft whoosh: bandpassed noise whose centre sweeps. */
const whoosh = (dur: number, f: Curve, q: number, peak = 0.5): Float32Array =>
  amp(biquad(noise(dur), 'bp', f, q), [[0, 0], [dur * peak, 1], [dur, 0]]);

/** Glide of soft tones (sine + octave), e.g. grow up / shrink down. */
const glide = (dur: number, f: Curve): Float32Array =>
  amp(add(osc('sine', dur, { f, vib: 0.02, vibHz: 9 }), scale(osc('tri', dur, { f, vib: 0.02, vibHz: 9 }), 0.3)), ahr(0.01, dur * 0.3, dur * 0.7));

const chime = (notes: readonly number[], step: number, tail = 0.4): Float32Array =>
  seq(...notes.map((f, i) => [i * step, bell(f, tail, 6), 0.9] as const));

export const POWERS_SFX: ExtraGroup = {
  power_shield: {
    name: 'Бульбашка-щит: підібрали',
    variants: [
      v('арпеджіо вгору', () => add(chime([660, 880, 1320], 0.07), sparkle(0.5, 30))),
      v('дзвіночок і блискітки', () => add(seq([0, bell(988, 0.5, 5)], [0.09, bell(1480, 0.5, 5), 0.8]), sparkle(0.6, 40, 4000, 9000))),
      v('бульк і дзінь', () => add(amp(osc('sine', 0.14, { f: [[0, 400], [0.12, 900]] }), ahr(0.005, 0.03, 0.1)), seq([0.1, bell(1175, 0.5, 5)]))),
    ],
  },
  power_pop: {
    name: 'Щит лопнув',
    variants: [
      v('бульк-поп', () => add(burst(0.05, 'bp', 2200, 0.6, 110, 0.0003), scale(decay(osc('sine', 0.12, { f: [[0, 500], [0.1, 250]] }), 38, 0.001), 0.7), sparkle(0.35, 40))),
      v('м\'який поп', () => add(burst(0.07, 'bp', 1500, 0.7, 70, 0.0004), sparkle(0.5, 50, 3500, 8000))),
      v('поп і дзвіночок', () => add(burst(0.04, 'bp', 2600, 0.6, 130, 0.0003), seq([0.03, bell(1568, 0.4, 6), 0.7]))),
    ],
  },
  power_grow: {
    name: 'Гриб: стаємо великими',
    variants: [
      v('ріст вгору', () => add(glide(0.6, [[0, 200], [0.5, 520]]), seq([0.35, bell(784, 0.5, 5), 0.7]), sparkle(0.5, 25))),
      v('бойнг-ріст', () => add(boing(0.55, 220, 0.25, 7, 4, 1.8), sparkle(0.45, 25))),
      v('ту-ду', () => add(chime([392, 523, 784], 0.1, 0.5), glide(0.35, [[0, 150], [0.3, 300]]))),
    ],
  },
  power_shrink: {
    name: 'Знову маленькі',
    variants: [
      v('спуск вниз', () => glide(0.4, [[0, 520], [0.35, 220]])),
      v('пшик-бойнг', () => add(boing(0.4, 420, 0.2, 8, 7, 0.55), whoosh(0.3, [[0, 3000], [0.3, 800]], 1.2))),
      v('два дзвінки вниз', () => chime([784, 523], 0.09, 0.3)),
    ],
  },
  power_boing: {
    name: 'Гігант відкинув перешкоду',
    variants: [
      v('бойнг', () => boing(0.5, 300, 0.35, 9, 6, 1.4)),
      v('високий бойнг', () => boing(0.4, 460, 0.3, 11, 8, 1.3)),
      v('бойнг і блискітки', () => add(boing(0.45, 340, 0.3, 8, 6, 1.5), sparkle(0.4, 30))),
    ],
  },
  power_turbo: {
    name: 'Турбо!',
    variants: [
      v('вжих', () => add(whoosh(0.9, [[0, 500], [0.45, 3200], [0.9, 1500]], 1.1, 0.4), scale(glide(0.7, [[0, 260], [0.6, 700]]), 0.5))),
      v('пух-вжих', () => add(whoosh(0.8, [[0, 800], [0.5, 4200], [0.8, 2000]], 0.9, 0.35), sparkle(0.6, 35))),
      v('вгору-вгору', () => add(whoosh(0.7, [[0, 400], [0.5, 2800]], 1.4, 0.7), chime([523, 659, 784, 1047], 0.08, 0.3))),
    ],
  },
  power_jump: {
    name: 'Стрибок з трампліна',
    variants: [
      v('спрінг', () => boing(0.5, 260, 0.3, 10, 7, 2.2)),
      v('вгору-вгору', () => add(boing(0.4, 330, 0.2, 9, 8, 1.8), whoosh(0.3, [[0, 600], [0.3, 2500]], 1.3, 0.8))),
      v('сальто', () => add(glide(0.35, [[0, 250], [0.3, 700]]), sparkle(0.4, 30, 4000, 8000))),
    ],
  },
  power_land: {
    name: 'Приземлення',
    variants: [
      v('м\'який туп', () => add(scale(decay(osc('sine', 0.18, { f: [[0, 160], [0.15, 70]] }), 18, 0.002), 1), burst(0.12, 'lp', 900, 0.7, 30, 0.002))),
      v('туп і пухнастий', () => add(scale(decay(osc('sine', 0.2, { f: [[0, 190], [0.18, 80]] }), 16, 0.002), 0.9), burst(0.18, 'bp', 1200, 0.6, 22, 0.003))),
      v('туп і дзинь', () => add(scale(decay(osc('sine', 0.15, { f: [[0, 150], [0.12, 65]] }), 20, 0.002), 1), seq([0.02, bell(1320, 0.3, 7), 0.4]))),
    ],
  },
};
