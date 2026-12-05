/**
 * Small offline synth toolkit for the obstacle hit sounds (hits/). Pure functions, no Web Audio:
 * everything returns mono Float32Array samples at SR. Envelopes and pitches are Curves over seconds.
 */

export const SR = 44100;
export const TAU = Math.PI * 2;

/** Value over time, seconds. Constant, or piecewise-linear points [t, v]. */
export type Curve = number | readonly (readonly [number, number])[];

export function at(c: Curve, t: number): number {
  if (typeof c === 'number') return c;
  const first = c[0];
  if (!first) return 0;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < c.length; i++) {
    const b = c[i]!;
    if (t <= b[0]) {
      const a = c[i - 1]!;
      return a[1] + ((b[1] - a[1]) * (t - a[0])) / Math.max(1e-9, b[0] - a[0]);
    }
  }
  return c[c.length - 1]![1];
}

export const frames = (dur: number): number => Math.max(1, Math.round(dur * SR));

/** Uniform random in [a, b). */
export const rr = (a: number, b: number): number => a + Math.random() * (b - a);

/** PolyBLEP correction for band-limited saw/square edges. */
function blep(t: number, dt: number): number {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

export type Wave = 'sine' | 'tri' | 'saw' | 'square';

export interface OscOpts {
  /** Pitch in Hz over time. */
  readonly f: Curve;
  /** Vibrato depth (fraction of pitch) and rate (Hz). */
  readonly vib?: number;
  readonly vibHz?: number;
  /** Square duty cycle. */
  readonly duty?: number;
  /** Random pitch jitter (fraction), smoothed: makes animal voices rough. */
  readonly jitter?: number;
}

export function osc(wave: Wave, dur: number, o: OscOpts): Float32Array {
  const n = frames(dur);
  const out = new Float32Array(n);
  const vib = o.vib ?? 0;
  const vibHz = o.vibHz ?? 6;
  const duty = o.duty ?? 0.5;
  const jit = o.jitter ?? 0;
  let ph = 0;
  let j = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (jit > 0) j += (Math.random() * 2 - 1 - j) * 0.02;
    const f = at(o.f, t) * (1 + vib * Math.sin(TAU * vibHz * t) + jit * j);
    const dt = Math.min(0.5, Math.max(0, f / SR));
    let s: number;
    switch (wave) {
      case 'sine':
        s = Math.sin(TAU * ph);
        break;
      case 'tri':
        s = 1 - 4 * Math.abs(ph - 0.5);
        break;
      case 'saw':
        s = 2 * ph - 1 - blep(ph, dt);
        break;
      case 'square': {
        s = ph < duty ? 1 : -1;
        s += blep(ph, dt);
        s -= blep((ph + 1 - duty) % 1, dt);
        break;
      }
    }
    out[i] = s;
    ph += dt;
    if (ph >= 1) ph -= 1;
  }
  return out;
}

export function noise(dur: number): Float32Array {
  const out = new Float32Array(frames(dur));
  for (let i = 0; i < out.length; i++) out[i] = Math.random() * 2 - 1;
  return out;
}

export type FilterKind = 'lp' | 'bp' | 'hp';

/** Time-varying biquad (RBJ). Coefficients are refreshed every 16 samples. bp has 0 dB peak gain. */
export function biquad(x: Float32Array, kind: FilterKind, f: Curve, q: number): Float32Array {
  const out = new Float32Array(x.length);
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    if ((i & 15) === 0) {
      const fc = Math.min(SR * 0.45, Math.max(20, at(f, i / SR)));
      const w = (TAU * fc) / SR;
      const cw = Math.cos(w);
      const al = Math.sin(w) / (2 * q);
      const a0 = 1 + al;
      if (kind === 'lp') {
        b0 = (1 - cw) / 2 / a0; b1 = (1 - cw) / a0; b2 = b0;
      } else if (kind === 'hp') {
        b0 = (1 + cw) / 2 / a0; b1 = -(1 + cw) / a0; b2 = b0;
      } else {
        b0 = al / a0; b1 = 0; b2 = -al / a0;
      }
      a1 = (-2 * cw) / a0;
      a2 = (1 - al) / a0;
    }
    const xi = x[i]!;
    const y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = xi; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}

/** Vowel formants (cartoon voice): [F1, F2, F3] Hz. */
export const VOWEL = {
  a: [900, 1500, 3000],
  o: [550, 950, 2800],
  u: [380, 850, 2600],
  i: [330, 2600, 3500],
  e: [550, 2200, 3100],
  y: [400, 1700, 2800],
  m: [280, 1100, 2500],
  /** Nasal duck "a": strong high formants. */
  q: [1000, 1700, 2900],
} as const;
export type Vowel = keyof typeof VOWEL;

/** Formant curve from vowel keyframes [t, vowel]; `shift` scales all formants (small animals > 1). */
export function vowels(keys: readonly (readonly [number, Vowel])[], shift = 1): [Curve, Curve, Curve] {
  const c = (k: 0 | 1 | 2): Curve => keys.map(([t, v]) => [t, VOWEL[v][k] * shift] as const);
  return [c(0), c(1), c(2)];
}

/** Source through three parallel formant resonators. */
export function formant(src: Float32Array, f: readonly [Curve, Curve, Curve], q = 7, gains: readonly number[] = [1, 0.6, 0.25]): Float32Array {
  const out = new Float32Array(src.length);
  for (let k = 0; k < 3; k++) {
    const y = biquad(src, 'bp', f[k]!, q);
    const g = gains[k] ?? 0;
    for (let i = 0; i < out.length; i++) out[i]! += y[i]! * g;
  }
  return out;
}

/** Multiply by an amplitude curve (seconds). */
export function amp(x: Float32Array, c: Curve): Float32Array {
  for (let i = 0; i < x.length; i++) x[i]! *= at(c, i / SR);
  return x;
}

/** Attack / hold / release envelope as a curve. */
export const ahr = (a: number, h: number, r: number, peak = 1): Curve => [[0, 0], [a, peak], [a + h, peak], [a + h + r, 0]];

/** Exponential-decay envelope (k per second) with a short attack. */
export function decay(x: Float32Array, k: number, attack = 0.003): Float32Array {
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    x[i]! *= Math.min(1, t / attack) * Math.exp(-t * k);
  }
  return x;
}

/** Soft saturation, keeps buzzy sounds round. */
export function drive(x: Float32Array, k: number): Float32Array {
  const norm = Math.tanh(k);
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i]! * k) / norm;
  return x;
}

export function add(...xs: Float32Array[]): Float32Array {
  const n = Math.max(...xs.map((x) => x.length));
  const out = new Float32Array(n);
  for (const x of xs) for (let i = 0; i < x.length; i++) out[i]! += x[i]!;
  return out;
}

export function scale(x: Float32Array, g: number): Float32Array {
  for (let i = 0; i < x.length; i++) x[i]! *= g;
  return x;
}

/** Places clips on a timeline: [start seconds, clip, gain]. */
export function seq(...clips: (readonly [number, Float32Array, number?])[]): Float32Array {
  let n = 0;
  for (const [t, c] of clips) n = Math.max(n, Math.round(t * SR) + c.length);
  const out = new Float32Array(n);
  for (const [t, c, g = 1] of clips) {
    const s = Math.round(t * SR);
    for (let i = 0; i < c.length; i++) out[s + i]! += c[i]! * g;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

/** A voiced syllable: saw source through moving formants. */
export function syllable(
  dur: number,
  pitch: Curve,
  vow: readonly (readonly [number, Vowel])[],
  env: Curve,
  o: { breath?: number; vib?: number; vibHz?: number; q?: number; shift?: number; jitter?: number } = {},
): Float32Array {
  let src = osc('saw', dur, { f: pitch, vib: o.vib ?? 0.012, vibHz: o.vibHz ?? 6.5, jitter: o.jitter });
  if (o.breath) src = add(src, scale(noise(dur), o.breath));
  return amp(formant(src, vowels(vow, o.shift), o.q ?? 7), env);
}

/** Struck bell: inharmonic partials with their own decays. */
export function bell(f: number, dur: number, k = 5): Float32Array {
  const parts: readonly (readonly [number, number, number])[] = [
    [1, 1, 1], [2.0, 0.5, 1.6], [2.76, 0.45, 2.2], [5.4, 0.25, 3.5], [8.93, 0.12, 5],
  ];
  const out = new Float32Array(frames(dur));
  for (const [r, g, dk] of parts) {
    if (f * r > SR * 0.45) continue;
    const x = decay(osc('sine', dur, { f: f * r, vib: 0.002, vibHz: 5 }), k * dk, 0.001);
    for (let i = 0; i < out.length; i++) out[i]! += x[i]! * g;
  }
  const tick = decay(biquad(noise(0.02), 'hp', 5000, 0.7), 300, 0.0005);
  for (let i = 0; i < tick.length; i++) out[i]! += tick[i]! * 0.3;
  return out;
}

/** One mode of a struck object: [frequency Hz, gain, decay per second]. */
export type Mode = readonly [number, number, number];

/**
 * Modal impact (wood, stone, plastic, metal): decaying sine partials plus a filtered noise "contact"
 * transient. `bend` multiplies every mode's pitch by the end of the sound (e.g. 0.9 = slight droop).
 */
export function modal(modes: readonly Mode[], dur: number, o: { hit?: number; hitF?: number; hitQ?: number; bend?: number } = {}): Float32Array {
  const out = new Float32Array(frames(dur));
  const bend = o.bend ?? 1;
  for (const [f, g, k] of modes) {
    if (f > SR * 0.45) continue;
    const x = decay(osc('sine', dur, { f: [[0, f], [dur, f * bend]] }), k, 0.0008);
    for (let i = 0; i < out.length; i++) out[i]! += x[i]! * g;
  }
  const hit = o.hit ?? 0.5;
  if (hit > 0) {
    const tr = decay(biquad(noise(0.04), 'bp', o.hitF ?? 2500, o.hitQ ?? 0.8), 180, 0.0005);
    for (let i = 0; i < tr.length && i < out.length; i++) out[i]! += tr[i]! * hit;
  }
  return out;
}

/**
 * Scatter of short grains over `dur`: rattles, gravel, rustles, coin jingles. `rate` is grains per
 * second over time; each grain is made by `grain()` and placed with random gain in [0.4, 1].
 */
export function grains(dur: number, rate: Curve, grain: () => Float32Array): Float32Array {
  const out = new Float32Array(frames(dur) + Math.round(0.3 * SR));
  let t = 0;
  for (;;) {
    const r = Math.max(0.5, at(rate, t));
    t += (-Math.log(1 - Math.random()) / r);
    if (t >= dur) break;
    const g = grain();
    const s = Math.round(t * SR);
    const a = rr(0.4, 1);
    for (let i = 0; i < g.length && s + i < out.length; i++) out[s + i]! += g[i]! * a;
  }
  return out;
}

/** Filtered noise burst: kind/freq/q, length and exponential decay. */
export const burst = (dur: number, kind: FilterKind, f: Curve, q: number, k: number, attack = 0.002): Float32Array =>
  decay(biquad(noise(dur), kind, f, q), k, attack);

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

/**
 * Loudness of every hit sound: loudest 100 ms window, K-weighted (LUFS-style, see kLoudest), before
 * the engine's hit gain. K-weighting counts bright sounds louder than dull ones, as the ear does, so a
 * rustle and a clonk land at the same perceived level.
 */
export const HIT_RMS_DB = -17;

/** One biquad pass with fixed coefficients (b0 b1 b2, a1 a2 normalised by a0). */
function iir(x: Float32Array, b0: number, b1: number, b2: number, a1: number, a2: number): Float32Array {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    const o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = o;
    y[i] = o;
  }
  return y;
}

/**
 * Loudest 100 ms window of x in dB (LUFS-style): ITU BS.1770 K-weighting (+4 dB shelf above ~1.5 kHz,
 * high-pass at 38 Hz), then mean square. Shared by the hit, extra and voice normalisers and matches the
 * meter the music levels in AudioEngine were set with. -Infinity for silence.
 */
export function kLoudest(x: Float32Array, rate = SR): number {
  const A = Math.pow(10, 4 / 40);
  let w = (TAU * 1500) / rate;
  let al = Math.sin(w) / Math.SQRT2;
  let c = Math.cos(w);
  const sa = 2 * Math.sqrt(A) * al;
  let a0 = A + 1 - (A - 1) * c + sa;
  let y = iir(x,
    (A * (A + 1 + (A - 1) * c + sa)) / a0, (-2 * A * (A - 1 + (A + 1) * c)) / a0, (A * (A + 1 + (A - 1) * c - sa)) / a0,
    (2 * (A - 1 - (A + 1) * c)) / a0, (A + 1 - (A - 1) * c - sa) / a0);
  w = (TAU * 38) / rate;
  al = Math.sin(w);
  c = Math.cos(w);
  a0 = 1 + al;
  y = iir(y, (1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, (-2 * c) / a0, (1 - al) / a0);
  const win = Math.round(0.1 * rate);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < y.length; i++) {
    sum += y[i]! * y[i]!;
    if (i >= win) sum -= y[i - win]! * y[i - win]!;
    best = Math.max(best, sum / win);
  }
  return best > 0 ? 10 * Math.log10(best) - 0.691 : -Infinity;
}

/**
 * Trims trailing silence, fades the edges, scales so the loudest 100 ms window hits rmsDb (K-weighted,
 * see kLoudest) and keeps the peak under 0.95. All hit sounds pass through this, so they sit at one loudness.
 */
export function finish(x: Float32Array, rmsDb = HIT_RMS_DB): Float32Array {
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]!));
  let end = x.length;
  while (end > 1 && Math.abs(x[end - 1]!) < peak * 0.002) end--;
  x = x.slice(0, Math.max(1, end));
  const fadeIn = Math.min(x.length, Math.round(0.001 * SR));
  const fadeOut = Math.min(x.length, Math.round(0.012 * SR));
  for (let i = 0; i < fadeIn; i++) x[i]! *= i / fadeIn;
  for (let i = 0; i < fadeOut; i++) x[x.length - 1 - i]! *= i / fadeOut;
  peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]!));
  const loud = kLoudest(x);
  if (!Number.isFinite(loud)) return x;
  let g = Math.pow(10, (rmsDb - loud) / 20);
  if (peak * g > 0.95) g = 0.95 / peak;
  return scale(x, g);
}
