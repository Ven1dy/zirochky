import { add, amp, biquad, burst, decay, drive, formant, grains, noise, osc, rr, scale, seq, SR, TAU, vowels } from '../dsp';
import type { Curve, Vowel } from '../dsp';
import type { HitGroup, HitVariant } from './types';

type K = 'ducks' | 'geese' | 'goat' | 'sheep' | 'piglet' | 'hedgehog' | 'molehill' | 'crab';

// ---------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------

/** Peak-normalise to `p`. */
function norm(x: Float32Array, p = 1): Float32Array {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]!));
  return m > 0 ? scale(x, p / m) : x;
}

/** Amplitude tremolo: depth d, rate Hz. */
function trem(x: Float32Array, hz: number, d: number): Float32Array {
  for (let i = 0; i < x.length; i++) x[i]! *= 1 - d + d * (0.5 + 0.5 * Math.sin((TAU * hz * i) / SR));
  return x;
}

/** Nasal, cross duck quack: rough buzzy saw through strong high formants, falling pitch. */
function quack(dur: number, f0: number, f1: number, o: { shift?: number; rasp?: number; q?: number } = {}): Float32Array {
  const src = osc('saw', dur, {
    f: [[0, f0 * 1.08], [dur * 0.25, f0], [dur, f1]],
    jitter: 0.05,
    vib: 0.025,
    vibHz: 55,
  });
  const s = add(src, scale(noise(dur), o.rasp ?? 0.25));
  const sh = o.shift ?? 1;
  const f = formant(s, vowels([[0, 'q'], [dur * 0.3, 'a'], [dur, 'q']], sh), o.q ?? 5, [1, 1, 0.7]);
  const ff = add(f, scale(biquad(s, 'bp', 2700 * sh, 3), 0.4));
  return amp(drive(norm(ff), 3), [[0, 0], [0.004, 1], [dur * 0.55, 0.85], [dur, 0]]);
}

/** Wing flutter: dense short noise flaps. */
function flaps(dur: number, rate = 70): Float32Array {
  return grains(dur, rate, () => burst(0.012, 'bp', rr(900, 2600), 1.2, 250, 0.001));
}

/** Goose honk / trumpet. */
function honk(dur: number, f0: number, f1: number): Float32Array {
  const src = osc('saw', dur, { f: [[0, f0 * 0.85], [0.03, f0], [dur * 0.7, f0 * 0.97], [dur, f1]], jitter: 0.03, vib: 0.02, vibHz: 40 });
  const s = add(src, scale(osc('square', dur, { f: [[0, f0], [dur, f1]], duty: 0.3 }), 0.4), scale(noise(dur), 0.12));
  const f = formant(s, vowels([[0, 'o'], [0.05, 'a'], [dur, 'o']]), 6, [1, 0.8, 0.4]);
  return amp(drive(norm(f), 2.5), [[0, 0], [0.01, 1], [dur * 0.7, 0.9], [dur, 0]]);
}

/** Bleat with fast vibrato + tremolo, nasal formants. */
function bleat(dur: number, f0: number, f1: number, hz: number, vibD: number, v: readonly (readonly [number, Vowel])[], shift: number, q: number, rasp: number): Float32Array {
  const src = osc('saw', dur, { f: [[0, f0 * 1.1], [0.06, f0], [dur, f1]], vib: vibD, vibHz: hz, jitter: 0.04 });
  const s = add(src, scale(noise(dur), rasp));
  const f = formant(s, vowels(v, shift), q, [1, 0.9, 0.4]);
  trem(f, hz, 0.35);
  return amp(drive(norm(f), 2), [[0, 0], [0.025, 1], [dur * 0.75, 0.8], [dur, 0]]);
}

/** Pig grunt / oink: low, snorty, nasal. */
function grunt(dur: number, f0: number, f1: number): Float32Array {
  const src = osc('saw', dur, { f: [[0, f0], [dur * 0.4, f0 * 1.05], [dur, f1]], jitter: 0.08, vib: 0.05, vibHz: 28 });
  const s = add(src, scale(noise(dur), 0.45));
  const f = formant(s, [[[0, 500], [dur, 420]], [[0, 1250], [dur, 1000]], 2700], 5, [1, 0.8, 0.3]);
  return amp(drive(norm(f), 3), [[0, 0], [0.01, 1], [dur * 0.6, 0.8], [dur, 0]]);
}

/** Sine-ish squeal / squeak with formant. */
function squeal(dur: number, pitch: Curve, shift = 1): Float32Array {
  const src = osc('saw', dur, { f: pitch, vib: 0.02, vibHz: 12, jitter: 0.01 });
  const f = formant(src, vowels([[0, 'i'], [dur, 'e']], shift), 8, [1, 0.5, 0.2]);
  return amp(norm(f), [[0, 0], [0.008, 1], [dur * 0.6, 0.8], [dur, 0]]);
}

/** Breathy nasal huff / sniff. */
function huff(dur: number, f: number, o: { q?: number; k?: number; peak?: number } = {}): Float32Array {
  const n = biquad(noise(dur), 'bp', [[0, f * 0.8], [dur * 0.4, f * 1.2], [dur, f]], o.q ?? 1.6);
  const n2 = biquad(noise(dur), 'bp', f * 1.9, 2);
  return amp(add(n, scale(n2, 0.4)), [[0, 0], [dur * (o.peak ?? 0.2), 1], [dur, 0]]);
}

/** Bubble blip. */
function bubble(f: number, dur = 0.05): Float32Array {
  return decay(osc('sine', dur, { f: [[0, f], [dur, f * 1.8]] }), 40, 0.002);
}

/** Chitin claw snap. */
function snap(g = 1): Float32Array {
  const click = add(
    decay(osc('sine', 0.05, { f: [[0, 3400], [0.01, 2600]] }), 140, 0.0005),
    scale(decay(osc('sine', 0.04, { f: 5600 }), 220, 0.0005), 0.5),
    scale(burst(0.03, 'bp', 4500, 1, 220, 0.0003), 1.2),
  );
  const body = scale(decay(osc('sine', 0.06, { f: [[0, 900], [0.03, 600]] }), 90, 0.0005), 0.5);
  return scale(norm(add(click, body)), g);
}

/** Scuttle of tiny ticks. */
function scuttle(dur: number, rate: Curve): Float32Array {
  return grains(dur, rate, () => burst(0.006, 'bp', rr(2500, 6000), 2, 700, 0.0004));
}

/** Dirt spray: lowpassed noise puff + soil grains. */
function dirt(dur: number): Float32Array {
  const puff = amp(biquad(noise(dur), 'lp', [[0, 2200], [dur, 500]], 0.7), [[0, 0], [0.012, 1], [dur, 0]]);
  const soil = grains(dur, [[0, 120], [dur, 20]], () => burst(0.008, 'bp', rr(600, 2200), 1.5, 500, 0.0005));
  return add(scale(puff, 0.8), scale(soil, 0.7));
}

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------

const ducks: readonly HitVariant[] = [
  {
    label: 'сердите кря ×3',
    make: () =>
      seq(
        [0, quack(0.17, 330, 230), 1],
        [0.2, quack(0.15, 300, 205), 0.9],
        [0.4, quack(0.14, 275, 180), 0.8],
      ),
  },
  {
    label: 'мама кряка + каченята пищать',
    make: () =>
      seq(
        [0, quack(0.2, 290, 200, { rasp: 0.3 }), 1],
        [0.26, quack(0.06, 800, 600, { shift: 1.5, rasp: 0.1 }), 0.55],
        [0.35, quack(0.06, 880, 640, { shift: 1.5, rasp: 0.1 }), 0.5],
        [0.44, quack(0.07, 760, 520, { shift: 1.4, rasp: 0.1 }), 0.45],
      ),
  },
  {
    label: 'розхвильоване кря-кря + хлопання крил',
    make: () =>
      seq(
        [0, quack(0.1, 360, 240), 1],
        [0.07, flaps(0.3, 90), 0.35],
        [0.13, quack(0.09, 340, 230), 0.9],
        [0.26, quack(0.09, 320, 220), 0.9],
        [0.38, quack(0.1, 300, 190), 0.85],
        [0.3, flaps(0.25, 60), 0.3],
      ),
  },
];

const geese: readonly HitVariant[] = [
  {
    label: 'га-га-га ×3 сердито',
    make: () =>
      seq([0, honk(0.2, 260, 210), 1], [0.24, honk(0.2, 250, 200), 0.95], [0.48, honk(0.24, 240, 170), 0.9]),
  },
  {
    label: 'довгий гусячий сигнал + шипіння',
    make: () => {
      const hiss = amp(biquad(noise(0.22), 'hp', 3500, 0.7), [[0, 0], [0.04, 1], [0.22, 0]]);
      return seq([0, scale(hiss, 0.35)], [0.1, honk(0.4, 300, 200), 1]);
    },
  },
  {
    label: 'гусак-тромбон: га-а-а-га',
    make: () => seq([0, honk(0.16, 280, 260), 1], [0.2, honk(0.34, 240, 150), 1]),
  },
];

const goat: readonly HitVariant[] = [
  { label: 'ме-е-е образливе', make: () => bleat(0.55, 420, 330, 8, 0.05, [[0, 'e'], [0.2, 'a'], [0.55, 'e']], 1, 5, 0.2) },
  {
    label: 'ме-е-е з зламом голосу',
    make: () => {
      const a = bleat(0.3, 380, 520, 9, 0.06, [[0, 'e'], [0.3, 'a']], 1, 5, 0.2);
      const b = bleat(0.3, 520, 300, 8, 0.07, [[0, 'a'], [0.3, 'e']], 1, 5, 0.25);
      return seq([0, a], [0.28, b, 0.9]);
    },
  },
  {
    label: 'ме-ме-ме коротке',
    make: () =>
      seq(
        [0, bleat(0.17, 440, 380, 9, 0.04, [[0, 'e'], [0.17, 'a']], 1, 5, 0.2)],
        [0.19, bleat(0.17, 430, 370, 9, 0.04, [[0, 'e'], [0.17, 'a']], 1, 5, 0.2), 0.9],
        [0.38, bleat(0.3, 420, 300, 8, 0.05, [[0, 'e'], [0.3, 'e']], 1, 5, 0.2), 0.9],
      ),
  },
];

const sheep: readonly HitVariant[] = [
  {
    label: 'бе-е-е м\'яке',
    make: () => biquad(bleat(0.6, 270, 230, 5.5, 0.04, [[0, 'o'], [0.2, 'a'], [0.6, 'o']], 0.9, 4, 0.12), 'lp', 2800, 0.7),
  },
  {
    label: 'бе-е-е з запитанням',
    make: () => biquad(bleat(0.55, 230, 320, 6, 0.05, [[0, 'o'], [0.3, 'a'], [0.55, 'e']], 0.9, 4, 0.12), 'lp', 3000, 0.7),
  },
  {
    label: 'бе-бе овечка і ягня',
    make: () =>
      seq(
        [0, biquad(bleat(0.35, 260, 220, 5.5, 0.04, [[0, 'o'], [0.35, 'a']], 0.9, 4, 0.12), 'lp', 2800, 0.7)],
        [0.3, bleat(0.2, 560, 480, 7, 0.04, [[0, 'e'], [0.2, 'a']], 1.4, 5, 0.1), 0.6],
      ),
  },
];

const piglet: readonly HitVariant[] = [
  {
    label: 'рох-рох хрюк ×2',
    make: () => seq([0, grunt(0.13, 170, 110), 1], [0.17, grunt(0.16, 160, 95), 0.95]),
  },
  {
    label: 'хрюк + писк',
    make: () => seq([0, grunt(0.14, 180, 120), 1], [0.17, squeal(0.3, [[0, 700], [0.12, 1700], [0.3, 1100]], 1.1), 0.8]),
  },
  {
    label: 'хрюк і чавкання в болоті',
    make: () => {
      const mud = amp(
        biquad(noise(0.3), 'lp', [[0, 700], [0.3, 250]], 1.5),
        [[0, 0], [0.02, 1], [0.08, 0.3], [0.12, 0.9], [0.2, 0.2], [0.24, 0.6], [0.3, 0]],
      );
      return seq(
        [0, scale(mud, 0.8)],
        [0.04, bubble(260, 0.06), 0.4],
        [0.12, bubble(340, 0.06), 0.35],
        [0.2, grunt(0.15, 170, 110), 1],
        [0.36, grunt(0.12, 150, 95), 0.8],
      );
    },
  },
];

const hedgehog: readonly HitVariant[] = [
  {
    label: 'пих-пих сопіння',
    make: () => seq([0, huff(0.12, 2200), 1], [0.16, huff(0.12, 2000), 0.9], [0.32, huff(0.14, 1800), 0.8]),
  },
  {
    label: 'фирк + писк',
    make: () =>
      seq(
        [0, huff(0.15, 1600, { peak: 0.1 }), 1],
        [0.18, squeal(0.1, [[0, 1800], [0.1, 2400]], 1.3), 0.5],
        [0.3, huff(0.2, 2400), 0.8],
      ),
  },
  {
    label: 'пих + колючий шарудіж',
    make: () => {
      const rustle = grains(0.4, [[0, 100], [0.4, 30]], () => burst(0.008, 'hp', rr(3000, 6000), 1, 600, 0.0004));
      return seq([0, huff(0.12, 2200), 1], [0.1, scale(rustle, 0.4)], [0.2, huff(0.12, 1900), 0.8]);
    },
  },
];

const molehill: readonly HitVariant[] = [
  {
    label: 'пфф землі + ой!',
    make: () => seq([0, dirt(0.25), 1], [0.1, squeal(0.18, [[0, 1100], [0.1, 1700], [0.18, 1300]], 1.3), 0.7]),
  },
  {
    label: 'ґрунт летить + и-и-и невдоволений',
    make: () =>
      seq(
        [0, dirt(0.3), 1],
        [0.14, squeal(0.1, [[0, 900], [0.1, 1300]], 1.2), 0.6],
        [0.27, squeal(0.22, [[0, 1500], [0.08, 1900], [0.22, 1000]], 1.3), 0.7],
      ),
  },
  {
    label: 'бух + пискляве "ой-ой"',
    make: () => {
      const thump = decay(osc('sine', 0.15, { f: [[0, 160], [0.15, 70]] }), 20, 0.002);
      return seq(
        [0, thump, 0.7],
        [0.02, dirt(0.2), 0.8],
        [0.12, squeal(0.09, [[0, 1600], [0.09, 2000]], 1.4), 0.6],
        [0.24, squeal(0.1, [[0, 1500], [0.1, 1900]], 1.4), 0.55],
      );
    },
  },
];

const crab: readonly HitVariant[] = [
  { label: 'клац-клац', make: () => seq([0, snap(), 1], [0.2, snap(), 0.9], [0.3, bubble(800, 0.06), 0.15]) },
  {
    label: 'клац-клац + швидка побіжка',
    make: () => seq([0, snap(), 1], [0.13, snap(), 0.9], [0.25, scale(scuttle(0.3, [[0, 90], [0.3, 40]]), 0.4)]),
  },
  {
    label: 'клац + бульки',
    make: () =>
      seq([0, snap(), 1], [0.13, snap(), 0.9], [0.24, bubble(700), 0.3], [0.3, bubble(950), 0.25], [0.36, bubble(600), 0.2]),
  },
];

export const ANIMAL_HITS: HitGroup<K> = { ducks, geese, goat, sheep, piglet, hedgehog, molehill, crab };

