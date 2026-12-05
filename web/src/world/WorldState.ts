/**
 * Everything about the world that changes with time and distance: season palette (with a smooth
 * cross-fade), day/night cycle and its colour grading, which biome is where, rivers and fields.
 */

import { BIOME_ORDER, Biome, HILLS } from '../config/biomes';
import { BIOME_LEN, DAY_LEN, RIVER_W, VIEW_DIST } from '../config/constants';
import { THEMES, type SeasonId, type Theme, type ThemeColors, type WeatherFx } from '../config/themes';
import { mix } from '../core/color';
import { fposmod, hump, lerp, smoothstep } from '../core/math';
import { Weather } from './Weather';

export type Rgb = [number, number, number];

export class WorldState {
  clock = 0;

  /** Rain, rainbow, gusts, fireflies (advanced by Game; read by layers and the road). */
  readonly weather = new Weather();

  // --- seasons -------------------------------------------------------------
  themeFrom = 0;
  themeTo = 0;
  /** 0..1 cross-fade from themeFrom to themeTo. */
  themeT = 1;

  // --- day / night -----------------------------------------------------------
  dayT = 24;
  /** Debug: freeze the time of day (seconds into the cycle) when >= 0. */
  dayForce = -1;
  dayNow = 24;
  /** 0 by day, 1 at full night. */
  night = 0;
  /** Sunset / dawn warmth 0..1. */
  warm = 0;
  /** World colour grade: c' = (c*(1-desat) + luma*desat) * mul + add. */
  gradeMul: Rgb = [1, 1, 1];
  gradeAdd: Rgb = [0, 0, 0];
  gradeDesat = 0;
  skyTop = 0x46acff;
  skyMid = 0x9fd6ff;
  skyBot = 0xd4f0ff;

  // --- backdrop (cross-fades as a new biome reaches the horizon) ---------------
  bdA = 0;
  bdB = 0;
  bdT = 1;
  /** Far hills / near hills: base, wave 1, wave 2. */
  hillP: number[] = [...HILLS[0]];
  /** Backdrop weight of open water on the right (lake or sea). */
  lakeW = 0;
  seaW = 0;

  /** Debug: force one biome everywhere when >= 0. */
  biomeForce = -1;
  /** «Подорож»: from biome stretch `fromK` on the road stays in the destination biome (null = normal order). */
  trip: { fromK: number; biome: Biome } | null = null;

  get theme(): Theme {
    return THEMES[this.themeTo];
  }
  get season(): SeasonId {
    return THEMES[this.themeTo].id;
  }
  get fx(): WeatherFx {
    return THEMES[this.themeTo].fx;
  }
  get winter(): boolean {
    return this.season === 'winter';
  }

  /** Current (cross-faded) season colour. */
  tc(key: keyof ThemeColors): number {
    // Memoised per (from, to, t): the cross-fade only moves once per frame, the layers ask many times.
    if (this.tcFrom !== this.themeFrom || this.tcTo !== this.themeTo || this.tcT !== this.themeT) {
      this.tcFrom = this.themeFrom;
      this.tcTo = this.themeTo;
      this.tcT = this.themeT;
      this.tcCache.clear();
    }
    let c = this.tcCache.get(key);
    if (c === undefined) {
      c = mix(THEMES[this.themeFrom][key], THEMES[this.themeTo][key], this.themeT);
      this.tcCache.set(key, c);
    }
    return c;
  }
  private tcFrom = -1;
  private tcTo = -1;
  private tcT = -1;
  private readonly tcCache = new Map<string, number>();

  leaf(i: number): number {
    return mix(THEMES[this.themeFrom].leaf[i], THEMES[this.themeTo].leaf[i], this.themeT);
  }

  setSeason(index: number): void {
    const next = fposmod(index, THEMES.length);
    if (next === this.themeTo) return;
    this.themeFrom = this.themeTo;
    this.themeTo = next;
    this.themeT = 0;
  }

  /** Jump straight to a season without a cross-fade (loading a save). */
  snapSeason(index: number): void {
    this.themeFrom = this.themeTo = fposmod(index, THEMES.length);
    this.themeT = 1;
  }

  // --- biomes ----------------------------------------------------------------
  segBiome(k: number): Biome {
    if (this.biomeForce >= 0) return this.biomeForce as Biome;
    if (this.trip && k >= this.trip.fromK) return this.trip.biome;
    return BIOME_ORDER[fposmod(k, BIOME_ORDER.length)];
  }

  biomeAt(w: number): Biome {
    return this.segBiome(Math.floor(w / BIOME_LEN));
  }

  /** World position of the river crossing of biome stretch k (or -1e9 if it has none). */
  riverC(k: number): number {
    const b = this.segBiome(k);
    if (b === Biome.Meadow || b === Biome.Forest || b === Biome.Village || b === Biome.Farm) return (k + 0.62) * BIOME_LEN;
    return -1e9;
  }

  /** Distance from w to its stretch's river crossing (huge if none). */
  riverGap(w: number): number {
    const rc = this.riverC(Math.floor(w / BIOME_LEN));
    return rc < -1e8 ? 1e9 : Math.abs(w - rc);
  }

  nearRiver(w: number, margin: number): boolean {
    return this.riverGap(w) < RIVER_W * 0.5 + margin;
  }

  /** The meadow's flower field stretch. */
  inField(w: number): boolean {
    const k = Math.floor(w / BIOME_LEN);
    if (this.segBiome(k) !== Biome.Meadow) return false;
    const f = w / BIOME_LEN - k;
    return f > 0.14 && f < 0.4;
  }

  /** Backdrop weight of a biome (0..1). */
  bw(i: number): number {
    let v = 0;
    if (this.bdA === i) v += 1 - this.bdT;
    if (this.bdB === i) v += this.bdT;
    return v;
  }

  // --- per frame -------------------------------------------------------------
  update(dt: number, w: number): void {
    this.clock += dt;
    this.themeT = Math.min(1, this.themeT + dt / 1.5);
    this.dayT = fposmod(this.dayT + dt, DAY_LEN);
    this.dayNow = this.dayForce < 0 ? this.dayT : fposmod(this.dayForce, DAY_LEN);
    const t = this.dayNow;
    this.night = smoothstep(114, 134, t) * (1 - smoothstep(172, 190, t));
    this.warm = Math.max(hump(t, 119, 14), hump(t, 183, 12));
    const n = this.night;
    const wm = this.warm;
    // Written in place (no per-frame arrays); readers hold or re-read the same two arrays.
    const gm = this.gradeMul;
    gm[0] = lerp(lerp(1, 1.04, wm), 0.54, n);
    gm[1] = lerp(lerp(1, 0.87, wm), 0.6, n);
    gm[2] = lerp(lerp(1, 0.78, wm), 0.9, n);
    const ga = this.gradeAdd;
    ga[0] = lerp(lerp(0, 0.05, wm), 0.06, n);
    ga[1] = lerp(lerp(0, 0.02, wm), 0.07, n);
    ga[2] = lerp(lerp(0, 0.03, wm), 0.18, n);
    this.gradeDesat = 0.14 * n;

    const top = this.tc('sky_top');
    const bot = this.tc('sky_bot');
    const mid = mix(top, bot, 0.55);
    const wk = wm * (1 - n * 0.5);
    this.skyTop = mix(mix(top, 0x6b7bd6, wk), 0x1f2a66, n);
    this.skyMid = mix(mix(mid, 0xf49bb6, wk), 0x36458f, n);
    this.skyBot = mix(mix(bot, 0xffc27c, wk), 0x5a6ab3, n);

    // Rain shower: greyer sky, slightly cooler and dimmer world.
    const gl = this.weather.rain;
    if (gl > 0.002) {
      this.skyTop = mix(this.skyTop, 0x7c8796, gl * 0.55);
      this.skyMid = mix(this.skyMid, 0x9aa5b1, gl * 0.55);
      this.skyBot = mix(this.skyBot, 0xb4bcc4, gl * 0.5);
      gm[0] *= 1 - 0.1 * gl;
      gm[1] *= 1 - 0.06 * gl;
      gm[2] *= 1 - 0.01 * gl;
      this.gradeDesat += 0.12 * gl;
    }

    const ref = w + VIEW_DIST * 0.55;
    const k = Math.floor(ref / BIOME_LEN);
    this.bdA = this.segBiome(k - 1);
    this.bdB = this.segBiome(k);
    this.bdT = smoothstep(0, 1400, ref - k * BIOME_LEN);
    const pa = HILLS[this.bdA];
    const pb = HILLS[this.bdB];
    for (let i = 0; i < 6; i++) this.hillP[i] = lerp(pa[i], pb[i], this.bdT);
    this.seaW = this.bw(Biome.Sea);
    this.lakeW = this.bw(Biome.Lake) + this.seaW;
  }

  /**
   * Fog colour for things drawn INSIDE the graded world container: the sky's bottom colour run
   * backwards through the grade, so after grading it matches the (ungraded) haze exactly.
   */
  fogColor(): number {
    const c = this.skyBot;
    const r = ((c >> 16) & 255) / 255;
    const g = ((c >> 8) & 255) / 255;
    const b = (c & 255) / 255;
    const inv = (v: number, i: number) => Math.min(1, Math.max(0, (v - this.gradeAdd[i]) / this.gradeMul[i]));
    return (Math.round(inv(r, 0) * 255) << 16) | (Math.round(inv(g, 1) * 255) << 8) | Math.round(inv(b, 2) * 255);
  }

  /** 1 in full daylight, ~0.6 at night. */
  lightLevel(): number {
    return 1 - 0.4 * this.night - 0.08 * this.warm * (1 - this.night);
  }

  /** Gentle tint for the hero sprite (much lighter than the world grade, so the hero stays clear). */
  heroTint(): number {
    return mix(mix(0xffffff, 0xffe6d1, this.warm * (1 - this.night)), 0xc2cfff, this.night);
  }
}
