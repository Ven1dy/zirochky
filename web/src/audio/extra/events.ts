/** Extra sounds of the "events" feature (synthesised locally with ../dsp, a few variants each). */

import { add, ahr, amp, bell, biquad, burst, decay, noise, osc, scale, seq, syllable } from '../dsp';
import type { HitVariant } from '../hits/types';
import type { ExtraGroup } from './types';

/** One friendly train toot: two detuned saws through a lowpass. */
const toot = (f: number, dur: number, third = 1.26): Float32Array =>
  amp(
    biquad(add(osc('saw', dur, { f, vib: 0.006, vibHz: 5 }), scale(osc('saw', dur, { f: f * third }), 0.8), scale(osc('tri', dur, { f: f / 2 }), 0.6)), 'lp', f * 4, 0.8),
    ahr(0.03, dur * 0.55, dur * 0.4),
  );

/** «Ту-ту»: two toots, the second a little higher and longer. */
const horn = (f: number, gap: number, third = 1.26): Float32Array =>
  seq([0, toot(f, 0.26, third)], [gap, toot(f * 1.12, 0.38, third)]);

/** One steam puff: lowpassed noise plus a soft thump. */
const puff = (lp: number, thump: number): Float32Array =>
  add(
    burst(0.2, 'lp', [[0, lp], [0.2, lp * 0.4]], 0.7, 13, 0.01),
    scale(decay(osc('sine', 0.16, { f: [[0, thump], [0.15, thump * 0.7]] }), 18, 0.004), 0.7),
  );

/** «Чух-чух»: two puffs. */
const chug = (lp: number, thump: number, gap: number): Float32Array =>
  seq([0, puff(lp, thump), 1], [gap, puff(lp * 0.85, thump * 0.9), 0.8]);

/** Crossing bell: quick alternating dings. */
const dings = (f: number, gap: number, n: number, alt: number): Float32Array =>
  seq(...Array.from({ length: n }, (_, i) => [i * gap, bell(i % 2 === 0 ? f : f * alt, 0.35, 7), 1 - i * 0.06] as const));

/** Tunnel echo: three fading round "oo" calls. */
const echo = (f: number, gap: number): Float32Array => {
  const call = (g: number): Float32Array =>
    scale(
      syllable(0.28, [[0, f * 1.1], [0.28, f * 0.9]], [[0, 'o'], [0.28, 'u']], ahr(0.04, 0.08, 0.16), { vib: 0.015, breath: 0.05 }),
      g,
    );
  return seq([0, call(0.5)], [gap, call(0.3)], [gap * 2, call(0.16)]);
};

/** Soft whoosh when the road dives into / out of a tunnel. */
const whoosh = (lo: number, hi: number, dur: number): Float32Array =>
  add(
    amp(biquad(noise(dur), 'bp', [[0, lo], [dur * 0.5, hi], [dur, lo * 0.8]], 1.2), ahr(dur * 0.35, dur * 0.1, dur * 0.5)),
    scale(amp(osc('sine', dur, { f: [[0, 90], [dur, 60]] }), ahr(dur * 0.3, 0.05, dur * 0.65)), 0.4),
  );

const v = (label: string, make: () => Float32Array): HitVariant => ({ label, make });

export const EVENTS_SFX: ExtraGroup = {
  event_train_horn: {
    name: 'Гудок потяга: ту-ту',
    variants: [
      v('ту-ту (м\'який)', () => horn(392, 0.34)),
      v('ту-ту (вищий)', () => horn(466, 0.32, 1.2)),
      v('ту-ту (низький)', () => horn(330, 0.38, 1.33)),
    ],
  },
  event_train_chug: {
    name: 'Потяг: чух-чух',
    rmsDb: -23.5,
    variants: [
      v('чух-чух', () => chug(900, 110, 0.24)),
      v('чух-чух (м\'яко)', () => chug(650, 90, 0.27)),
      v('чух-чух (швидко)', () => chug(1100, 130, 0.2)),
    ],
  },
  event_bell: {
    name: 'Переїзд: дзень-дзень',
    rmsDb: -22,
    variants: [
      v('дзень (чотири)', () => dings(1180, 0.18, 4, 0.89)),
      v('дзень (вищий)', () => dings(1480, 0.16, 4, 0.84)),
      v('дзень (три)', () => dings(1000, 0.22, 3, 0.9)),
    ],
  },
  event_echo: {
    name: 'Тунель: відлуння',
    rmsDb: -26,
    variants: [
      v('відлуння', () => echo(300, 0.3)),
      v('відлуння (вище)', () => echo(380, 0.27)),
      v('відлуння (низьке)', () => echo(240, 0.33)),
    ],
  },
  event_tunnel: {
    name: 'Тунель: вжух',
    rmsDb: -23,
    variants: [
      v('вжух', () => whoosh(400, 1400, 0.7)),
      v('вжух (глибший)', () => whoosh(250, 900, 0.8)),
    ],
  },
};
