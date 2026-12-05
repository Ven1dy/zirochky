import { AUDIO_FILES } from './types';
import type { GameAudio, MusicScene, SfxName } from './types';

/**
 * Web Audio port of the synthesised sounds in scripts/game.gd:
 * _make_sounds, _make_music, _wav, _voice, _ob_init, _ob_tone, _ob_play.
 * Everything is synthesised at unlock time and is always available. After unlock, optional recorded
 * files from public/audio/ (see AUDIO_FILES) are fetched in the background and replace the synth
 * versions once decoded; a missing or broken file silently keeps the synth one.
 */

/** Crossfade length between music tracks, seconds. */
const FADE = 0.8;
/** Recorded music is mastered loud: keep it well under the SFX and hero voices. */
const REC_MUSIC_GAIN = 0.33;
/** Synth music level (the original -13 dB). */
const SYNTH_MUSIC_GAIN = Math.pow(10, -13 / 20);
/** The game-over bed is the menu theme at this fraction of its volume. */
const OVER_FACTOR = 0.45;
/** Fade used when swish/click cut each other, seconds. */
const CUT = 0.03;
/** swish and click share one playback slot so they overlap-cut each other. */
const UI_KEY = 'ui';

const RATE = 22050;
const TAU = Math.PI * 2;
const VOICE_KEY = 'voice';

/** Godot volume_db to linear gain. */
const dbToGain = (db: number): number => Math.pow(10, db / 20);

/**
 * Godot stores samples as signed 16-bit ints (truncated toward zero).
 * Quantise the same way so the output matches the original sample values.
 */
const quant = (x: number): number => Math.trunc(Math.max(-1, Math.min(1, x)) * 32767) / 32767;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** MIDI-style note number to Hz, as used by _make_music. */
const midiHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------------------
// Synthesis (pure, returns raw mono samples at RATE)
// ---------------------------------------------------------------------------

/** Port of _wav: notes spread evenly over the duration, sine-window envelope per note. */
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

/** Each part: [freq from, freq to, seconds, buzz (harm), noise, vibrato]; freq 0 = a short rest. */
type Part = readonly [number, number, number, number, number, number];

/** Port of _ob_tone: glide, buzz waveshape, smoothed noise, vibrato and attack/release envelope. */
function synthObstacle(parts: readonly Part[], vol: number): Float32Array {
  let total = 0;
  for (const p of parts) total += p[2];
  const frames = Math.trunc(RATE * total) + 1;
  const out = new Float32Array(frames);
  let ph = 0;
  let nz = 0;
  let idx = 0;
  for (const [f0, f1, secs, harm, noise, vib] of parts) {
    const n = Math.trunc(RATE * secs);
    for (let j = 0; j < n; j++) {
      const u = j / n;
      let s = 0;
      if (f0 > 0) {
        const f = f0 * Math.pow(f1 / f0, u) * (1 + vib * Math.sin((TAU * 24 * j) / RATE));
        ph += (TAU * f) / RATE;
        const w = Math.sin(ph);
        s = (w + harm * (0.5 * Math.sign(w) + 0.3 * Math.sin(ph * 2))) / (1 + harm);
        nz = lerp(nz, Math.random() * 2 - 1, 0.35);
        s = lerp(s, nz * 1.6, noise);
        s *= Math.min(1, u / 0.08) * Math.min(1, (1 - u) / 0.4);
      }
      if (idx < frames) out[idx] = quant(s * vol);
      idx++;
    }
  }
  return out;
}

/** Port of _make_music: 8-bar melody over a triangle bass, 0.22 s steps, one loop. */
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
// Sound definitions (values copied from game.gd)
// ---------------------------------------------------------------------------

type GameSfxName = 'collect' | 'bump' | 'cheer' | 'rainbow';
type UiSfxName = 'hurt' | 'gameover' | 'record' | 'go' | 'click' | 'swish';
type ObstacleSfxName = Exclude<SfxName, GameSfxName | UiSfxName>;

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

/** Two quick rising blips and a ding. */
const synthGo = (): Float32Array =>
  synthEvents(0.9, [
    { t: 0, f: 660, dur: 0.09, amp: 0.25, decay: 4, harm: 0.2 },
    { t: 0.16, f: 880, dur: 0.09, amp: 0.25, decay: 4, harm: 0.2 },
    { t: 0.34, f: 1320, dur: 0.5, amp: 0.28, decay: 6, harm: 0.3 },
    { t: 0.34, f: 2640, dur: 0.3, amp: 0.06, decay: 10 },
  ]);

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
  go: { make: synthGo, db: -3 },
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

/** _make_sounds: collect, bump, cheer, rainbow. */
const GAME_SFX: Record<GameSfxName, GameTone> = {
  collect: { notes: [523.25, 659.25, 783.99], dur: 0.32, vol: 0.22, harm: 0, db: -2 },
  bump: { notes: [196.0, 146.83], dur: 0.2, vol: 0.16, harm: 0, db: -4 },
  cheer: { notes: [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5], dur: 0.9, vol: 0.24, harm: 0.3, db: -2 },
  rainbow: { notes: [784.0, 988.0, 1175.0, 1568.0, 1319.0, 1568.0], dur: 0.5, vol: 0.2, harm: 0.2, db: -3 },
};

const REST: Part = [0, 0, 0.05, 0, 0, 0];

/** _ob_init: obstacle reaction sounds, all played at volume_db -3. */
const OB_DEFS: Record<ObstacleSfxName, { readonly parts: readonly Part[]; readonly vol: number }> = {
  splash: { parts: [[1000, 220, 0.3, 0, 0.5, 0]], vol: 0.42 },
  boing: { parts: [[170, 520, 0.1, 0.3, 0, 0], [520, 260, 0.25, 0.3, 0, 0.05]], vol: 0.34 },
  quack: { parts: [[640, 440, 0.1, 1.2, 0.1, 0], REST, [620, 420, 0.12, 1.2, 0.1, 0]], vol: 0.24 },
  honk: {
    parts: [[380, 320, 0.11, 1.4, 0.06, 0], REST, [400, 330, 0.11, 1.4, 0.06, 0], REST, [420, 330, 0.15, 1.4, 0.06, 0]],
    vol: 0.22,
  },
  baa: { parts: [[330, 290, 0.5, 0.7, 0.03, 0.06]], vol: 0.28 },
  meh: { parts: [[460, 400, 0.42, 0.7, 0.03, 0.08]], vol: 0.26 },
  oink: { parts: [[210, 140, 0.12, 1.6, 0.18, 0], REST, [200, 130, 0.14, 1.6, 0.18, 0]], vol: 0.3 },
  pop: { parts: [[1500, 500, 0.06, 0, 0.75, 0], REST, [1400, 500, 0.06, 0, 0.75, 0]], vol: 0.42 },
  rustle: { parts: [[1800, 1800, 0.32, 0, 0.92, 0.25]], vol: 0.22 },
  puff: { parts: [[600, 200, 0.25, 0, 0.8, 0]], vol: 0.32 },
};

interface Sfx {
  readonly buf: AudioBuffer;
  readonly gain: GainNode;
}

function toBuffer(ctx: AudioContext, data: Float32Array): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.max(1, data.length), RATE);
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

export class AudioEngine implements GameAudio {
  private musicOn: boolean;
  /** Set by setSuspended(true) (tab hidden); unlock() must not resume while this is set. */
  private hidden = false;
  /** Remembered even before unlock; setScene is called every frame. */
  private scene: MusicScene = 'menu';

  private ctx: AudioContext | null = null;
  private sfx = new Map<SfxName, Sfx>();
  /** Decoded recorded effects; they take precedence over the synth buffers. */
  private recSfx = new Map<SfxName, AudioBuffer>();
  private recMusic = new Map<TrackId, AudioBuffer>();
  private loadStarted = false;
  private voiceGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicBuf: AudioBuffer | null = null;
  /** The track that is currently (fading) in. */
  private music: MusicNode | null = null;
  /** Every live music source including ones fading out. */
  private musicAll = new Set<MusicNode>();
  private voiceCache = new Map<string, AudioBuffer>();
  /** Last source per Godot "player" key (one per sound name, plus one for the voice). */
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
    }
  }

  play(name: SfxName): void {
    const s = this.sfx.get(name);
    if (!s) return;
    const ui = name === 'swish' || name === 'click';
    this.oneShot(ui ? UI_KEY : name, this.recSfx.get(name) ?? s.buf, s.gain, ui);
  }

  voice(id: string, notes: readonly number[], dur: number): void {
    if (!this.ctx || !this.voiceGain || notes.length === 0) return;
    let buf = this.voiceCache.get(id);
    if (!buf) {
      buf = toBuffer(this.ctx, synthWav(notes, dur, 0.3, 0.4));
      this.voiceCache.set(id, buf);
    }
    this.oneShot(VOICE_KEY, buf, this.voiceGain);
  }

  setMusic(on: boolean): void {
    this.musicOn = on;
    if (on) this.refreshMusic();
    else this.stopMusic();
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

      const sfx = new Map<SfxName, Sfx>();
      const addSfx = (name: SfxName, buf: AudioBuffer, db: number): void => {
        const gain = c.createGain();
        gain.gain.value = dbToGain(db);
        gain.connect(master);
        sfx.set(name, { buf, gain });
      };
      for (const name of Object.keys(GAME_SFX) as GameSfxName[]) {
        const t = GAME_SFX[name];
        addSfx(name, toBuffer(c, synthWav(t.notes, t.dur, t.vol, t.harm)), t.db);
      }
      for (const name of Object.keys(OB_DEFS) as ObstacleSfxName[]) {
        const d = OB_DEFS[name];
        addSfx(name, toBuffer(c, synthObstacle(d.parts, d.vol)), -3);
      }
      for (const name of Object.keys(UI_SYNTH) as UiSfxName[]) {
        const d = UI_SYNTH[name];
        addSfx(name, toBuffer(c, d.make()), d.db);
      }

      const voiceGain = c.createGain();
      voiceGain.gain.value = dbToGain(-1);
      voiceGain.connect(master);

      // Level lives on each track's own gain node, so the bus stays at unity.
      const musicBus = c.createGain();
      musicBus.connect(master);

      const musicBuf = toBuffer(c, synthMusic());

      // Commit only once everything above succeeded.
      this.sfx = sfx;
      this.voiceGain = voiceGain;
      this.musicBus = musicBus;
      this.musicBuf = musicBuf;
      this.ctx = c;
    } catch {
      // No usable audio in this browser: stay silent rather than crash the game.
      ctx?.close().catch(() => {});
      this.ctx = null;
    }
  }

  /**
   * Background loading, strictly sequential and never throwing: effects first, then the current
   * scene's track, then the other one. Anything missing/undecodable keeps its synth version.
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
    for (const [name, file] of Object.entries(AUDIO_FILES.sfx) as [SfxName, string][]) {
      const buf = await fetchBuf(file);
      if (buf) this.recSfx.set(name, buf);
    }
    const first: TrackId = this.scene === 'race' ? 'race' : 'menu';
    const order: TrackId[] = first === 'race' ? ['race', 'menu'] : ['menu', 'race'];
    for (const id of order) {
      const buf = await fetchBuf(AUDIO_FILES.music[id as 'menu' | 'race']);
      if (buf) {
        this.recMusic.set(id, buf);
        this.refreshMusic(); // crossfades from synth if this is the track the scene wants
      }
    }
    if (missing > 0) console.info(`audio: ${missing} recorded file(s) unavailable, using synth sounds`);
  }

  /** Port of AudioStreamPlayer.play(): restarts the player, so the previous source with the same key stops. */
  private oneShot(key: string, buf: AudioBuffer, out: AudioNode, soft = false): void {
    const ctx = this.ctx;
    if (!ctx) return;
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

  /** Which track the current scene wants: the recorded one if decoded, else the synth loop. */
  private wantedTrack(): TrackId {
    const id: TrackId = this.scene === 'race' ? 'race' : 'menu';
    return this.recMusic.has(id) ? id : 'synth';
  }

  private trackGain(id: TrackId): number {
    return (id === 'synth' ? SYNTH_MUSIC_GAIN : REC_MUSIC_GAIN) * (this.scene === 'over' ? OVER_FACTOR : 1);
  }

  /** Brings the playing music in line with scene/loaded files/on-off: ramps volume or crossfades. */
  private refreshMusic(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicOn || !this.musicBus) return;
    const want = this.wantedTrack();
    const target = this.trackGain(want);
    const now = ctx.currentTime;
    const cur = this.music;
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
