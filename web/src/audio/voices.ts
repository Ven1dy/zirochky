/**
 * Hero voices: one small synth recipe per hero (horns, sirens, bells, animal calls, kid voices).
 * Pure functions, no Web Audio: renderVoice() returns mono samples at VOICE_RATE, loudness-matched
 * so every hero sounds equally loud (peak 100 ms RMS at VOICE_RMS_DB).
 */

export const VOICE_RATE = 44100;
/** Loudest 100 ms window of every voice, dBFS (before the engine's voice gain). */
const VOICE_RMS_DB = -17;

const SR = VOICE_RATE;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Toolkit
// ---------------------------------------------------------------------------

/** Value over time, seconds. Constant, or piecewise-linear points [t, v]. */
type Curve = number | readonly (readonly [number, number])[];

function at(c: Curve, t: number): number {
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

const frames = (dur: number): number => Math.max(1, Math.round(dur * SR));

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

type Wave = 'sine' | 'tri' | 'saw' | 'square';

interface OscOpts {
  /** Pitch in Hz over time. */
  readonly f: Curve;
  /** Vibrato depth (fraction of pitch) and rate (Hz). */
  readonly vib?: number;
  readonly vibHz?: number;
  /** Square duty cycle. */
  readonly duty?: number;
}

function osc(wave: Wave, dur: number, o: OscOpts): Float32Array {
  const n = frames(dur);
  const out = new Float32Array(n);
  const vib = o.vib ?? 0;
  const vibHz = o.vibHz ?? 6;
  const duty = o.duty ?? 0.5;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = at(o.f, t) * (1 + vib * Math.sin(TAU * vibHz * t));
    const dt = Math.min(0.5, f / SR);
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

function noise(dur: number): Float32Array {
  const out = new Float32Array(frames(dur));
  for (let i = 0; i < out.length; i++) out[i] = Math.random() * 2 - 1;
  return out;
}

/** Time-varying biquad (RBJ). Coefficients are refreshed every 16 samples. */
function biquad(x: Float32Array, kind: 'lp' | 'bp' | 'hp', f: Curve, q: number): Float32Array {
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

/** Vowel formants (cartoon / child voice): [F1, F2, F3] Hz. */
const VOWEL = {
  a: [900, 1500, 3000],
  o: [550, 950, 2800],
  u: [380, 850, 2600],
  i: [330, 2600, 3500],
  e: [550, 2200, 3100],
  y: [400, 1700, 2800],
  m: [280, 1100, 2500],
} as const;
type Vowel = keyof typeof VOWEL;

/** Formant curve from vowel keyframes [t, vowel]. */
function vowels(keys: readonly (readonly [number, Vowel])[]): [Curve, Curve, Curve] {
  const c = (k: 0 | 1 | 2): Curve => keys.map(([t, v]) => [t, VOWEL[v][k]] as const);
  return [c(0), c(1), c(2)];
}

/** Source through three parallel formant resonators. */
function formant(src: Float32Array, f: readonly [Curve, Curve, Curve], q = 7): Float32Array {
  const out = new Float32Array(src.length);
  const gains = [1, 0.6, 0.25];
  for (let k = 0; k < 3; k++) {
    const y = biquad(src, 'bp', f[k]!, q);
    const g = gains[k]!;
    for (let i = 0; i < out.length; i++) out[i]! += y[i]! * g;
  }
  return out;
}

/** Multiply by an amplitude curve (seconds). */
function amp(x: Float32Array, c: Curve): Float32Array {
  for (let i = 0; i < x.length; i++) x[i]! *= at(c, i / SR);
  return x;
}

/** Attack / hold / release envelope as a curve. */
const ahr = (a: number, h: number, r: number, peak = 1): Curve => [[0, 0], [a, peak], [a + h, peak], [a + h + r, 0]];

/** Exponential-decay envelope with a short attack. */
function decay(x: Float32Array, k: number, attack = 0.003): Float32Array {
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    x[i]! *= Math.min(1, t / attack) * Math.exp(-t * k);
  }
  return x;
}

/** Soft saturation, keeps buzzy sounds round. */
function drive(x: Float32Array, k: number): Float32Array {
  const norm = Math.tanh(k);
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i]! * k) / norm;
  return x;
}

function add(...xs: Float32Array[]): Float32Array {
  const n = Math.max(...xs.map((x) => x.length));
  const out = new Float32Array(n);
  for (const x of xs) for (let i = 0; i < x.length; i++) out[i]! += x[i]!;
  return out;
}

function scale(x: Float32Array, g: number): Float32Array {
  for (let i = 0; i < x.length; i++) x[i]! *= g;
  return x;
}

/** Places clips on a timeline: [start seconds, clip, gain]. */
function seq(...clips: (readonly [number, Float32Array, number?])[]): Float32Array {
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

/** Car horn: two detuned square tones through a horn-like lowpass. */
function horn(dur: number, f1: number, f2: number, bright = 2200): Float32Array {
  const a = osc('square', dur, { f: f1, duty: 0.42 });
  const b = osc('square', dur, { f: f2, duty: 0.38 });
  let x = add(a, b);
  x = biquad(x, 'lp', bright, 1.2);
  x = add(x, scale(biquad(x, 'bp', bright * 0.55, 3), 0.8));
  return amp(drive(x, 1.4), ahr(0.012, dur - 0.05, 0.035));
}

/** Struck bell: inharmonic partials with their own decays. */
function bell(f: number, dur: number, k = 5): Float32Array {
  const parts: readonly (readonly [number, number, number])[] = [
    [1, 1, 1], [2.0, 0.5, 1.6], [2.76, 0.45, 2.2], [5.4, 0.25, 3.5], [8.93, 0.12, 5],
  ];
  const out = new Float32Array(frames(dur));
  for (const [r, g, dk] of parts) {
    if (f * r > SR * 0.45) continue;
    const x = decay(osc('sine', dur, { f: f * r, vib: 0.002, vibHz: 5 }), k * dk, 0.001);
    for (let i = 0; i < out.length; i++) out[i]! += x[i]! * g;
  }
  // tiny metallic tick at the strike
  const tick = decay(biquad(noise(0.02), 'hp', 5000, 0.7), 300, 0.0005);
  for (let i = 0; i < tick.length; i++) out[i]! += tick[i]! * 0.3;
  return out;
}

/** A voiced syllable: glottal-ish saw through moving formants. */
function syllable(
  dur: number,
  pitch: Curve,
  vow: readonly (readonly [number, Vowel])[],
  env: Curve,
  o: { breath?: number; vib?: number; q?: number } = {},
): Float32Array {
  let src = osc('saw', dur, { f: pitch, vib: o.vib ?? 0.012, vibHz: 6.5 });
  if (o.breath) src = add(src, scale(noise(dur), o.breath));
  return amp(formant(src, vowels(vow), o.q ?? 7), env);
}

/** Siren: smooth tone whose pitch follows the curve. */
function siren(dur: number, f: Curve, wave: Wave, lp: number): Float32Array {
  const x = biquad(osc(wave, dur, { f }), 'lp', lp, 0.9);
  return amp(x, ahr(0.03, dur - 0.1, 0.07));
}

// ---------------------------------------------------------------------------
// Natural voice core: glottal pulses with jitter/shimmer/breath, cascade formants, a little room
// ---------------------------------------------------------------------------

/** Roughly Gaussian random in about [-1, 1]. */
const rnd = (): number => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

/** Like at(), but eased (cosine) between points: contours curve instead of bending at corners. */
function atS(c: Curve, t: number): number {
  if (typeof c === 'number') return c;
  const first = c[0];
  if (!first) return 0;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < c.length; i++) {
    const b = c[i]!;
    if (t <= b[0]) {
      const a = c[i - 1]!;
      const u = (t - a[0]) / Math.max(1e-9, b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * (1 - Math.cos(Math.PI * u)) * 0.5;
    }
  }
  return c[c.length - 1]![1];
}

/** Slow random wander in [-depth, depth]: three sines at random rates near `rate` Hz. */
function wobble(rate: number, depth: number): (t: number) => number {
  const p = [0, 1, 2].map(() => [rate * (0.6 + Math.random() * 0.9), Math.random() * TAU] as const);
  return (t) => (depth * p.reduce((s, [f, ph]) => s + Math.sin(TAU * f * t + ph), 0)) / 3;
}

interface GlotOpts {
  /** Cycle-to-cycle pitch randomness (fraction). */
  readonly jitter?: number;
  /** Cycle-to-cycle loudness randomness (fraction). */
  readonly shimmer?: number;
  /** Breath noise mixed into the pulses. */
  readonly breath?: number;
  /** Open quotient of the glottal cycle (0.3 pressed / buzzy … 0.8 soft / breathy). */
  readonly open?: number;
  /** Period doubling, 0..1: hoarse, growly, barky. */
  readonly rough?: number;
  readonly vib?: number;
  readonly vibHz?: number;
  /** Slow pitch wander (fraction). */
  readonly drift?: number;
}

/** Voice source: differentiated Rosenberg glottal pulses, one period at a time. */
function glottal(dur: number, pitch: Curve, o: GlotOpts = {}): Float32Array {
  const n = frames(dur);
  const out = new Float32Array(n);
  const jit = o.jitter ?? 0.012, shim = o.shimmer ?? 0.06, br = o.breath ?? 0.08;
  const open = o.open ?? 0.6, rough = o.rough ?? 0, vib = o.vib ?? 0, vibHz = o.vibHz ?? 5.5;
  const wob = wobble(3, o.drift ?? 0.012);
  const op = open * 0.65, cl = open * 0.35;
  let i = 0, k = 0, prev = 0;
  while (i < n) {
    const t = i / SR;
    const f = atS(pitch, t) * (1 + vib * Math.sin(TAU * vibHz * t) + wob(t));
    let T = (SR / Math.max(20, f)) * (1 + jit * rnd());
    let a = 1 + shim * rnd();
    if (rough > 0 && k & 1) {
      T *= 1 + rough * 0.25;
      a *= 1 - rough * 0.55;
    }
    const len = Math.max(2, Math.round(T));
    for (let j = 0; j < len && i < n; j++, i++) {
      const p = j / len;
      let flow = 0;
      if (p < op) flow = 0.5 * (1 - Math.cos((Math.PI * p) / op));
      else if (p < op + cl) flow = Math.cos((Math.PI / 2) * ((p - op) / cl));
      out[i] = a * ((flow - prev) * len) / 4 + br * (Math.random() * 2 - 1) * (0.35 + flow);
      prev = flow;
    }
    k++;
  }
  return out;
}

/** Klatt two-pole resonator, unity gain at DC; time-varying frequency and bandwidth. */
function reson(x: Float32Array, f: Curve, bw: Curve): Float32Array {
  const out = new Float32Array(x.length);
  let A = 0, B = 0, C = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    if ((i & 15) === 0) {
      const t = i / SR;
      const F = Math.min(SR * 0.45, Math.max(50, atS(f, t)));
      const W = Math.max(20, atS(bw, t));
      C = -Math.exp((-2 * Math.PI * W) / SR);
      B = 2 * Math.exp((-Math.PI * W) / SR) * Math.cos((TAU * F) / SR);
      A = 1 - B - C;
    }
    const y = A * x[i]! + B * y1 + C * y2;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

/** Formant keyframe: [t, F1, F2, F3, F4]. */
type FKey = readonly [number, number, number, number, number];

/** Vocal tract: four cascaded formants from keyframes; `wide` scales the bandwidths; `size` scales all formants. */
function tract(x: Float32Array, keys: readonly FKey[], wide = 1, size = 1): Float32Array {
  const bws = [90, 110, 170, 250];
  let y = x;
  for (let k = 0; k < 4; k++) {
    const f: Curve = keys.map((key) => [key[0], key[k + 1]! * size] as const);
    y = reson(y, f, bws[k]! * wide);
  }
  return biquad(y, 'hp', 120, 0.7);
}

/** Small-room ambience (Schroeder: 4 damped combs + 2 allpasses), mixed in quietly. */
function room(x: Float32Array, mix = 0.14, size = 1): Float32Array {
  const tail = Math.round(0.3 * SR);
  const n = x.length + tail;
  const wet = new Float32Array(n);
  for (const ms of [29.7, 37.1, 41.1, 43.7]) {
    const d = Math.round((ms * size * SR) / 1000);
    const buf = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const fb = i >= d ? buf[i - d]! : 0;
      lp = lp + (fb - lp) * 0.45;
      buf[i] = (i < x.length ? x[i]! : 0) + lp * 0.72;
      wet[i]! += buf[i]! * 0.25;
    }
  }
  let y = wet;
  for (const [ms, g] of [[5, 0.7], [1.7, 0.7]] as const) {
    const d = Math.round((ms * SR) / 1000);
    const o = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const xd = i >= d ? y[i - d]! : 0;
      const yd = i >= d ? o[i - d]! : 0;
      o[i] = -g * y[i]! + xd + g * yd;
    }
    y = o;
  }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (i < x.length ? x[i]! : 0) + y[i]! * mix;
  return out;
}

/** One natural call: glottal source -> tract -> envelope. */
function call(dur: number, pitch: Curve, keys: readonly FKey[], env: Curve, o: GlotOpts & { wide?: number; size?: number } = {}): Float32Array {
  const x = tract(glottal(dur, pitch, o), keys, o.wide ?? 1, o.size ?? 1);
  for (let i = 0; i < x.length; i++) x[i]! *= atS(env, i / SR);
  return x;
}

/** Filtered noise puff (breath, exhaust, sniff). */
function puffN(dur: number, f: Curve, q: number, env: Curve): Float32Array {
  const x = biquad(noise(dur), 'bp', f, q);
  for (let i = 0; i < x.length; i++) x[i]! *= atS(env, i / SR);
  return x;
}

/** Vowel-ish formant sets for natural calls: [F1, F2, F3, F4]. */
const F = {
  m: [280, 1200, 2600, 3600],
  n: [300, 1600, 2700, 3700],
  i: [320, 2400, 3200, 4200],
  e: [500, 2000, 2900, 3900],
  a: [850, 1450, 2700, 3800],
  o: [550, 950, 2600, 3600],
  u: [380, 800, 2500, 3500],
  w: [350, 750, 2400, 3400],
} as const;
type FName = keyof typeof F;
/** Keyframes from [t, vowel] pairs. */
const fk = (...ks: (readonly [number, FName])[]): FKey[] => ks.map(([t, v]) => [t, ...F[v]] as const);

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------

const RECIPES: Record<string, () => Float32Array> = {
  // --- vehicles ---
  car: () => seq([0, horn(0.13, 415, 523)], [0.19, horn(0.17, 415, 523)]),
  taxi: () => seq([0, horn(0.1, 494, 587, 2600)], [0.14, horn(0.1, 494, 587, 2600)], [0.28, horn(0.16, 494, 587, 2600)]),
  bus: () => seq([0, horn(0.26, 330, 392, 1700)], [0.33, horn(0.36, 262, 330, 1600)]),
  truck: () => {
    const blast = (d: number): Float32Array =>
      add(horn(d, 175, 220, 1300), scale(horn(d, 262, 262 * 1.004, 1300), 0.6));
    return seq([0, blast(0.28)], [0.36, blast(0.42)]);
  },
  race: () => {
    const d = 0.7;
    const f: Curve = [[0, 80], [0.15, 160], [0.22, 130], [0.6, 330], [d, 360]];
    let x = add(osc('saw', d, { f }), scale(osc('square', d, { f: [[0, 40], [0.15, 80], [0.22, 65], [0.6, 165], [d, 180]] }), 0.6));
    x = biquad(x, 'lp', [[0, 600], [0.6, 2500], [d, 2000]], 1.5);
    x = add(drive(x, 2), scale(biquad(noise(d), 'bp', [[0, 1500], [d, 5000]], 0.8), 0.25));
    return amp(x, [[0, 0], [0.03, 0.7], [0.2, 0.6], [0.55, 1], [d, 0]]);
  },
  tractor: () =>
    room(amp(engine2(0.9, [[0, 26], [0.9, 30]], 100), [[0, 0], [0.03, 1], [0.8, 1], [0.9, 0]]), 0.1),
  fire: () => {
    const d = 0.95;
    const f: Curve = [[0, 600], [0.24, 980], [0.48, 600], [0.72, 980], [d, 620]];
    return add(siren(d, f, 'tri', 3000), scale(siren(d, f.map(([t, v]) => [t, v * 2] as const), 'sine', 4000), 0.25));
  },
  police: () => {
    const d = 0.8;
    const f: Curve = [[0, 740], [0.05, 990], [0.19, 990], [0.21, 740], [0.38, 740], [0.4, 990], [0.58, 990], [0.6, 740], [d, 740]];
    return siren(d, f, 'square', 1800);
  },
  bike: () => seq([0, bell(1760, 0.45, 6)], [0.2, bell(1760, 0.6, 5)]),

  // --- kids ---
  girl_bike: () =>
    seq(
      [0, bell(2093, 0.35, 7), 0.8],
      [0.24, syllable(0.17, [[0, 420], [0.17, 470]], [[0, 'y'], [0.06, 'i'], [0.17, 'i']], ahr(0.02, 0.1, 0.05), { breath: 0.1 })],
      [0.42, syllable(0.25, [[0, 520], [0.12, 600], [0.25, 560]], [[0, 'e'], [0.08, 'i'], [0.25, 'i']], ahr(0.02, 0.15, 0.08), { breath: 0.1 })],
    ),
  boy_bmx: () =>
    seq(
      [0, syllable(0.2, [[0, 330], [0.2, 400]], [[0, 'i'], [0.07, 'o'], [0.2, 'o']], ahr(0.02, 0.13, 0.05), { breath: 0.08 })],
      [0.22, scale(biquad(noise(0.07), "bp", 1800, 1), 0.25)],
      [0.25, syllable(0.32, [[0, 420], [0.1, 520], [0.32, 470]], [[0, 'o'], [0.32, 'o']], ahr(0.02, 0.2, 0.1), { breath: 0.08 })],
    ),
  girl_trike: () =>
    seq(
      [0, bell(2349, 0.25, 9)],
      [0.1, bell(2637, 0.25, 9), 0.85],
      [0.2, bell(2349, 0.25, 9), 0.85],
      [0.3, bell(2637, 0.5, 6)],
    ),
  boy_mtb: () =>
    seq(
      [0, syllable(0.16, [[0, 300], [0.16, 340]], [[0, 'u'], [0.05, 'e'], [0.16, 'e']], ahr(0.03, 0.08, 0.05), { breath: 0.1 })],
      [0.16, syllable(0.3, [[0, 380], [0.12, 470], [0.3, 430]], [[0, 'e'], [0.3, 'e']], ahr(0.02, 0.2, 0.08), { breath: 0.1 })],
      [0.42, scale(biquad(noise(0.05), 'bp', 2500, 1.5), 0.15)],
    ),
  kid: () =>
    seq(
      [0, syllable(0.16, [[0, 380], [0.16, 400]], [[0, 'u'], [0.16, 'u']], ahr(0.02, 0.1, 0.04), { breath: 0.06 })],
      [0.17, syllable(0.38, [[0, 430], [0.12, 560], [0.38, 520]], [[0, 'e'], [0.05, 'a'], [0.38, 'a']], ahr(0.02, 0.26, 0.1), { breath: 0.06, vib: 0.02 })],
    ),

  // --- animals ---
  dog: () => room(seq([0, gav(430)], [0.3, gav(450)])),
  fox: () => room(seq([0, dogBark(820, 0.15, 1.3, 0.3)], [0.2, dogBark(880, 0.17, 1.3, 0.3)])),
  cat: () => {
    const purr = amp(biquad(tract(glottal(0.36, 24, { open: 0.4, jitter: 0.05, breath: 0.3 }), fk([0, 'm'], [0.36, 'm']), 1.5, 1.2), 'lp', 900, 0.7),
      [[0, 0], [0.06, 1], [0.3, 1], [0.36, 0]]);
    const m = softMeow(0.42, [[0, 620], [0.12, 760], [0.3, 770], [0.42, 740]], fk([0, 'm'], [0.05, 'i'], [0.18, 'a'], [0.32, 'o'], [0.42, 'u']));
    return room(seq([0, norm(purr, 0.5)], [0.38, norm(m)]));
  },
  bunny: () => {
    const hop = (f0: number): Float32Array =>
      amp(osc('sine', 0.16, { f: [[0, f0], [0.16, f0 * 2.4]], vib: 0.04, vibHz: 28 }), ahr(0.005, 0.1, 0.055));
    return seq([0, hop(420)], [0.15, hop(560)], [0.3, scale(bell(3136, 0.2, 10), 0.4)]);
  },
  duck: () => room(seq([0, krya(460, 1.25, 0.5)], [0.3, krya(480, 1.25, 0.5)])),
  dino: () =>
    room(call(0.8, [[0, 120], [0.25, 170], [0.55, 140], [0.8, 90]], fk([0, 'o'], [0.15, 'a'], [0.6, 'a'], [0.8, 'o']),
      [[0, 0], [0.1, 0.8], [0.3, 1], [0.6, 0.8], [0.8, 0]], { rough: 0.7, jitter: 0.08, shimmer: 0.25, breath: 0.5, open: 0.5, size: 0.75, wide: 1.6 }), 0.2, 1.4),
  bear: () =>
    room(call(0.65, [[0, 95], [0.2, 135], [0.45, 115], [0.65, 80]], fk([0, 'o'], [0.15, 'a'], [0.5, 'a'], [0.65, 'o']),
        [[0, 0], [0.08, 0.8], [0.25, 1], [0.5, 0.8], [0.65, 0]], { rough: 0.65, jitter: 0.08, shimmer: 0.25, breath: 0.45, open: 0.5, size: 0.7, wide: 1.6 }), 0.2, 1.5),
  frog: () =>
    room(seq([0, kva(320, 1.15, 0.15, 0.15)], [0.19, kva(330, 1.15, 0.15, 0.15)], [0.38, kva(340, 1.15, 0.15, 0.17)])),
  panda: () => room(seq([0, nyam(300)], [0.27, nyam(330)])),
  penguin: () => room(seq([0, peep(1500, 1300, 0.07)], [0.1, peep(1550, 1350, 0.07)], [0.2, peep(1600, 1400, 0.09)])),
};

// ---------------------------------------------------------------------------
// Natural-call helpers (animals, tractor)
// ---------------------------------------------------------------------------

/** Amplitude flutter: rolling "rrr" (tongue / throat), rate in Hz, a little irregular. */
function flutter(x: Float32Array, rate: number, depth: number, t0 = 0, t1 = Infinity): Float32Array {
  let ph = 0;
  const end = Math.min(x.length, Math.round(t1 * SR));
  for (let i = Math.round(t0 * SR); i < end; i++) {
    ph += (rate * (1 + 0.15 * Math.sin((TAU * 3.1 * i) / SR))) / SR;
    const s = 0.5 + 0.5 * Math.cos(TAU * ph);
    x[i]! *= 1 - depth + depth * s * s;
  }
  return x;
}

const dogBark = (p: number, d = 0.14, size = 1.1, rough = 0.35): Float32Array =>
  add(
    call(d, [[0, p * 0.9], [d * 0.15, p * 1.15], [d, p * 0.72]], fk([0, 'u'], [d * 0.18, 'a'], [d * 0.65, 'o'], [d, 'u']),
      [[0, 0], [0.006, 1], [d * 0.4, 0.75], [d, 0]], { jitter: 0.05, shimmer: 0.2, rough, breath: 0.35, open: 0.45, wide: 1.8, size }),
    puffN(0.035, 1400, 0.8, [[0, 0], [0.003, 0.35], [0.035, 0]]),
  );

const nyam = (p: number, d = 0.22, size = 1.15): Float32Array =>
  call(d, [[0, p], [d * 0.4, p * 1.17], [d, p * 0.95]], fk([0, 'm'], [d * 0.2, 'n'], [d * 0.35, 'i'], [d * 0.5, 'a'], [d * 0.78, 'a'], [d, 'm']),
    [[0, 0], [0.02, 0.5], [d * 0.45, 1], [d * 0.8, 0.8], [d, 0]], { jitter: 0.015, breath: 0.1, open: 0.6, size });

const peep = (f0: number, f1: number, d = 0.12, size = 1.4): Float32Array =>
  call(d, [[0, f0], [d, f1]], fk([0, 'i'], [d, 'i']), [[0, 0], [0.01, 1], [d * 0.6, 0.8], [d, 0]],
    { size, jitter: 0.02, breath: 0.12, open: 0.5 });

/** Scales to the given peak. */
function norm(x: Float32Array, peak = 1): Float32Array {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]!));
  return m > 0 ? scale(x, peak / m) : x;
}

/** Consonant burst (к, г, т): a short band-passed noise click. */
const burst = (f: number, dur = 0.014, g = 0.4): Float32Array => norm(puffN(dur, f, 1.5, [[0, 0], [0.002, 1], [dur, 0]]), g);

/** Soft, gentle meow: open (breathy-soft) source, little jitter, no hoarseness, high harmonics rolled off. */
const softMeow = (d: number, pitch: Curve, keys: FKey[], size = 1.35): Float32Array =>
  biquad(
    call(d, pitch, keys, [[0, 0], [d * 0.15, 0.55], [d * 0.35, 1], [d * 0.75, 0.8], [d, 0]],
      { open: 0.78, jitter: 0.006, shimmer: 0.03, breath: 0.05, vib: 0.012, vibHz: 5.5, size, wide: 1.4, drift: 0.006 }),
    'lp', 4200, 0.7,
  );

/** Dog "гав": г-burst, open "а", lips close to "в". */
function gav(p: number, size = 1, rough = 0.15): Float32Array {
  const v = call(0.22, [[0, p * 0.95], [0.04, p * 1.12], [0.13, p], [0.22, p * 0.82]], fk([0, 'u'], [0.03, 'a'], [0.13, 'a'], [0.22, 'w']),
    [[0, 0], [0.012, 1], [0.13, 0.85], [0.22, 0]], { open: 0.5, jitter: 0.025, shimmer: 0.1, rough, breath: 0.15, wide: 1.3, size });
  return seq([0, burst(1500 * size, 0.016, 0.35)], [0.008, norm(v)]);
}

/** Duck "кря": к-burst, rolled р, nasal "я". */
function krya(p: number, size = 1, open = 0.35, k = false): Float32Array {
  const d = 0.24;
  let v = call(d, [[0, p], [0.07, p * 1.12], [d, p * 0.85]], fk([0, 'e'], [0.06, 'e'], [0.1, 'i'], [0.15, 'a'], [d, 'a']),
    [[0, 0], [0.01, 1], [0.15, 0.9], [d, 0]], { open, jitter: 0.03, shimmer: 0.1, rough: 0.3, breath: 0.12, wide: 0.8, size });
  v = flutter(v, 32, 0.9, 0, 0.075);
  return seq([0, burst(2300, 0.014, 0.4)], [0.01, norm(v)], ...(k ? [[d + 0.02, burst(2000, 0.016, 0.35)] as const] : []));
}

/** Frog "ква": к-burst, "в" (rounded) opening to "а". */
function kva(p: number, size = 0.95, rough = 0.25, d = 0.22): Float32Array {
  const v = call(d, [[0, p], [0.05, p * 1.15], [d, p * 0.88]], fk([0, 'w'], [0.045, 'w'], [0.09, 'a'], [d, 'a']),
    [[0, 0], [0.012, 0.8], [0.08, 1], [d * 0.7, 0.85], [d, 0]], { open: 0.4, rough, jitter: 0.035, shimmer: 0.12, breath: 0.1, wide: 1.1, size });
  return seq([0, burst(1700, 0.014, 0.4)], [0.01, norm(v)]);
}

/** Tractor engine: exhaust pops at `rate` per second through a pipe resonance, cylinder accents. */
function engine2(dur: number, rate: Curve, pipe = 110): Float32Array {
  const accent = [1, 0.6, 0.85, 0.55];
  const clips: [number, Float32Array, number][] = [];
  let t = 0;
  let k = 0;
  while (t < dur) {
    const pop = add(decay(osc('sine', 0.06, { f: pipe }), 70, 0.001), scale(decay(biquad(noise(0.05), 'bp', pipe * 2.2, 2), 90, 0.001), 0.8));
    clips.push([t, pop, accent[k % 4]! * (1 + 0.1 * rnd())]);
    t += (1 / at(rate, t)) * (1 + 0.03 * rnd());
    k++;
  }
  return drive(biquad(seq(...clips), 'lp', 1100, 0.8), 1.3);
}


// ---------------------------------------------------------------------------
// New heroes: 3 candidate recipes each, picked by ear on the `?sfx` page (VOICE_PICK)
// ---------------------------------------------------------------------------

/** Bitcrush: sample-and-hold every `hold` samples, quantised to `bits`. */
function crush(x: Float32Array, bits: number, hold: number): Float32Array {
  const q = 2 ** (bits - 1);
  let h = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % hold === 0) h = Math.round(x[i]! * q) / q;
    x[i] = h;
  }
  return x;
}

/** Ring modulation by a sine at f Hz; mix 0 = dry, 1 = fully ring-modded. */
function ring(x: Float32Array, f: number, mix = 1): Float32Array {
  for (let i = 0; i < x.length; i++) x[i] = x[i]! * (1 - mix + mix * Math.sin((TAU * f * i) / SR));
  return x;
}

const mulC = (c: Curve, k: number): Curve => (typeof c === 'number' ? c * k : c.map(([t, v]) => [t, v * k] as const));

/** Chime melody: one bell per note, `tail` is the last note's ring time. */
function jingle(notes: readonly number[], step: number, tail: number, k = 7): Float32Array {
  return seq(...notes.map((f, i) => [i * step, bell(f, i === notes.length - 1 ? tail : 0.3, k), i % 2 ? 0.8 : 1] as const));
}

/** Music-box pluck: pure tone plus a quick octave, fast decay. */
const pluck = (f: number, d = 0.3, k = 12): Float32Array =>
  decay(add(osc('sine', d, { f }), scale(osc('sine', d, { f: f * 2.01 }), 0.25), scale(osc('sine', d, { f: f * 4.1 }), 0.08)), k, 0.001);

/** Calliope note: soft triangle/saw organ with vibrato. */
const organ = (f: number, d: number): Float32Array =>
  amp(biquad(add(osc('tri', d, { f, vib: 0.006, vibHz: 6 }), scale(osc('saw', d, { f, vib: 0.006, vibHz: 6 }), 0.25)), 'lp', 3200, 0.8), ahr(0.006, d - 0.02, 0.014));

/** Friendly sine beep with a hint of square. */
const beep = (f: number, d = 0.07): Float32Array =>
  amp(biquad(add(osc('sine', d, { f }), scale(osc('square', d, { f }), 0.25)), 'lp', 2600, 0.8), ahr(0.004, d - 0.018, 0.014));

/** Hydraulic whirr: a gliding whine over band-passed noise. */
const whirr = (d: number, f: Curve, g = 1): Float32Array =>
  scale(biquad(add(osc('saw', d, { f }), scale(noise(d), 0.8)), 'bp', mulC(f, 2.2), 2.5), g);

/** Steam chuff: soft noise puff with a low thump. */
const chuff = (d = 0.11, f = 1800): Float32Array =>
  scale(add(puffN(d, [[0, f * 0.7], [d, f * 1.3]], 0.7, [[0, 0], [0.012, 1], [d * 0.45, 0.5], [d, 0]]),
    scale(decay(osc('sine', 0.1, { f: [[0, 110], [0.1, 70]] }), 30, 0.003), 0.5)), 2.5);

/** Steam whistle: a pure major-third pair with vibrato and a little breath. */
function whistle(d: number, f: Curve, g = 1): Float32Array {
  const tone = add(osc('sine', d, { f, vib: 0.01, vibHz: 7 }), scale(osc('sine', d, { f: mulC(f, 1.26), vib: 0.01, vibHz: 7.3 }), 0.8),
    scale(osc('sine', d, { f: mulC(f, 2) }), 0.2));
  const air = biquad(noise(d), 'bp', mulC(f, 2), 2);
  return scale(amp(add(tone, scale(air, 0.15)), ahr(0.025, d - 0.07, 0.045)), g);
}

/** Voiced "вж": buzzing saw plus bright noise. */
const vzh = (d: number, p: number): Float32Array =>
  amp(add(scale(biquad(osc('saw', d, { f: p }), 'lp', 1500, 0.8), 0.6), scale(biquad(noise(d), 'hp', 3500, 0.7), 0.35)), ahr(0.01, d - 0.03, 0.02));

/** Small-horse whinny: fast pitch hops, bright vowel, a flutter of vibrato. */
const whinny = (d: number, p: number, size = 1.3): Float32Array =>
  call(d, [[0, p * 0.7], [d * 0.2, p * 1.25], [d * 0.35, p * 1.05], [d * 0.5, p * 1.2], [d * 0.7, p * 0.9], [d, p * 0.6]],
    fk([0, 'i'], [d * 0.15, 'e'], [d * 0.4, 'a'], [d * 0.7, 'e'], [d, 'i']),
    [[0, 0], [0.03, 1], [d * 0.7, 0.8], [d, 0]], { open: 0.55, jitter: 0.02, breath: 0.12, vib: 0.04, vibHz: 14, size, wide: 1.2 });

/** Twinkle: rising bells with a hush of air on top. */
function sparkle(t0: number, notes: readonly number[], step = 0.065, g = 0.5): Float32Array {
  const bells = seq(...notes.map((f, i) => [i * step, bell(f, 0.28, 8), 0.8 + 0.2 * (i % 2)] as const));
  const air = amp(biquad(noise(bells.length / SR), 'hp', 7000, 0.7), [[0, 0], [0.05, 0.05], [bells.length / SR, 0]]);
  return seq([t0, scale(add(bells, air), g)]);
}

/** Elephant trumpet: buzzy nasal source, rising then falling, with a throaty flutter. */
const trumpet = (d: number, p: number, roll = 0.35): Float32Array => {
  const v = call(d, [[0, p * 0.6], [d * 0.25, p], [d * 0.55, p * 1.25], [d, p * 0.8]], fk([0, 'o'], [d * 0.2, 'a'], [d, 'a']),
    [[0, 0], [0.04, 1], [d * 0.8, 0.85], [d, 0]], { open: 0.3, jitter: 0.012, shimmer: 0.08, breath: 0.15, vib: 0.03, vibHz: 16, size: 1.05, wide: 0.8 });
  return flutter(v, 24, roll, d * 0.65);
};

/** Hedgehog huff "пих": lip pop, tiny breathy "и", then a hissy "х". */
const huff = (v = 750, f = 3200): Float32Array =>
  seq([0, burst(1100, 0.012, 0.3)],
    [0.006, scale(call(0.07, v, fk([0, 'i']), [[0, 0], [0.01, 1], [0.07, 0]], { breath: 0.8, open: 0.8, size: 1.4 }), 0.5)],
    [0.03, scale(puffN(0.12, [[0, f], [0.12, f * 1.4]], 1.2, [[0, 0], [0.02, 1], [0.12, 0]]), 0.9)]);

/** Pig snort: rough low noise with a quick flutter. */
const snort = (): Float32Array => flutter(puffN(0.07, [[0, 600], [0.07, 900]], 0.8, [[0, 0], [0.01, 1], [0.07, 0]]), 45, 0.7);

/** Pig "хрю": snort, then a nasal grunt. */
const khryu = (p: number, d = 0.22, size = 1.1): Float32Array =>
  seq([0, norm(snort(), 0.6)],
    [0.05, norm(call(d, [[0, p * 0.9], [0.05, p * 1.1], [d, p * 0.8]], fk([0, 'n'], [0.04, 'o'], [d * 0.6, 'u'], [d, 'n']),
      [[0, 0], [0.012, 1], [d * 0.6, 0.8], [d, 0]], { rough: 0.5, jitter: 0.05, breath: 0.15, open: 0.45, size, wide: 1.2 }))]);

/** Monkey hoot: round vowel with a playful wobble. */
const hoot = (d: number, p: Curve, v: FName, size = 1.3): Float32Array =>
  call(d, p, fk([0, v], [d, v]), [[0, 0], [0.015, 1], [d * 0.7, 0.85], [d, 0]], { open: 0.55, jitter: 0.02, breath: 0.12, vib: 0.03, vibHz: 7, size });

/** Robot blip: pitch jumps from f0 to f1 at the start, softened and a little crunchy. */
const blip = (wave: Wave, d: number, f0: number, f1: number, lp = 3000): Float32Array =>
  amp(biquad(osc(wave, d, { f: [[0, f0], [0.025, f1], [d, f1 * 0.98]] }), 'lp', lp, 0.8), ahr(0.004, d - 0.025, 0.02));

interface VoiceVariant {
  readonly label: string;
  readonly render: () => Float32Array;
}

export const VOICE_VARIANTS: Record<string, readonly VoiceVariant[]> = {
  icecream: [
    { label: 'дзвіночки', render: () => jingle([1047, 1319, 1568, 1319, 1047, 1568], 0.11, 0.4) },
    {
      label: 'музична скринька',
      render: () => seq(...[1319, 1175, 1047, 1175, 1319, 1319, 1319].map((f, i, a) => [i * 0.1, pluck(f, i === a.length - 1 ? 0.35 : 0.2)] as const)),
    },
    {
      label: 'каліопа',
      render: () => room(seq(...[784, 1047, 1319, 1568, 1319, 1047, 1568].map((f, i, a) => [i * 0.105, organ(f, i === a.length - 1 ? 0.25 : 0.09), i % 2 ? 0.8 : 1] as const)), 0.1),
    },
  ],
  digger: [
    {
      label: 'двигун і біп-біп',
      render: () => {
        const d = 0.85;
        const eng = amp(engine2(d, [[0, 16], [0.45, 34], [d, 26]], 85), [[0, 0], [0.04, 1], [0.7, 0.9], [d, 0]]);
        const wh = amp(whirr(d, [[0, 260], [0.4, 520], [d, 380]], 0.5), [[0, 0], [0.15, 0.25], [0.5, 0.3], [d, 0]]);
        return room(add(norm(eng, 1), norm(wh, 0.25), seq([0.58, beep(1000), 0.5], [0.7, beep(1000), 0.5])), 0.08);
      },
    },
    {
      label: 'гідравліка',
      render: () => {
        const d = 0.85;
        const eng = amp(engine2(d, [[0, 14], [0.4, 22], [d, 16]], 80), [[0, 0], [0.04, 1], [0.7, 0.8], [d, 0]]);
        const wh = amp(whirr(0.5, [[0, 700], [0.25, 450], [0.5, 320]], 1), [[0, 0], [0.04, 1], [0.35, 0.8], [0.5, 0]]);
        const psh = amp(biquad(noise(0.2), 'bp', 3500, 0.7), [[0, 0], [0.01, 1], [0.2, 0]]);
        return room(seq([0, norm(eng, 1)], [0.12, norm(wh, 0.35)], [0.62, norm(psh, 0.2)]), 0.08);
      },
    },
    {
      label: 'задній хід',
      render: () => {
        const d = 0.9;
        const eng = amp(engine2(d, 18, 80), [[0, 0], [0.05, 1], [0.8, 0.8], [d, 0]]);
        return room(add(norm(eng, 0.5), seq([0.08, beep(900, 0.09)], [0.28, beep(900, 0.09)], [0.48, beep(900, 0.09)], [0.68, beep(900, 0.09)])), 0.08);
      },
    },
  ],
  train: [
    {
      label: 'чух-чух, ту-ту',
      render: () =>
        seq([0, chuff()], [0.14, chuff(0.1, 1900), 0.9], [0.27, chuff(0.1, 2000), 0.8], [0.45, whistle(0.14, 740), 0.6], [0.62, whistle(0.3, 988), 0.6]),
    },
    {
      label: 'довгий свисток',
      render: () => seq([0, chuff()], [0.16, chuff(0.1, 1900), 0.9], [0.32, whistle(0.55, [[0, 600], [0.1, 700], [0.55, 880]]), 0.6]),
    },
    {
      label: 'чух і дзвоник',
      render: () =>
        seq([0, chuff(0.08)], [0.1, chuff(0.08, 1900), 0.9], [0.2, chuff(0.08, 2000), 0.9], [0.3, chuff(0.08, 2100), 0.8],
          [0.42, bell(1568, 0.3, 6), 0.7], [0.5, whistle(0.35, [[0, 700], [0.35, 840]]), 0.5]),
    },
  ],
  girl_scooter: [
    {
      label: 'вжик',
      render: () =>
        seq(
          [0, puffN(0.5, [[0, 700], [0.3, 2200], [0.5, 1500]], 0.8, [[0, 0], [0.15, 0.25], [0.4, 0.25], [0.5, 0]]), 0.5],
          [0, vzh(0.1, 400)],
          [0.09, syllable(0.3, [[0, 420], [0.3, 650]], [[0, 'i'], [0.3, 'i']], ahr(0.02, 0.2, 0.08), { breath: 0.1, vib: 0.02 })],
          [0.4, burst(3200, 0.02, 0.3)],
        ),
    },
    {
      label: 'м\'який голос',
      render: () =>
        seq(
          [0, scale(vzh(0.1, 380), 0.7)],
          [0.08, norm(call(0.32, [[0, 400], [0.32, 640]], fk([0, 'i'], [0.32, 'i']), [[0, 0], [0.03, 1], [0.24, 0.9], [0.32, 0]], { breath: 0.12, open: 0.7, vib: 0.02, size: 1.3 }), 0.6)],
          [0.4, burst(3000, 0.02, 0.25)],
        ),
    },
    {
      label: 'пищик і дзвоник',
      render: () =>
        seq(
          [0, puffN(0.4, [[0, 900], [0.25, 3000], [0.4, 2000]], 0.8, [[0, 0], [0.12, 0.3], [0.3, 0.3], [0.4, 0]]), 0.5],
          [0, vzh(0.09, 480)],
          [0.08, syllable(0.28, [[0, 520], [0.28, 900]], [[0, 'i'], [0.28, 'i']], ahr(0.02, 0.18, 0.08), { breath: 0.1, vib: 0.02 })],
          [0.38, bell(2637, 0.3, 8), 0.6],
        ),
    },
  ],
  unicorn: [
    { label: 'іго-го і дзвіночки', render: () => room(seq([0, whinny(0.45, 650)], [0.4, sparkle(0, [2093, 2637, 3136, 3951])]), 0.08) },
    {
      label: 'глісандо',
      render: () => {
        const gl = amp(add(osc('sine', 0.35, { f: [[0, 1800], [0.35, 5200]] }), scale(osc('sine', 0.35, { f: [[0, 3600], [0.35, 7000]] }), 0.3)),
          [[0, 0], [0.05, 0.8], [0.25, 0.7], [0.35, 0]]);
        tremolo(gl, 22, 0.5);
        return room(seq([0, whinny(0.4, 700)], [0.38, gl, 0.45], [0.55, bell(3951, 0.3, 8), 0.4], [0.62, bell(5274, 0.3, 9), 0.3]), 0.08);
      },
    },
    {
      label: 'іго-го-го',
      render: () =>
        room(seq([0, whinny(0.16, 800, 1.3)], [0.17, whinny(0.16, 880, 1.3)], [0.34, whinny(0.2, 960, 1.3)], [0.5, sparkle(0, [2637, 3136, 3951], 0.08)]), 0.08),
    },
  ],
  elephant: [
    { label: 'труба', render: () => room(trumpet(0.7, 520), 0.12) },
    { label: 'ту-ру', render: () => room(seq([0, trumpet(0.24, 600, 0.2)], [0.28, trumpet(0.32, 700, 0.5)]), 0.12) },
    {
      label: 'мідна труба',
      render: () => {
        const d = 0.7;
        const f: Curve = [[0, 300], [0.15, 440], [0.4, 600], [0.55, 560], [d, 420]];
        const x = biquad(osc('saw', d, { f, vib: 0.02, vibHz: 14 }), 'bp', [[0, 800], [0.4, 1500], [d, 1100]], 1.6);
        return room(flutter(amp(drive(add(x, scale(biquad(noise(d), 'bp', 1800, 1), 0.1)), 1.6), [[0, 0], [0.04, 1], [0.55, 0.9], [d, 0]]), 22, 0.4, 0.45), 0.12);
      },
    },
  ],
  hedgehog: [
    { label: 'пих-пих', render: () => room(seq([0, huff()], [0.2, huff(820, 3500)]), 0.08) },
    {
      label: 'сопіння',
      render: () => {
        const sniff = (f1: number): Float32Array => puffN(0.15, [[0, 2000], [0.15, f1]], 1.5, [[0, 0], [0.03, 1], [0.15, 0]]);
        return seq([0, sniff(4800)], [0.2, sniff(5200), 0.9], [0.13, scale(amp(osc('sine', 0.05, { f: [[0, 1600], [0.05, 2000]] }), ahr(0.005, 0.03, 0.015)), 0.2)]);
      },
    },
    { label: 'пф-пф-пф', render: () => seq([0, huff(900, 3800)], [0.12, huff(950, 4000), 0.9], [0.24, huff(1000, 4200), 0.8]) },
  ],
  pig: [
    { label: 'хрю-хрю', render: () => room(seq([0, khryu(230)], [0.3, khryu(250)]), 0.08) },
    {
      label: 'поросятко',
      render: () => room(seq([0, khryu(330, 0.2, 1.3)], [0.27, khryu(380, 0.24, 1.3)]), 0.08),
    },
    { label: 'хрю-хрю-хрю', render: () => room(seq([0, khryu(260, 0.14)], [0.2, khryu(280, 0.14)], [0.4, khryu(300, 0.2)]), 0.08) },
  ],
  monkey: [
    {
      label: 'у-у-а-а',
      render: () =>
        room(seq(...([['u', 420], ['u', 470], ['a', 560], ['a', 640]] as const).map(([v, p], i) => [i * 0.16, hoot(0.13, [[0, p], [0.13, p * 1.08]], v)] as const)), 0.08),
    },
    {
      label: 'і-і-і-і',
      render: () =>
        room(seq(...[700, 900, 760, 960, 820, 1000].map((p, i) => [i * 0.09, hoot(0.07, [[0, p], [0.07, p * 1.1]], 'i', 1.4)] as const)), 0.08),
    },
    {
      label: 'уууу-аа-аа',
      render: () =>
        room(seq([0, hoot(0.3, [[0, 350], [0.3, 800]], 'u')], [0.34, hoot(0.14, [[0, 720], [0.14, 800]], 'a')], [0.5, hoot(0.18, [[0, 760], [0.18, 700]], 'a')]), 0.08),
    },
  ],
  robot: [
    {
      label: 'біп-буп',
      render: () => {
        const beepBlip = ring(blip('square', 0.12, 700, 1000), 40, 0.25);
        const boop = ring(add(blip('tri', 0.22, 500, 330), scale(blip('square', 0.22, 500, 330), 0.2)), 90, 0.3);
        return crush(seq([0, beepBlip], [0.18, boop]), 7, 3);
      },
    },
    {
      label: 'кільцевий',
      render: () => ring(seq([0, blip('sine', 0.12, 500, 600)], [0.14, blip('sine', 0.12, 700, 800)], [0.28, blip('sine', 0.2, 900, 1100)]), 70, 0.6),
    },
    {
      label: 'щебет',
      render: () => {
        const steps = [880, 1320, 660, 1100, 1650, 740, 1240, 990];
        return crush(ring(seq(...steps.map((f, i) => [i * 0.075, blip('sine', 0.07, f * 0.8, f, 3500)] as const)), 55, 0.3), 8, 2);
      },
    },
  ],
};

/** Chosen variant per new hero (index into VOICE_VARIANTS, picked by ear on the `?sfx` page); missing = 0. */
export const VOICE_PICK: Partial<Record<string, number>> = {};

for (const id of Object.keys(VOICE_VARIANTS)) RECIPES[id] = () => pickVariant(id, VOICE_PICK[id] ?? 0)();

/** Longest new voice, seconds: room tails are cut here. */
const MAX_NEW = 1;

function pickVariant(id: string, variant: number): () => Float32Array {
  const list = VOICE_VARIANTS[id]!;
  const r = list[Math.min(list.length - 1, Math.max(0, variant))]!.render;
  return () => r().slice(0, Math.round(MAX_NEW * SR));
}

/** Amplitude tremolo in place. */
function tremolo(x: Float32Array, rate: number, depth: number): Float32Array {
  for (let i = 0; i < x.length; i++) x[i]! *= 1 - depth + depth * (0.5 + 0.5 * Math.sin((TAU * rate * i) / SR));
  return x;
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

/** Scales so the loudest 100 ms window hits VOICE_RMS_DB, keeps the peak under 0.95, fades the edges. */
function finish(x: Float32Array): Float32Array {
  const fadeIn = Math.min(x.length, Math.round(0.002 * SR));
  const fadeOut = Math.min(x.length, Math.round(0.01 * SR));
  for (let i = 0; i < fadeIn; i++) x[i]! *= i / fadeIn;
  for (let i = 0; i < fadeOut; i++) x[x.length - 1 - i]! *= i / fadeOut;
  const win = Math.round(0.1 * SR);
  let sum = 0;
  let best = 0;
  let peak = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    sum += v * v;
    if (i >= win) sum -= x[i - win]! * x[i - win]!;
    best = Math.max(best, sum / Math.min(win, i + 1));
    peak = Math.max(peak, Math.abs(v));
  }
  if (best <= 0) return x;
  let g = Math.pow(10, VOICE_RMS_DB / 20) / Math.sqrt(best);
  if (peak * g > 0.95) g = 0.95 / peak;
  return scale(x, g);
}

export const VOICE_IDS: readonly string[] = Object.keys(RECIPES);

/** Renders a hero's voice; null for an unknown id (the engine then falls back to the note list). */
export function renderVoice(id: string, variant?: number): Float32Array | null {
  const r = RECIPES[id];
  if (!r) return null;
  return finish(variant !== undefined && VOICE_VARIANTS[id] ? pickVariant(id, variant)() : r());
}
