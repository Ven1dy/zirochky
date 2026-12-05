/**
 * Short-lived screen-space effects: sparkle pops and confetti, floating "+1" texts, obstacle
 * debris (blobs, leaves, feathers, straw) and knocked-away obstacle pieces ("flyers"), and the
 * seasonal weather. Pure simulation; the FX layer draws it.
 */

import type { WeatherFx } from '../config/themes';
import { randf, randRange, TAU } from '../core/math';

export interface Pop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxl: number;
  rad: number;
  col: number;
  /** Confetti: a spinning paper strip falling slowly. */
  conf: boolean;
}

export interface Floater {
  x: number;
  y: number;
  life: number;
  maxl: number;
  txt: string;
}

export type DebrisKind = 'blob' | 'leaf' | 'feather' | 'straw';

export interface Debris {
  k: DebrisKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grav: number;
  rot: number;
  spin: number;
  life: number;
  maxl: number;
  r: number;
  col: number;
}

/** A knocked obstacle piece: hops/bounces along a floor that climbs the screen (rolls on ahead). */
export interface Flyer {
  /** Art key (e.g. "fly_goat"). */
  key: string;
  variant: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  sc: number;
  life: number;
  maxl: number;
  grav: number;
  floor: number;
  bounce: number;
  /** > 0: hops at this speed on every landing (animals). */
  hop: number;
  face: number;
  /** Rotation centre height above the ground point. */
  cy: number;
  /** Floor speed (px/s, negative = up the screen) and shrink rate. */
  fv: number;
  dsc: number;
}

export interface FlyOpts {
  variant?: number;
  cy?: number;
  bounce?: number;
  hop?: number;
  face?: number;
  grav?: number;
  floor?: number;
  sc?: number;
  fv?: number;
  dsc?: number;
}

export interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  sway: number;
  kind: WeatherFx;
}

const ANIMALS = new Set(['fly_goat', 'fly_duck', 'fly_duckling', 'fly_goose', 'fly_pig', 'fly_sheep', 'fly_chick', 'fly_mole']);

export class Effects {
  readonly pops: Pop[] = [];
  readonly floaters: Floater[] = [];
  readonly debris: Debris[] = [];
  readonly flyers: Flyer[] = [];
  readonly weather: Flake[] = [];
  private weatherCd = 0;

  burst(x: number, y: number, n: number, col: (i: number) => number, spd: [number, number], life: [number, number], rad: [number, number]): void {
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n;
      const v = randRange(spd[0], spd[1]);
      const l = randRange(life[0], life[1]);
      this.pops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: l, maxl: l, rad: randRange(rad[0], rad[1]), col: col(i), conf: false });
    }
  }

  confetti(x: number, y: number, vx: number, vy: number, life: number, rad: number, col: number): void {
    this.pops.push({ x, y, vx, vy, life, maxl: life, rad, col, conf: true });
  }

  float(x: number, y: number, txt: string, life = 0.75): void {
    this.floaters.push({ x, y, life, maxl: life, txt });
  }

  /** Splashes spread over the hero's width and flying outwards (not hidden behind the hero). */
  blobs(x: number, y: number, n: number, c0: number, c1: number, spd: number, r: number, grav = 700): void {
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const a = -Math.PI * 0.5 + side * randRange(0.15, 1.05);
      const v = randRange(spd * 0.5, spd * 1.1);
      const l = randRange(0.5, 0.85);
      this.debris.push({
        k: 'blob', x: x + side * randRange(10, 70), y: y + randRange(-12, 8), vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        grav, rot: 0, spin: 0, life: l, maxl: l, r: r * randRange(0.6, 1.25), col: i % 2 === 0 ? c0 : c1,
      });
    }
  }

  bits(x: number, y: number, n: number, k: DebrisKind, cols: readonly number[], spd: number, r: number): void {
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const a = -Math.PI * 0.5 + side * randRange(0.1, 1.1);
      const v = randRange(spd * 0.35, spd);
      const l = randRange(0.9, 1.4);
      this.debris.push({
        k, x: x + side * randRange(5, 65), y: y + randRange(-14, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        grav: 220, rot: randf() * TAU, spin: randRange(-7, 7), life: l, maxl: l, r: r * randRange(0.7, 1.2), col: cols[i % cols.length],
      });
    }
  }

  fly(key: string, x: number, y: number, vx: number, vy: number, spin: number, life: number, o: FlyOpts = {}): void {
    const animal = ANIMALS.has(key);
    this.flyers.push({
      key, variant: o.variant ?? 0, x, y, vx, vy, rot: 0, spin, sc: o.sc ?? 1, life, maxl: life,
      grav: o.grav ?? 1100, floor: o.floor ?? y, bounce: o.bounce ?? 0.45, hop: o.hop ?? 0, face: o.face ?? 1,
      cy: o.cy ?? 0, fv: o.fv ?? (animal ? -50 : -150), dsc: o.dsc ?? (animal ? -0.2 : -0.55),
    });
  }

  update(dt: number): void {
    compact(this.pops, (p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.conf ? 90 : 280) * dt;
      return true;
    });
    compact(this.floaters, (f) => {
      f.life -= dt;
      f.y -= 70 * dt;
      return f.life > 0;
    });
    compact(this.debris, (d) => {
      d.life -= dt;
      if (d.life <= 0) return false;
      d.vy += d.grav * dt;
      if (d.k !== 'blob') {
        const k = Math.exp(-2.4 * dt);
        d.vx *= k;
        d.vy *= k;
        d.rot += d.spin * dt;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      return true;
    });
    compact(this.flyers, (f) => {
      f.life -= dt;
      if (f.life <= 0) return false;
      f.vy += f.grav * dt;
      f.rot += f.spin * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.floor += f.fv * dt;
      f.sc *= Math.exp(f.dsc * dt);
      if (f.y > f.floor && f.vy > 0) {
        f.y = f.floor;
        if (f.hop > 0) f.vy = -f.hop;
        else {
          f.vy = -f.vy * f.bounce;
          f.vx *= 0.85;
          f.spin *= 0.8;
        }
      }
      return true;
    });
  }

  /** gust = 0..1 wind strength: leaves sweep sideways faster (and a few more of them spawn). */
  updateWeather(dt: number, fx: WeatherFx, viewW: number, viewH: number, speed: number, gust = 0): void {
    this.weatherCd -= dt;
    if (fx && this.weatherCd <= 0 && this.weather.length < 46 + gust * 20) {
      this.weatherCd = 0.12 - gust * 0.08;
      this.weather.push({
        x: randf() * (viewW + gust * 300) - gust * 300, y: -20, vx: randRange(-30, 30), vy: randRange(60, 120), r: randRange(3, 7),
        rot: randf() * TAU, sway: randf() * TAU, kind: fx,
      });
    }
    compact(this.weather, (w) => {
      w.sway += dt * 2;
      w.rot += dt * 2.5;
      w.x += (w.vx + Math.sin(w.sway) * 30 + gust * 520) * dt;
      w.y += (w.vy + speed * 0.35) * dt;
      return w.y <= viewH + 20 && w.x < viewW + 60;
    });
  }

  clear(): void {
    this.pops.length = this.floaters.length = this.debris.length = this.flyers.length = 0;
  }
}

/** In-place filter that keeps order (no per-frame allocations). */
export function compact<T>(list: T[], keep: (v: T) => boolean): void {
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    if (keep(v)) list[n++] = v;
  }
  list.length = n;
}
