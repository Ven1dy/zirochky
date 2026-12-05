/**
 * The world answers the honk: roadside animals and animals on the road hop (visual only), birds
 * flutter up, people wave, and the nearest one or two animals call back with a little note.
 * Render layers ask `react()` for an offset; everything is a pure function of time, no allocation.
 */

import type { ObstacleKind } from '../config/biomes';
import { bus } from '../core/bus';
import { TAU } from '../core/math';
import type { Effects } from '../gameplay/Effects';
import type { Race } from '../gameplay/Race';
import type { Obstacle } from '../gameplay/types';
import type { GameAudio } from '../audio/types';
import type { DecorField } from './Decor';
import type { Placed } from './types';
import type { View } from './View';

/** What the Game offers (read lazily, so it may be constructed before the fields exist). */
export interface HonkHost {
  readonly audio: GameAudio;
  readonly fx: Effects;
  readonly view: View;
  readonly decor: DecorField;
  readonly race: Race;
  readonly clock: number;
  readonly w: number;
  readonly racing: boolean;
}

type Style = 'hop' | 'fly' | 'wave' | 'wiggle';
interface Act {
  style: Style;
  /** Hop height at scale 1, px. */
  h: number;
  /** Duration, s. */
  dur: number;
  /** Sound id answered with, if any. */
  snd?: string;
}

const HOP = (h: number, snd?: string): Act => ({ style: 'hop', h, dur: 0.6, snd });
const ACT: Readonly<Record<string, Act>> = {
  cow: HOP(20, 'honk_cow'), sheep: HOP(30, 'honk_sheep'), hen: HOP(36, 'honk_hen'), duck: HOP(32, 'honk_duck'),
  unicorn: HOP(26, 'honk_horse'), bunny: HOP(46), hedgehog: HOP(30), lizard: HOP(26), camel: HOP(18),
  seagull: { style: 'fly', h: 90, dur: 1, snd: 'honk_gull' },
  birds: { style: 'fly', h: 110, dur: 1 }, butterfly: { style: 'fly', h: 80, dur: 1 },
  cyclist: { style: 'wave', h: 22, dur: 0.8 }, lifeguard: { style: 'wave', h: 20, dur: 0.8 }, scarecrow: { style: 'wave', h: 8, dur: 0.8 },
  sunflowers: { style: 'wiggle', h: 0, dur: 0.7 }, flowers: { style: 'wiggle', h: 0, dur: 0.7 }, flowerbed: { style: 'wiggle', h: 0, dur: 0.7 },
};
const OB_ACT: Partial<Record<ObstacleKind, Act>> = {
  ducks: HOP(30, 'honk_duck'), geese: HOP(30, 'honk_goose'), goat: HOP(34, 'honk_goat'), sheep: HOP(30, 'honk_sheep'),
  piglet: HOP(28, 'honk_pig'), hedgehog: HOP(26), crab: HOP(26),
};

/** Reactions only reach things this far ahead of the hero (road units). */
const NEAR = 200;
const FAR = 2500;
/** Delay between the honk and the reaction of the nearest / the farthest thing, s. */
const STAGGER = 0.35;
/** Answers sound this long after the honk (so the hero voice is heard first), s. */
const ANSWER_AT = [0.3, 0.75] as const;
const NOTES = ['♪', '♥', '♫'] as const;

interface Pending {
  t: number;
  snd: string;
  ref: Placed | Obstacle | null;
}

export class HonkReact {
  /** Offsets of the last `react()` call: lift in px at scale 1 (up), vertical squash factor, rotation. */
  dy = 0;
  sq = 1;
  rot = 0;

  private t0 = -99;
  /** World / road position of the hero at the last honk. */
  w0 = 0;
  road0 = 0;
  private readonly pend: Pending[] = [{ t: -1, snd: '', ref: null }, { t: -1, snd: '', ref: null }];
  private readonly best: { d: number; snd: string; ref: Placed | Obstacle | null }[] = [
    { d: 0, snd: '', ref: null }, { d: 0, snd: '', ref: null },
  ];
  private noteN = 0;

  constructor(private readonly host: HonkHost) {
    bus.on('honk', () => this.onHonk());
  }

  /** Fires the queued answers. */
  update(): void {
    const h = this.host;
    for (const p of this.pend) {
      if (p.t < 0 || h.clock - this.t0 < p.t) continue;
      p.t = -1;
      h.audio.fx(p.snd);
      this.note(p.ref);
    }
  }

  /**
   * Offset of a thing `dist0` road units ahead of where the hero was at the honk (decor: `d.w - w0`,
   * obstacles: `roadY - road0`). Returns false when it does not react (then dy/sq/rot are unset).
   */
  react(kind: string, ob: boolean, dist0: number, ph: number, clock: number): boolean {
    const age = clock - this.t0;
    if (age < 0 || age > 1.8 || dist0 < NEAR || dist0 > FAR) return false;
    const a = ob ? OB_ACT[kind as ObstacleKind] : ACT[kind];
    if (!a) return false;
    const u = (age - ((dist0 - NEAR) / (FAR - NEAR)) * STAGGER) / a.dur;
    if (u <= 0 || u >= 1) return false;
    const k = Math.sin(Math.PI * u);
    this.dy = 0;
    this.sq = 1;
    this.rot = 0;
    if (a.style === 'hop') {
      this.dy = a.h * 4 * u * (1 - u);
      this.sq = 1 + 0.12 * Math.sin(u * TAU * 2) * (1 - u);
    } else if (a.style === 'fly') {
      this.dy = a.h * k;
      this.rot = Math.sin(u * 14 + ph) * 0.1 * k;
    } else if (a.style === 'wave') {
      this.dy = a.h * 4 * u * (1 - u);
      this.rot = Math.sin(u * 18 + ph) * 0.1 * k;
    } else this.rot = Math.sin(u * 16 + ph) * 0.07 * k;
    return true;
  }

  private onHonk(): void {
    const h = this.host;
    if (!h.racing) return;
    this.t0 = h.clock;
    this.w0 = h.w;
    this.road0 = h.race.road;
    const v = h.view;
    const best = this.best;
    best[0].ref = best[1].ref = null;
    const offer = (d: number, snd: string, ref: Placed | Obstacle): void => {
      // Keep the two nearest with different sounds.
      if (best[0].ref && best[0].snd === snd && d >= best[0].d) return;
      if (best[0].ref && best[0].snd === snd) {
        best[0].d = d;
        best[0].ref = ref;
        return;
      }
      if (!best[0].ref || d < best[0].d) {
        best[1].d = best[0].d;
        best[1].snd = best[0].snd;
        best[1].ref = best[0].ref;
        best[0].d = d;
        best[0].snd = snd;
        best[0].ref = ref;
      } else if (!best[1].ref || d < best[1].d) {
        if (best[1].ref && best[1].snd === snd && d >= best[1].d) return;
        best[1].d = d;
        best[1].snd = snd;
        best[1].ref = ref;
      }
    };
    for (const d of h.decor.items) {
      const dist = d.w - this.w0;
      if (dist < NEAR || dist > FAR) continue;
      const snd = ACT[d.kind]?.snd;
      if (!snd) continue;
      const x = v.projX(v.sideX(d.side, d.off) + (d.dx ?? 0), dist);
      if (x < 0 || x > v.w) continue;
      offer(dist, snd, d);
    }
    for (const o of h.race.obstacles) {
      const dist = o.roadY - this.road0;
      if (dist < NEAR || dist > FAR) continue;
      const snd = OB_ACT[o.kind]?.snd;
      if (snd) offer(dist, snd, o);
    }
    for (let i = 0; i < 2; i++) {
      const p = this.pend[i];
      if (best[i].ref) {
        p.t = ANSWER_AT[i];
        p.snd = best[i].snd;
        p.ref = best[i].ref;
      } else p.t = -1;
    }
  }

  /** A little note / heart over the answering animal. */
  private note(ref: Placed | Obstacle | null): void {
    if (!ref) return;
    const h = this.host;
    const v = h.view;
    let x: number;
    let y: number;
    let sc: number;
    if ('w' in ref) {
      const dist = ref.w - h.w;
      if (dist < 60) return;
      sc = v.scaleAt(dist);
      x = v.projX(v.sideX(ref.side, ref.off) + (ref.dx ?? 0), dist);
      y = v.projY(dist) - 150 * sc * ref.s;
    } else {
      const dist = ref.roadY - h.race.road;
      if (dist < 60) return;
      sc = v.scaleAt(dist);
      x = v.projX(h.race.obstacleX(ref), dist);
      y = v.projY(dist) - 90 * sc;
    }
    if (x < 10 || x > v.w - 10 || y < 10) return;
    h.fx.float(x, y, NOTES[this.noteN++ % NOTES.length], 1.1);
  }
}
