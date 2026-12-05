/** Extra sounds of the "weather" feature (synthesised locally with ../dsp, a few variants each). */

import { add, ahr, amp, bell, biquad, burst, decay, frames, grains, noise, osc, rr, scale, seq } from '../dsp';
import type { ExtraGroup } from './types';

/**
 * Seamless loop: renders `len + fade` seconds and folds the tail over the head with an equal-power
 * crossfade, so the loop point has no click.
 */
function loopable(len: number, make: (dur: number) => Float32Array): Float32Array {
  const fade = 0.25;
  const x = make(len + fade);
  const n = frames(len);
  const m = frames(fade);
  const out = x.slice(0, n);
  for (let i = 0; i < m; i++) {
    const a = (i / m) * Math.PI * 0.5;
    out[i] = out[i]! * Math.sin(a) + x[n + i]! * Math.cos(a);
  }
  return out;
}

/** Soft rain patter: a hushed noise bed plus many tiny drops. */
function rain(hush: number, lo: number, hi: number, rate: number): Float32Array {
  return loopable(4, (dur) => {
    const bed = scale(biquad(biquad(noise(dur), 'lp', hi, 0.6), 'hp', lo, 0.6), hush);
    const drops = grains(dur, rate, () => burst(0.012, 'bp', rr(lo * 2, hi * 1.5), 1.4, 220, 0.0004));
    return add(bed, scale(drops.slice(0, bed.length), 0.5));
  });
}

/** One round water drip: a short sine blip with a rising glide. */
const drip = (f: number): Float32Array =>
  decay(osc('sine', 0.14, { f: [[0, f], [0.05, f * 1.7]] }), 30, 0.002);

/** Sparkly ascending jingle of bells. */
function jingle(notes: readonly number[], step: number, k: number): Float32Array {
  const clips = notes.map((f, i) => [i * step, bell(f, 0.9, k), 0.8] as const);
  return seq(...clips);
}

/** Wind gust: band-passed noise swelling and fading, with a slow wobble. */
function whoosh(dur: number, f0: number, f1: number): Float32Array {
  const x = biquad(noise(dur), 'bp', [[0, f0], [dur * 0.5, f1], [dur, f0]], 0.8);
  return amp(x, ahr(dur * 0.35, dur * 0.1, dur * 0.55));
}

export const WEATHER_SFX: ExtraGroup = {
  weather_rain: {
    name: 'Дощик (петля)',
    rmsDb: -24.5,
    variants: [
      { label: 'ніжний', make: () => rain(0.6, 900, 5200, 70) },
      { label: 'густіший', make: () => rain(0.8, 700, 4200, 120) },
      { label: 'тихий', make: () => rain(0.4, 1200, 6000, 45) },
    ],
  },
  weather_drip: {
    name: 'Крапля',
    rmsDb: -24,
    variants: [
      { label: 'бульк', make: () => drip(900) },
      { label: 'високо', make: () => drip(1400) },
      { label: 'низько', make: () => seq([0, drip(620), 1], [0.09, drip(820), 0.5]) },
    ],
  },
  weather_rainbow: {
    name: 'Веселка',
    rmsDb: -17,
    variants: [
      { label: 'дзвіночки', make: () => jingle([784, 988, 1175, 1568, 1976], 0.11, 4) },
      { label: 'арпеджіо', make: () => jingle([659, 784, 988, 1319, 1568, 1976], 0.09, 5) },
      { label: 'лунко', make: () => add(jingle([523, 659, 784, 1047], 0.14, 3), scale(jingle([1047, 1319, 1568, 2093], 0.14, 6), 0.5)) },
    ],
  },
  weather_wind: {
    name: 'Вітерець',
    rmsDb: -23.5,
    variants: [
      { label: 'шух', make: () => whoosh(3, 500, 1100) },
      { label: 'вищий', make: () => whoosh(2.6, 800, 1700) },
      { label: 'низький', make: () => whoosh(3.4, 350, 800) },
    ],
  },
};

