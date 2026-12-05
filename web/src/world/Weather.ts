/**
 * Weather moments on top of the seasons. Autumn: real rain showers (every 2-3 min) and wind
 * gusts. Summer: now and then a short warm sun-shower by day, always followed by a rainbow (the
 * only season with rainbows). Spring: calm, fireflies at night. Winter: snow only, never rain. Pure simulation:
 * it only advances timers and exposes smooth 0..1 intensities that the render layers, the world
 * grade and the road read. No thunder, nothing scary.
 */

import { lerp, smoothstep } from '../core/math';

export type WeatherDebug = '' | 'rain' | 'rainbow' | 'fireflies' | 'wind';

/** What the weather needs to know about the world each frame. */
export interface WeatherInput {
  season: string;
  /** 0 by day, 1 at full night. */
  night: number;
  /** Racing (sounds and the schedule only run while racing; visuals fade always). */
  racing: boolean;
}

const RAIN_EVERY: readonly [number, number] = [120, 180];
const RAIN_FIRST: readonly [number, number] = [60, 100];
const RAIN_LEN: readonly [number, number] = [35, 55];
/** Summer: a short warm shower by day, then a rainbow. */
const SUN_SHOWER_EVERY: readonly [number, number] = [170, 240];
const SUN_SHOWER_LEN: readonly [number, number] = [12, 18];
const RAIN_FADE = 4;
const RAINBOW_IN = 3;
const RAINBOW_HOLD = 26;
const RAINBOW_OUT = 4;
const GUST_EVERY: readonly [number, number] = [25, 50];
const GUST_LEN = 6.5;
/** Seconds the road stays wet (more puddles) after the rain stops. */
const WET_AFTER = 40;

const rnd = (r: readonly [number, number]): number => lerp(r[0], r[1], Math.random());

export class Weather {
  /** Rain intensity 0..1 (smooth). */
  rain = 0;
  /** Rainbow opacity 0..1 (smooth). */
  rainbow = 0;
  /** Gust strength 0..1 (smooth bump over ~3 s). */
  gust = 0;
  /**
   * Sway phase (radians) for swaying decor. Accumulated per frame so a gust can speed the sway up
   * without the phase jumping (sin(clock * freq) jitters wildly when freq changes and clock is big).
   */
  sway = 0;
  /** Firefly glow 0..1 (night in summer / spring). */
  fireflies = 0;
  /** 1 right after rain, fading to 0 over WET_AFTER seconds. */
  wet = 0;
  /** Debug mode (?weather=...): starts the moment at once and repeats it often. */
  debug: WeatherDebug = '';
  /** Plays a sound id (set by Game: audio.fx). */
  onSound: (id: string) => void = () => {};

  private rainLeft = 0;
  private rainCd = rnd(RAIN_FIRST);
  private rainLen = 0;
  /** Seconds into the current rainbow, -1 = none. */
  private bowT = -1;
  private gustT = -1;
  private gustCd = rnd([15, 30]);
  private dripCd = 1;
  private wetT = 0;

  /** Wet road or rain: share of puddles among the obstacles (0..1). */
  puddleBoost(): number {
    return Math.max(this.rain, this.wet * 0.7);
  }

  /** True while it rains enough to hear it. */
  get raining(): boolean {
    return this.rain > 0.05;
  }

  update(dt: number, inp: WeatherInput): void {
    const dbg = this.debug;
    const autumn = inp.season === 'autumn';
    // Summer sun-showers only by day (the rainbow after them needs the sun).
    const summerDay = inp.season === 'summer' && inp.night < 0.5;
    const rainOk = autumn || summerDay || dbg === 'rain' || dbg === 'rainbow';

    // --- rain schedule -----------------------------------------------------------------
    if (inp.racing) {
      if (this.rainLeft <= 0) {
        this.rainCd -= dt;
        if (this.rainCd <= 0 && rainOk) {
          const len = dbg === 'rainbow' ? 2 : dbg ? rnd([10, 14]) : autumn ? rnd(RAIN_LEN) : rnd(SUN_SHOWER_LEN);
          this.startRain(len);
        } else if (this.rainCd <= 0) this.rainCd = 20;
      } else {
        this.rainLeft -= dt;
        if (this.rainLeft <= 0) {
          this.rainCd = dbg === 'rain' ? 6 : dbg ? 40 : autumn ? rnd(RAIN_EVERY) : rnd(SUN_SHOWER_EVERY);
          this.wetT = WET_AFTER;
          if ((inp.season === 'summer' && inp.night < 0.5) || dbg === 'rainbow') {
            this.bowT = 0;
            this.onSound('weather_rainbow');
          }
        }
      }
    }
    if (!rainOk) {
      // The season turned mid-shower: stop it.
      this.rainLeft = Math.min(this.rainLeft, 0);
    }
    const age = this.rainLen - this.rainLeft;
    const rainTarget = this.rainLeft > 0 ? Math.min(smoothstep(0, RAIN_FADE, age), smoothstep(0, RAIN_FADE, this.rainLeft)) : 0;
    this.rain += (rainTarget - this.rain) * Math.min(1, dt * 3);
    if (this.rain < 0.002 && rainTarget === 0) this.rain = 0;

    this.wetT = Math.max(0, this.wetT - dt);
    this.wet = this.raining ? 1 : smoothstep(0, WET_AFTER * 0.6, this.wetT);

    // Drips from leaves, now and then.
    if (this.rain > 0.5 && inp.racing) {
      this.dripCd -= dt;
      if (this.dripCd <= 0) {
        this.dripCd = lerp(1.5, 4, Math.random());
        this.onSound('weather_drip');
      }
    }

    // --- rainbow (after a summer sun-shower) --------------------------------------------
    let bowTarget = 0;
    if (this.bowT >= 0) {
      this.bowT += dt;
      const t = this.bowT;
      bowTarget = Math.min(smoothstep(0, RAINBOW_IN, t), 1 - smoothstep(RAINBOW_IN + RAINBOW_HOLD, RAINBOW_IN + RAINBOW_HOLD + RAINBOW_OUT, t));
      if (t > RAINBOW_IN + RAINBOW_HOLD + RAINBOW_OUT) this.bowT = -1;
      // A new shower, the night or the end of summer wipes it away.
      if (this.rainLeft > 0 || ((inp.night > 0.6 || inp.season !== 'summer') && dbg !== 'rainbow')) this.bowT = -1;
    }
    this.rainbow += (bowTarget - this.rainbow) * Math.min(1, dt * 4);
    if (this.bowT < 0 && this.rainbow < 0.003) this.rainbow = 0;

    // --- autumn gusts ------------------------------------------------------------------
    if (inp.racing && this.gustT < 0) {
      this.gustCd -= dt;
      if (this.gustCd <= 0 && (inp.season === 'autumn' || dbg === 'wind')) {
        this.gustT = 0;
        this.gustCd = dbg ? 7 : rnd(GUST_EVERY);
        this.onSound('weather_wind');
      } else if (this.gustCd <= 0) this.gustCd = 10;
    }
    let gustTarget = 0;
    if (this.gustT >= 0) {
      this.gustT += dt;
      gustTarget = Math.sin(Math.min(1, this.gustT / (GUST_LEN + 0.6)) * Math.PI);
      if (this.gustT > GUST_LEN + 0.6) this.gustT = -1;
    }
    this.gust += (gustTarget - this.gust) * Math.min(1, dt * 6);
    this.sway = (this.sway + dt * (1.3 + this.gust * 1.5)) % (Math.PI * 2000);

    // --- fireflies ---------------------------------------------------------------------
    const ffTarget = dbg === 'fireflies' ? 1 : (inp.season === 'summer' || inp.season === 'spring') && this.rain < 0.3 ? smoothstep(0.55, 0.9, inp.night) : 0;
    this.fireflies += (ffTarget - this.fireflies) * Math.min(1, dt * 1.2);
  }

  /** Debug: start the chosen moment right away (it then repeats often). */
  setDebug(mode: WeatherDebug): void {
    this.debug = mode;
    this.rainCd = 0.5;
    this.gustCd = 0.5;
    // Skip the fade-in so the moment is on screen at once.
    if (mode === 'rain') {
      this.startRain(12);
      this.rainLeft = this.rainLen - RAIN_FADE;
      this.rain = 1;
      this.rainCd = 6;
    } else if (mode === 'rainbow') {
      this.bowT = RAINBOW_IN;
      this.rainbow = 1;
      this.rainCd = 40;
    } else if (mode === 'fireflies') this.fireflies = 1;
  }

  private startRain(len: number): void {
    this.rainLen = len + RAIN_FADE;
    this.rainLeft = this.rainLen;
    this.bowT = -1;
  }
}
