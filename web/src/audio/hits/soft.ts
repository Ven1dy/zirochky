import { SR, add, ahr, amp, bell, biquad, burst, decay, drive, formant, frames, grains, noise, osc, rr, scale, seq, vowels } from '../dsp';
import type { Curve } from '../dsp';
import type { HitGroup, HitVariant } from './types';

type K = 'puddle' | 'leaves' | 'hay' | 'tumbleweed' | 'balloons' | 'ball' | 'ring' | 'candy' | 'snowman' | 'snowrock';

// ---------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------

/** Water-drop "bloop": sine with a quickly rising pitch and a fast decay. */
const bloop = (f: number, dur = 0.07, rise = 1.8): Float32Array =>
  decay(osc('sine', dur, { f: [[0, f], [dur * 0.7, f * rise]] }), 42 / (dur * 10), 0.002);

/** Cartoon boing: a pitch wobbling with a decaying vibrato, softened with a lowpass. */
function boing(dur: number, f0: number, depth: number, rate: number, k: number, glide = 1, bright = 0.3): Float32Array {
  const n = frames(dur);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = f0 * (1 + (glide - 1) * Math.min(1, t / dur)) * (1 + depth * Math.exp(-t * k) * Math.sin(Math.PI * 2 * rate * t));
    ph += f / SR;
    const s = Math.sin(Math.PI * 2 * ph);
    const tri = 1 - 4 * Math.abs((ph % 1) - 0.5);
    out[i] = s + bright * tri;
  }
  return amp(biquad(out, 'lp', f0 * 5, 0.7), ahr(0.004, dur * 0.2, dur * 0.8));
}

/** Dry rustle: many tiny bandpassed noise ticks. */
const rustle = (dur: number, rate: Curve, lo: number, hi: number, q: number, k: number, glen = 0.012): Float32Array =>
  grains(dur, rate, () => burst(glen, 'bp', rr(lo, hi), q, k, 0.0005));

/** Balloon pop: sharp noise crack plus a soft low "pomf". */
const pop = (f = 1800, low = 220): Float32Array =>
  add(
    burst(0.05, 'bp', f, 0.6, 110, 0.0003),
    scale(decay(osc('sine', 0.12, { f: [[0, low * 1.4], [0.1, low * 0.7]] }), 38, 0.001), 0.8),
  );

/** Tiny chick peep: high sine glide with a little formant colour. */
function peep(f: number, dur = 0.09): Float32Array {
  const src = add(osc('sine', dur, { f: [[0, f * 0.9], [dur * 0.35, f * 1.12], [dur, f * 0.95]], vib: 0.02, vibHz: 28 }), scale(noise(dur), 0.03));
  return amp(formant(add(src, src), vowels([[0, 'i'], [dur, 'i']], 3.2), 8, [1, 0.3, 0.1]), ahr(0.006, dur * 0.4, dur * 0.6));
}

/** Soft snow crunch: dense, low-passed tiny grains. */
const crunch = (dur: number, rate: Curve, lo: number, hi: number): Float32Array =>
  grains(dur, rate, () => burst(0.014, 'bp', rr(lo, hi), 0.9, 160, 0.0006));

const sparkle = (dur: number, rate: number, lo = 3000, hi = 7000): Float32Array =>
  grains(dur, rate, () => decay(osc('sine', 0.12, { f: rr(lo, hi) }), 45, 0.001));

const v = (label: string, make: () => Float32Array): HitVariant => ({ label, make });

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------

const puddle: readonly HitVariant[] = [
  v('плюх + краплі', () => {
    const splash = amp(biquad(noise(0.4), 'bp', [[0, 2800], [0.08, 1500], [0.35, 500]], 1.3), [[0, 0], [0.004, 1], [0.08, 0.7], [0.35, 0]]);
    const drops = seq(...[0.06, 0.13, 0.2, 0.29].map((t) => [t, bloop(rr(600, 1400)), rr(0.3, 0.6)] as const));
    return add(splash, drops);
  }),
  v('глибокий бульк', () => {
    const blub = decay(osc('sine', 0.3, { f: [[0, 160], [0.06, 420], [0.3, 300]] }), 11, 0.003);
    const wash = amp(biquad(noise(0.35), 'lp', [[0, 2500], [0.3, 400]], 0.8), [[0, 0], [0.01, 1], [0.35, 0]]);
    return add(blub, scale(wash, 0.7), seq([0.12, bloop(700, 0.08), 0.35], [0.2, bloop(950, 0.06), 0.3]));
  }),
  v('кап-кап-кап', () => {
    const spl = scale(burst(0.12, 'bp', [[0, 3000], [0.1, 1200]], 1.5, 28, 0.001), 0.8);
    const dr = grains(0.4, [[0, 40], [0.4, 8]], () => bloop(rr(500, 1800), rr(0.04, 0.08), rr(1.4, 2.2)));
    return add(spl, scale(dr, 0.5));
  }),
];

const leaves: readonly HitVariant[] = [
  v('сухе шурхотіння', () => amp(rustle(0.4, [[0, 300], [0.15, 220], [0.4, 30]], 3000, 7500, 1.2, 230), [[0, 0.3], [0.05, 1], [0.4, 0.2]])),
  v('хрусткий килим', () => {
    const cr = grains(0.38, [[0, 160], [0.38, 20]], () => burst(0.02, 'bp', rr(1500, 4500), 2.5, 120, 0.0004));
    const body = amp(biquad(noise(0.35), 'bp', 4000, 0.8), [[0, 0], [0.01, 0.35], [0.35, 0]]);
    return add(cr, scale(body, 0.4));
  }),
  v('шурх-шурх', () => {
    const a = amp(rustle(0.25, 260, 2500, 6500, 1, 200), [[0, 0], [0.03, 1], [0.25, 0.1]]);
    const b = amp(rustle(0.25, 260, 3500, 8000, 1, 200), [[0, 0], [0.03, 1], [0.25, 0.1]]);
    return seq([0, a, 1], [0.17, b, 0.9]);
  }),
];

const hay: readonly HitVariant[] = [
  v('солома + пі-пі', () => {
    const straw = amp(biquad(noise(0.4), 'bp', [[0, 1800], [0.35, 900]], 0.7), [[0, 0], [0.03, 1], [0.12, 0.5], [0.35, 0]]);
    const fine = rustle(0.3, 120, 2000, 5000, 1.5, 160);
    return seq([0, add(scale(straw, 0.6), scale(fine, 0.5))], [0.2, peep(3000), 0.9], [0.33, peep(3400), 0.8]);
  }),
  v('пух і пташеня', () => {
    const thud = decay(biquad(noise(0.15), 'lp', 600, 0.8), 20, 0.004);
    const straw = amp(rustle(0.3, 150, 1500, 4000, 1.2, 140), [[0, 1], [0.3, 0.1]]);
    return seq([0, add(thud, scale(straw, 0.7))], [0.17, peep(3200, 0.07), 0.8], [0.26, peep(3200, 0.07), 0.8], [0.35, peep(3700, 0.1), 0.9]);
  }),
  v('шурх + трель', () => {
    const straw = amp(rustle(0.3, 200, 1800, 5500, 1.1, 180), [[0, 0.5], [0.05, 1], [0.3, 0]]);
    const trill = add(...[0, 0.06, 0.12, 0.18].map((t, i) => seq([t, peep(3000 + i * 250, 0.045), 1])));
    return add(straw, seq([0.18, trill, 0.8]));
  }),
];

const tumbleweed: readonly HitVariant[] = [
  v('хрускіт гілочок', () => {
    const tw = grains(0.45, [[0, 70], [0.45, 25]], () => burst(0.006, 'bp', rr(2500, 6500), 4, 300, 0.0003));
    return add(tw, scale(amp(biquad(noise(0.4), 'hp', 5500, 0.7), [[0, 0], [0.02, 0.15], [0.4, 0]]), 0.5));
  }),
  v('повітряне сухе дзьобання', () => {
    const air = amp(biquad(noise(0.5), 'bp', [[0, 3500], [0.5, 6000]], 0.6), [[0, 0], [0.05, 0.4], [0.2, 0.15], [0.5, 0]]);
    const ticks = grains(0.45, 45, () => decay(osc('square', 0.008, { f: rr(1200, 2400) }), 400, 0.0003));
    return add(air, scale(ticks, 0.25));
  }),
  v('скік-скік + хрускіт', () => {
    const tick = () => add(burst(0.03, 'bp', rr(2800, 4000), 2, 150, 0.0005), scale(decay(osc('sine', 0.05, { f: [[0, 400], [0.05, 220]] }), 60, 0.001), 0.5));
    const crack = (d: number) => grains(d, 150, () => burst(0.006, 'bp', rr(3000, 7000), 4, 300, 0.0003));
    return seq([0, add(tick(), crack(0.1)), 1], [0.14, add(tick(), crack(0.12)), 0.8], [0.27, add(tick(), crack(0.12)), 0.6]);
  }),
];

const balloons: readonly HitVariant[] = [
  v('пух-пух-пух', () => seq([0, pop(1800, 240), 1], [0.11, pop(2400, 300), 0.9], [0.2, pop(1500, 200), 0.8])),
  v('пух + конфеті', () => {
    const conf = sparkle(0.4, 40, 3500, 8000);
    return add(seq([0, pop(), 1], [0.1, pop(2200, 260), 0.8]), seq([0.05, scale(conf, 0.25)]));
  }),
  v('писк і пух', () => {
    const sq = amp(osc('tri', 0.14, { f: [[0, 1500], [0.14, 2600]], vib: 0.03, vibHz: 35 }), ahr(0.005, 0.05, 0.08, 0.5));
    return seq([0, sq], [0.14, pop(1700, 230), 1], [0.26, pop(2300, 280), 0.8], [0.33, scale(sparkle(0.3, 30), 0.2)]);
  }),
];

const ball: readonly HitVariant[] = [
  v('бо-о-інь!', () => boing(0.6, 190, 0.35, 11, 5, 1.0, 0.4)),
  v('пружинний дзинь', () => {
    const b = boing(0.55, 260, 0.6, 16, 7, 0.8, 0.2);
    return add(b, scale(burst(0.03, 'lp', 1500, 0.8, 100, 0.0005), 0.4));
  }),
  v('скік-скік-бом', () => {
    const b = (f: number) => add(boing(0.18, f, 0.25, 8, 12, 0.8, 0.3), scale(burst(0.02, 'lp', 900, 0.8, 150, 0.0005), 0.3));
    return seq([0, b(150), 1], [0.17, b(190), 0.8], [0.3, b(240), 0.6]);
  }),
];

const ring: readonly HitVariant[] = [
  v('писк вінілу', () => {
    const sq = amp(biquad(osc('saw', 0.22, { f: [[0, 900], [0.08, 2000], [0.22, 1400]], jitter: 0.04 }), 'bp', 2200, 2.5), ahr(0.01, 0.1, 0.11));
    return add(sq, seq([0.1, scale(boing(0.3, 220, 0.2, 10, 8, 1, 0.1), 0.6)]));
  }),
  v('повітря пфф + боїнг', () => {
    const puff = amp(biquad(noise(0.2), 'bp', [[0, 1800], [0.2, 900]], 0.8), [[0, 0], [0.01, 1], [0.2, 0]]);
    return add(scale(puff, 0.7), seq([0.03, boing(0.35, 330, 0.25, 9, 9, 1.2, 0.1), 0.8]));
  }),
  v('гумове ціп-ціп', () => {
    const sq = (f: number) => amp(osc('tri', 0.07, { f: [[0, f], [0.07, f * 1.7]] }), ahr(0.004, 0.02, 0.045));
    return add(seq([0, sq(1100), 1], [0.08, sq(1400), 0.9], [0.17, sq(1800), 0.8]), seq([0.17, scale(boing(0.25, 300, 0.2, 12, 10, 1, 0.1), 0.6)]));
  }),
];

const candy: readonly HitVariant[] = [
  v('дзвіночок + обгортка', () => {
    const wrap = grains(0.3, [[0, 220], [0.3, 40]], () => burst(0.005, 'hp', rr(4000, 8000), 1, 300, 0.0003));
    return seq([0, scale(wrap, 0.6)], [0.03, bell(1568, 0.5, 6), 0.6], [0.11, bell(2093, 0.4, 7), 0.45], [0, scale(boing(0.3, 200, 0.2, 9, 10, 1, 0.2), 0.4)]);
  }),
  v('зоряна арпеджіо', () => {
    const notes = [1319, 1568, 1976, 2637];
    return seq(...notes.map((f, i) => [i * 0.06, bell(f, 0.35, 8), 0.5] as const), [0.02, scale(sparkle(0.3, 60), 0.15)]);
  }),
  v('хрусь обгортки + боп', () => {
    const crinkle = grains(0.25, 180, () => burst(0.007, 'bp', rr(4500, 9000), 2, 250, 0.0003));
    return add(seq([0, crinkle, 0.7]), seq([0.05, boing(0.25, 280, 0.25, 12, 12, 1, 0.1), 0.7], [0.12, bell(1760, 0.4, 7), 0.4]));
  }),
];

const snowman: readonly HitVariant[] = [
  v('пух + сніг', () => {
    const puff = amp(biquad(noise(0.2), 'lp', [[0, 1600], [0.2, 400]], 0.7), [[0, 0], [0.006, 1], [0.2, 0]]);
    return add(puff, scale(crunch(0.3, [[0, 250], [0.3, 40]], 1500, 3500), 0.5), seq([0.15, scale(sparkle(0.4, 18, 4000, 8000), 0.1)]));
  }),
  v('бум + морквяна нотка', () => {
    const thump = decay(osc('sine', 0.2, { f: [[0, 150], [0.15, 80]] }), 18, 0.003);
    const snow = amp(biquad(noise(0.35), 'bp', 2500, 0.6), [[0, 0], [0.01, 0.6], [0.35, 0]]);
    const boop = amp(osc('sine', 0.1, { f: [[0, 520], [0.1, 340]] }), ahr(0.005, 0.03, 0.06, 0.8));
    return add(scale(thump, 0.8), scale(snow, 0.5), seq([0.1, boop, 0.7]));
  }),
  v('м\'який хрум', () => {
    const cr = crunch(0.35, [[0, 120], [0.1, 220], [0.35, 20]], 800, 2500);
    return add(cr, scale(amp(biquad(noise(0.3), 'lp', 900, 0.7), [[0, 0], [0.02, 0.5], [0.3, 0]]), 0.5), seq([0.2, scale(bloop(700, 0.08, 1.3), 0.3)]));
  }),
];

const snowrock: readonly HitVariant[] = [
  v('глухий бац + хруст', () => {
    const thud = decay(osc('sine', 0.25, { f: [[0, 130], [0.1, 60]] }), 22, 0.002);
    return add(thud, scale(crunch(0.28, [[0, 500], [0.1, 150], [0.28, 30]], 1800, 4000), 0.8));
  }),
  v('щільний хрум', () => {
    const cr = grains(0.3, [[0, 450], [0.1, 200], [0.3, 25]], () => burst(0.01, 'bp', rr(1200, 3000), 1.2, 250, 0.0004));
    return add(cr, scale(burst(0.2, 'lp', 400, 0.8, 20, 0.002), 0.9));
  }),
  v('бух і пшик', () => {
    const knock = drive(add(decay(osc('sine', 0.12, { f: [[0, 190], [0.1, 90]] }), 35, 0.001), burst(0.02, 'bp', 2500, 0.8, 200, 0.0004)), 1.5);
    const hiss = amp(biquad(noise(0.25), 'hp', 3000, 0.7), [[0, 0], [0.02, 0.4], [0.25, 0]]);
    return add(knock, scale(hiss, 0.4), seq([0.03, scale(crunch(0.15, 300, 1500, 3000), 0.5)]));
  }),
];

export const SOFT_HITS: HitGroup<K> = { puddle, leaves, hay, tumbleweed, balloons, ball, ring, candy, snowman, snowrock };
