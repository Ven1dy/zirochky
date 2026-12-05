import { AUDIO_FILES } from './types';
import { SR as HIT_RATE } from './dsp';
import { type HitSfx } from './hits';
import { VOICE_RATE } from './voices';
import { runSynthJob, VOICE_TAKES, warmJobs } from './synth';
import type { SynthReply } from './synth.worker';
import type { GameAudio, MusicScene, SfxName } from './types';

/**
 * Synthesised sounds, music and voice on Web Audio.
 * Everything is synthesised at unlock time and is always available. After unlock, optional recorded
 * files from public/audio/ (see AUDIO_FILES) are fetched in the background and replace the synth
 * versions once decoded; a missing or broken file silently keeps the synth one.
 */

/** Crossfade length between music tracks, seconds. */
const FADE = 0.8;
/**
 * Recorded music is mastered loud: keep it well under the SFX and hero voices. Per track, so both
 * themes sit at the same loudness: about -28.4 LUFS integrated as heard (menu file -18.5, race -19.4).
 * Every effect level below is set against this bed (K-weighted loudest 100 ms, dsp.kLoudest):
 *   core in-race sounds (hits, hero voices, honks, power-ups)  about +9 LU over the music
 *   collect (the most frequent)                                about +8
 *   rewards / game over / hurt                                 about +9 .. +11
 *   UI click and swish                                         about +6 .. +7 (heard over the music, not on top)
 *   ambience and road-event beds                               about +2 .. +4
 * Re-measure with a K-weighted meter when a file or a recipe changes.
 */
const REC_MUSIC_GAIN = { menu: 0.32, race: 0.36 } as const;
/** Synth music level (the original -13 dB). */
const SYNTH_MUSIC_GAIN = Math.pow(10, -13 / 20);
/** The game-over bed is the menu theme at this fraction of its volume. */
const OVER_FACTOR = 0.45;
/** Fade used when swish/click cut each other, seconds. */
const CUT = 0.03;
/** swish and click share one playback slot so they overlap-cut each other. */
const UI_KEY = 'ui';
/**
 * Level of each recorded file from public/audio/, dB. Replaces the synth sound's level once the file
 * is decoded. Set by measuring each file against the music (see REC_MUSIC_GAIN): rewards are the
 * loudest, frequent sounds (collect, swish, click) a little softer so they never tire the ear.
 */
const FILE_DB: Partial<Record<SfxName, number>> = {
  record: -5, hurt: -6, cheer: -4, gameover: -6, click: -9, swish: -4.5, collect: -6,
};

const RATE = 22050;
const TAU = Math.PI * 2;
const VOICE_KEY = 'voice';
/** Obstacle hits are loudness-matched to the hero voices; this sits them just under. */
const HIT_DB = -2;
/** Random playback-rate spread per hit, so the same obstacle never sounds exactly the same twice. */
const HIT_DETUNE = 0.05;

/** Decibels to linear gain. */
const dbToGain = (db: number): number => Math.pow(10, db / 20);

/**
 * Quantise to signed 16-bit (truncated toward zero), as in a 16-bit WAV.
 */
const quant = (x: number): number => Math.trunc(Math.max(-1, Math.min(1, x)) * 32767) / 32767;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** MIDI-style note number to Hz, as used by the music. */
const midiHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------------------
// Synthesis (pure, returns raw mono samples at RATE)
// ---------------------------------------------------------------------------

/** Notes spread evenly over the duration, sine-window envelope per note. */
function synthWav(freqs: readonly number[], duration: number, volume: number, harm = 0): Float32Array {
  const frames = Math.trunc(RATE * duration);
  const out = new Float32Array(frames);
  const noteLen = duration / freqs.length;
  for (let i = 0; i < frames; i++) {
    const t = i / RATE;
    const note = Math.min(freqs.length - 1, Math.trunc(t / noteLen));
    const localT = t - note * noteLen;
    const env = Math.sin(Math.PI * Math.min(1, Math.max(0, localT / noteLen)));
    const f = freqs[note] ?? 0; // 0 Hz = rest (sin(0) = 0)
    const wave = (Math.sin(TAU * f * t) + harm * Math.sin(TAU * 2 * f * t)) / (1 + harm);
    out[i] = quant(wave * env * volume);
  }
  return out;
}

/** Music: 8-bar melody over a triangle bass, 0.22 s steps, one loop. */
const MEL: readonly number[] = [
  72, 76, 79, 76, 77, 81, 79, -1,
  76, 79, 84, 79, 81, 79, 76, -1,
  74, 77, 81, 77, 79, 77, 76, 74,
  72, 76, 74, 71, 72, -1, 72, -1,
];
const BASS: readonly number[] = [48, 53, 48, 53, 50, 55, 55, 48];
const STEP = 0.22;

function synthMusic(): Float32Array {
  const melF = MEL.map((m) => (m < 0 ? 0 : midiHz(m)));
  const bassF = BASS.map(midiHz);
  const frames = Math.trunc(RATE * STEP * MEL.length);
  const out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    const t = i / RATE;
    const n = Math.min(MEL.length - 1, Math.trunc(t / STEP));
    const lt = t - n * STEP;
    let s = 0;
    const f = melF[n] ?? 0;
    if (f > 0) {
      const env = Math.min(1, lt / 0.01) * Math.exp(-lt * 7);
      s += (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * 2 * f * t)) * env * 0.16;
    }
    const bi = Math.min(BASS.length - 1, Math.trunc(t / (STEP * 4)));
    const bt = t - bi * STEP * 4;
    const benv = Math.min(1, bt / 0.02) * Math.exp(-bt * 2.5);
    s += Math.asin(Math.sin(TAU * (bassF[bi] ?? 0) * t)) * 0.6366 * benv * 0.14;
    out[i] = quant(s);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Sound definitions
// ---------------------------------------------------------------------------

type GameSfxName = 'collect' | 'bump' | 'cheer' | 'rainbow';
type UiSfxName = 'hurt' | 'gameover' | 'record' | 'click' | 'swish';

/** One additive note: linear pitch glide f -> f1 over dur, attack 4 ms, exponential decay. */
interface Ev {
  readonly t: number;
  readonly f: number;
  readonly f1?: number;
  readonly dur: number;
  readonly amp: number;
  readonly decay: number;
  readonly harm?: number;
}

function synthEvents(total: number, events: readonly Ev[]): Float32Array {
  const out = new Float32Array(Math.trunc(RATE * total));
  for (const e of events) {
    const f1 = e.f1 ?? e.f;
    const h = e.harm ?? 0;
    const start = Math.trunc(e.t * RATE);
    const n = Math.trunc(e.dur * RATE);
    for (let j = 0; j < n && start + j < out.length; j++) {
      const lt = j / RATE;
      const ph = TAU * (e.f * lt + ((f1 - e.f) * lt * lt) / (2 * e.dur));
      const env = Math.min(1, lt / 0.004) * Math.exp(-lt * e.decay) * Math.min(1, (e.dur - lt) / 0.02);
      out[start + j] = (out[start + j] ?? 0) + ((Math.sin(ph) + h * Math.sin(2 * ph)) / (1 + h)) * env * e.amp;
    }
  }
  return out.map(quant);
}

/** Cartoon bonk + quick downward slide. */
function synthHurt(): Float32Array {
  const out = synthEvents(0.4, [
    { t: 0, f: 320, f1: 110, dur: 0.25, amp: 0.5, decay: 12, harm: 0.3 },
    { t: 0.04, f: 800, f1: 260, dur: 0.3, amp: 0.25, decay: 7 },
  ]);
  for (let i = 0; i < out.length; i++) out[i] = quant((out[i] ?? 0) + (Math.random() * 2 - 1) * 0.2 * Math.exp((-i / RATE) * 300));
  return out;
}

/** Soft descending "wah-wah", major-ish so it stays friendly. */
const synthGameOver = (): Float32Array =>
  synthEvents(1.5, [
    { t: 0, f: 392, f1: 370, dur: 0.3, amp: 0.3, decay: 3, harm: 0.5 },
    { t: 0.3, f: 330, f1: 311, dur: 0.3, amp: 0.3, decay: 3, harm: 0.5 },
    { t: 0.6, f: 294, f1: 277, dur: 0.3, amp: 0.3, decay: 3, harm: 0.5 },
    { t: 0.9, f: 262, f1: 190, dur: 0.6, amp: 0.32, decay: 2.5, harm: 0.6 },
  ]);

/** Rising C-major arpeggio, held chord and a few sparkles. */
function synthRecord(): Float32Array {
  const arp = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
  const ev: Ev[] = arp.map((f, i) => ({ t: i * 0.1, f, dur: 0.25, amp: 0.2, decay: 6, harm: 0.3 }));
  for (const f of [1046.5, 1318.5, 1568]) ev.push({ t: 0.6, f, dur: 1.0, amp: 0.13, decay: 2.5, harm: 0.2 });
  const sparkle = [2093, 3136, 2637, 3520, 2349, 3951];
  sparkle.forEach((f, i) => ev.push({ t: 0.75 + i * 0.2, f, dur: 0.12, amp: 0.1, decay: 25 }));
  return synthEvents(2, ev);
}

/** Tiny soft pop. */
const synthClick = (): Float32Array =>
  synthEvents(0.06, [{ t: 0, f: 900, f1: 500, dur: 0.05, amp: 0.35, decay: 50 }]);

/** Short airy whoosh: filtered noise whose brightness rises, quiet and smooth. */
function synthSwish(): Float32Array {
  const n = Math.trunc(RATE * 0.22);
  const out = new Float32Array(n);
  let v = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    v = lerp(v, Math.random() * 2 - 1, 0.25 + 0.45 * u);
    const env = Math.pow(Math.sin(Math.PI * u), 2);
    out[i] = quant(v * env * 0.22);
  }
  return out;
}

const UI_SYNTH: Record<UiSfxName, { readonly make: () => Float32Array; readonly db: number }> = {
  hurt: { make: synthHurt, db: -3 },
  gameover: { make: synthGameOver, db: -4 },
  record: { make: synthRecord, db: -3 },
  click: { make: synthClick, db: -8 },
  swish: { make: synthSwish, db: -10 },
};

interface GameTone {
  readonly notes: readonly number[];
  readonly dur: number;
  readonly vol: number;
  readonly harm: number;
  readonly db: number;
}

/** Main sounds: collect, bump, cheer, rainbow. */
const GAME_SFX: Record<GameSfxName, GameTone> = {
  collect: { notes: [523.25, 659.25, 783.99], dur: 0.32, vol: 0.22, harm: 0, db: 0 },
  bump: { notes: [196.0, 146.83], dur: 0.2, vol: 0.16, harm: 0, db: 3 },
  cheer: { notes: [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5], dur: 0.9, vol: 0.24, harm: 0.3, db: -2 },
  rainbow: { notes: [784.0, 988.0, 1175.0, 1568.0, 1319.0, 1568.0], dur: 0.5, vol: 0.2, harm: 0.2, db: 0 },
};

interface Sfx {
  readonly buf: AudioBuffer;
  readonly gain: GainNode;
}

function toBuffer(ctx: AudioContext, data: Float32Array, rate = RATE): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.max(1, data.length), rate);
  buf.getChannelData(0).set(data);
  return buf;
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

type TrackId = 'synth' | 'menu' | 'race';

interface MusicNode {
  readonly id: TrackId;
  readonly src: AudioBufferSourceNode;
  readonly gain: GainNode;
}

interface Playing {
  readonly src: AudioBufferSourceNode;
  /** Per-shot gain, only for sounds that cut each other with a short fade. */
  readonly fade: GainNode | null;
}

/** Slider position 0..1 to gain: squared, so the slider feels even to the ear. */
const volGain = (v: number): number => Math.max(0, Math.min(1, v)) ** 2;

export class AudioEngine implements GameAudio {
  private musicOn: boolean;
  private sfxOn = true;
  private musicVol = 1;
  private sfxVol = 1;
  /** Set by setSuspended(true) (tab hidden); unlock() must not resume while this is set. */
  private hidden = false;
  /** Remembered even before unlock; setScene is called every frame. */
  private scene: MusicScene = 'menu';

  private ctx: AudioContext | null = null;
  private sfx = new Map<SfxName, Sfx>();
  /** Decoded recorded effects; they take precedence over the synth buffers. */
  private recSfx = new Map<SfxName, AudioBuffer>();
  private recMusic = new Map<TrackId, AudioBuffer>();
  /** Recorded tracks that failed to load: only these fall back to the synth loop. */
  private musicMissing = new Set<TrackId>();
  private loadStarted = false;
  private voiceGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  /** Everything but the music (effects, hits, extras, ambience, voices) goes through here. */
  private sfxBus: GainNode | null = null;
  private musicBuf: AudioBuffer | null = null;
  /** The track that is currently (fading) in. */
  private music: MusicNode | null = null;
  /** Every live music source including ones fading out. */
  private musicAll = new Set<MusicNode>();
  private voiceCache = new Map<string, AudioBuffer[]>();
  private worker: Worker | null = null;
  private hitGain: GainNode | null = null;
  private hitCache = new Map<HitSfx, AudioBuffer>();
  /** Extra feature sounds (audio/extra), rendered lazily; null = unknown id. */
  private extraCache = new Map<string, AudioBuffer | null>();
  /** The looping ambience bed (see ambience()). */
  private amb: { id: string; src: AudioBufferSourceNode; gain: GainNode; level: number } | null = null;
  /** Last source per player key (one per sound name, plus one for the voice). */
  private playing = new Map<string, Playing>();

  constructor(musicOn: boolean) {
    this.musicOn = musicOn;
  }

  unlock(): void {
    if (!this.ctx) this.init();
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended' && !this.hidden) {
      ctx.resume().catch(() => {});
    }
    this.refreshMusic();
    if (!this.loadStarted) {
      this.loadStarted = true;
      void this.loadRecorded(ctx);
      this.startWarm();
    }
  }

  play(name: SfxName): void {
    const s = this.sfx.get(name);
    if (!s) return;
    const ui = name === 'swish' || name === 'click';
    this.oneShot(ui ? UI_KEY : name, this.recSfx.get(name) ?? s.buf, s.gain, ui);
  }

  hit(name: HitSfx): void {
    const ctx = this.ctx;
    if (!ctx || !this.hitGain) return;
    let buf = this.hitCache.get(name);
    if (!buf) {
      buf = toBuffer(ctx, runSynthJob({ kind: 'hit', id: name }) ?? new Float32Array(1), HIT_RATE);
      this.hitCache.set(name, buf);
    }
    this.oneShot(`hit:${name}`, buf, this.hitGain, false, 1 + (Math.random() * 2 - 1) * HIT_DETUNE);
  }

  fx(name: string, opts: { rate?: number; detune?: number; own?: boolean } = {}): void {
    const ctx = this.ctx;
    if (!ctx || !this.hitGain) return;
    let buf = this.extraCache.get(name);
    if (buf === undefined) {
      const data = runSynthJob({ kind: 'extra', id: name });
      buf = data ? toBuffer(ctx, data, HIT_RATE) : null;
      this.extraCache.set(name, buf);
    }
    if (!buf) return;
    const rate = (opts.rate ?? 1) * (1 + (Math.random() * 2 - 1) * (opts.detune ?? HIT_DETUNE));
    this.oneShot(opts.own ? `fx:${name}:${Math.random()}` : `fx:${name}`, buf, this.hitGain, false, rate);
  }

  ambience(id: string | null, gain = 1): void {
    const ctx = this.ctx;
    if (!ctx || !this.hitGain) return;
    const want = id && gain > 0.001 ? id : null;
    const cur = this.amb;
    if (cur && cur.id !== want) {
      // Fade the old bed out and drop it.
      cur.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      cur.src.stop(ctx.currentTime + 2);
      this.amb = null;
    }
    if (!want) return;
    if (!this.amb) {
      let buf = this.extraCache.get(want);
      if (buf === undefined) {
        const data = runSynthJob({ kind: 'extra', id: want });
        buf = data ? toBuffer(ctx, data, HIT_RATE) : null;
        this.extraCache.set(want, buf);
      }
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(g);
      g.connect(this.hitGain);
      src.start();
      this.amb = { id: want, src, gain: g, level: -1 };
    }
    const a = this.amb;
    if (Math.abs(a.level - gain) > 0.01) {
      a.level = gain;
      a.gain.gain.setTargetAtTime(gain, ctx.currentTime, 0.4);
    }
  }

  voice(id: string, notes: readonly number[], dur: number): void {
    if (!this.ctx || !this.voiceGain) return;
    let takes = this.voiceCache.get(id);
    if (!takes) {
      const rendered = runSynthJob({ kind: 'voice', id });
      if (rendered) takes = [toBuffer(this.ctx, rendered, VOICE_RATE)];
      else if (notes.length > 0) takes = [toBuffer(this.ctx, synthWav(notes, dur, 0.3, 0.4))];
      else return;
      this.voiceCache.set(id, takes);
    }
    const buf = takes[Math.floor(Math.random() * takes.length)];
    if (buf) this.oneShot(VOICE_KEY, buf, this.voiceGain);
  }


  setMusic(on: boolean): void {
    this.musicOn = on;
    if (on) this.refreshMusic();
    else this.stopMusic();
  }

  setSfx(on: boolean): void {
    this.sfxOn = on;
    if (!on) {
      for (const p of this.playing.values()) p.src.stop();
      this.playing.clear();
    }
    this.applyBus(this.sfxBus, on ? volGain(this.sfxVol) : 0);
  }

  setMusicVolume(v: number): void {
    this.musicVol = v;
    this.applyBus(this.musicBus, volGain(v));
  }

  setSfxVolume(v: number): void {
    this.sfxVol = v;
    this.applyBus(this.sfxBus, this.sfxOn ? volGain(v) : 0);
  }

  /** Short smoothing, so dragging a slider never clicks. */
  private applyBus(bus: GainNode | null, gain: number): void {
    const ctx = this.ctx;
    if (!ctx || !bus) return;
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(gain, ctx.currentTime, 0.03);
  }

  setScene(scene: MusicScene): void {
    if (scene === this.scene) return;
    this.scene = scene;
    this.refreshMusic();
  }

  setSuspended(suspended: boolean): void {
    this.hidden = suspended;
    const ctx = this.ctx;
    if (!ctx) return;
    if (suspended) {
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  /** Creates the AudioContext, the signal chain and all synth buffers. Leaves the engine inert on failure. */
  private init(): void {
    let ctx: AudioContext | null = null;
    try {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const c = new Ctor();
      ctx = c;

      const master = c.createGain();
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 3;
      master.connect(comp);
      comp.connect(c.destination);

      const sfxBus = c.createGain();
      sfxBus.gain.value = this.sfxOn ? volGain(this.sfxVol) : 0;
      sfxBus.connect(master);

      const sfx = new Map<SfxName, Sfx>();
      const addSfx = (name: SfxName, buf: AudioBuffer, db: number): void => {
        const gain = c.createGain();
        gain.gain.value = dbToGain(db);
        gain.connect(sfxBus);
        sfx.set(name, { buf, gain });
      };
      for (const name of Object.keys(GAME_SFX) as GameSfxName[]) {
        const t = GAME_SFX[name];
        addSfx(name, toBuffer(c, synthWav(t.notes, t.dur, t.vol, t.harm)), t.db);
      }
      for (const name of Object.keys(UI_SYNTH) as UiSfxName[]) {
        const d = UI_SYNTH[name];
        addSfx(name, toBuffer(c, d.make()), d.db);
      }

      const hitGain = c.createGain();
      hitGain.gain.value = dbToGain(HIT_DB);
      hitGain.connect(sfxBus);

      const voiceGain = c.createGain();
      voiceGain.gain.value = dbToGain(-1);
      voiceGain.connect(sfxBus);

      // Track level lives on each track's own gain node; the bus carries only the player's volume.
      const musicBus = c.createGain();
      musicBus.gain.value = volGain(this.musicVol);
      musicBus.connect(master);

      const musicBuf = toBuffer(c, synthMusic());

      // Commit only once everything above succeeded.
      this.sfx = sfx;
      this.voiceGain = voiceGain;
      this.hitGain = hitGain;
      this.musicBus = musicBus;
      this.sfxBus = sfxBus;
      this.musicBuf = musicBuf;
      this.ctx = c;
    } catch {
      // No usable audio in this browser: stay silent rather than crash the game.
      ctx?.close().catch(() => {});
      this.ctx = null;
    }
  }

  /**
   * Background loading, strictly sequential and never throwing: the current scene's track first (the
   * menu stays silent until it is ready), then the effects, then the other track. Anything
   * missing/undecodable keeps its synth version.
   */
  private async loadRecorded(ctx: AudioContext): Promise<void> {
    const base = import.meta.env.BASE_URL;
    let missing = 0;
    const fetchBuf = async (file: string): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch(`${base}audio/${file}`);
        if (!res.ok) throw new Error(String(res.status));
        return await ctx.decodeAudioData(await res.arrayBuffer());
      } catch {
        missing++;
        return null;
      }
    };
    const loadTrack = async (id: 'menu' | 'race'): Promise<void> => {
      const buf = await fetchBuf(AUDIO_FILES.music[id]);
      if (buf) this.recMusic.set(id, buf);
      else this.musicMissing.add(id);
      this.refreshMusic(); // starts the track if the scene wants it (or the synth loop if it failed)
    };
    const first = this.scene === 'race' ? 'race' : 'menu';
    await loadTrack(first);
    for (const [name, file] of Object.entries(AUDIO_FILES.sfx) as [SfxName, string][]) {
      const buf = await fetchBuf(file);
      if (buf) {
        this.recSfx.set(name, buf);
        const level = FILE_DB[name];
        const s = this.sfx.get(name);
        if (s && level !== undefined) s.gain.gain.value = dbToGain(level);
      }
    }
    await loadTrack(first === 'race' ? 'menu' : 'race');
    if (missing > 0) console.info(`audio: ${missing} recorded file(s) unavailable, using synth sounds`);
  }

  /**
   * Pre-renders voices, hits and extra sounds (rain, weather, events...) in a Web Worker so the main
   * thread only wraps the transferred samples. If the worker is unavailable the sounds are simply
   * synthesised on first use (the synchronous path in voice/hit/fx/ambience), so nothing goes silent.
   */
  private startWarm(): void {
    try {
      const w = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' });
      this.worker = w;
      w.onmessage = (e: MessageEvent<SynthReply>) => this.onSynth(e.data);
      w.onerror = () => this.stopWorker();
      w.postMessage(warmJobs());
    } catch {
      this.stopWorker();
    }
  }

  private stopWorker(): void {
    this.worker?.terminate();
    this.worker = null;
  }

  private onSynth(r: SynthReply): void {
    if (r.done) {
      this.stopWorker();
      return;
    }
    const ctx = this.ctx;
    if (!ctx) return;
    if (r.kind === 'voice') {
      if (!r.data) return;
      const takes = this.voiceCache.get(r.id) ?? [];
      if (takes.length >= VOICE_TAKES) return;
      takes.push(toBuffer(ctx, r.data, VOICE_RATE));
      this.voiceCache.set(r.id, takes);
    } else if (r.kind === 'hit') {
      if (r.data && !this.hitCache.has(r.id as HitSfx)) this.hitCache.set(r.id as HitSfx, toBuffer(ctx, r.data, HIT_RATE));
    } else if (!this.extraCache.has(r.id)) {
      this.extraCache.set(r.id, r.data ? toBuffer(ctx, r.data, HIT_RATE) : null);
    }
  }

  /** Restarts the player, so the previous source with the same key stops. */
  private oneShot(key: string, buf: AudioBuffer, out: AudioNode, soft = false, rate = 1): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxOn) return;
    const now = ctx.currentTime;
    const prev = this.playing.get(key);
    if (prev) {
      this.playing.delete(key);
      if (prev.fade) {
        // Short fade-out instead of a hard cut, so back-to-back swishes/clicks don't pop.
        const g = prev.fade.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(0, now + CUT);
        prev.src.stop(now + CUT + 0.01);
      } else {
        prev.src.stop();
        prev.src.disconnect();
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    let fade: GainNode | null = null;
    if (soft) {
      fade = ctx.createGain();
      fade.gain.setValueAtTime(0, now);
      fade.gain.linearRampToValueAtTime(1, now + 0.004);
      src.connect(fade);
      fade.connect(out);
    } else {
      src.connect(out);
    }
    const entry: Playing = { src, fade };
    src.onended = () => {
      src.disconnect();
      fade?.disconnect();
      if (this.playing.get(key) === entry) this.playing.delete(key);
    };
    this.playing.set(key, entry);
    src.start();
  }

  /**
   * Which track the current scene wants: the recorded one if decoded, the synth loop only if that file
   * failed to load, and null (silence) while it is still loading — so the game never opens with the
   * synth tune that is then crossfaded away.
   */
  private wantedTrack(): TrackId | null {
    const id: TrackId = this.scene === 'race' ? 'race' : 'menu';
    if (this.recMusic.has(id)) return id;
    return this.musicMissing.has(id) ? 'synth' : null;
  }

  private trackGain(id: TrackId): number {
    return (id === 'synth' ? SYNTH_MUSIC_GAIN : REC_MUSIC_GAIN[id]) * (this.scene === 'over' ? OVER_FACTOR : 1);
  }

  /** Brings the playing music in line with scene/loaded files/on-off: ramps volume or crossfades. */
  private refreshMusic(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicOn || !this.musicBus) return;
    const want = this.wantedTrack();
    const now = ctx.currentTime;
    const cur = this.music;
    if (want === null) {
      // The scene's track is still loading: let the old one fade away, start the new one on arrival.
      if (cur) this.fadeOut(cur, now);
      this.music = null;
      return;
    }
    const target = this.trackGain(want);
    if (cur && cur.id === want) {
      const g = cur.gain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(target, now + FADE);
      return;
    }
    const buf = want === 'synth' ? this.musicBuf : this.recMusic.get(want);
    if (!buf) return;
    if (cur) this.fadeOut(cur, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(target, now + (cur ? FADE : 0.3));
    gain.connect(this.musicBus);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(gain);
    const node: MusicNode = { id: want, src, gain };
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
      this.musicAll.delete(node);
    };
    src.start(); // always from the beginning
    this.music = node;
    this.musicAll.add(node);
  }

  private fadeOut(node: MusicNode, now: number): void {
    const g = node.gain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + FADE);
    node.src.stop(now + FADE + 0.05);
  }

  private stopMusic(): void {
    this.music = null;
    for (const node of this.musicAll) {
      node.src.stop();
    }
  }
}
