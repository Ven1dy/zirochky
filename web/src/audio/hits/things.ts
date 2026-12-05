import { add, amp, biquad, burst, decay, drive, grains, modal, noise, osc, rr, scale, seq } from '../dsp';
import type { Mode } from '../dsp';
import type { HitGroup, HitVariant } from './types';

type K = 'rock' | 'log' | 'barrier' | 'cone' | 'blocks' | 'barrow' | 'pumpkin' | 'chest';

/** Mode set from a base pitch: ratios [ratio, gain, decay/s]. */
const modes = (f: number, set: readonly Mode[], kScale = 1): Mode[] => set.map(([r, g, k]) => [f * r, g, k * kScale] as Mode);

// Material mode sets (ratios to the base pitch).
const STONE: readonly Mode[] = [[1, 1, 45], [1.83, 0.6, 70], [3.1, 0.45, 100], [4.9, 0.3, 140]];
const WOOD_HOLLOW: readonly Mode[] = [[1, 1, 40], [2.35, 0.55, 55], [4.1, 0.35, 80], [6.3, 0.18, 110]];
const WOOD_BAR: readonly Mode[] = [[1, 1, 60], [2.76, 0.5, 90], [5.4, 0.25, 130], [8.9, 0.1, 170]];
const PLASTIC: readonly Mode[] = [[1, 1, 28], [1.6, 0.6, 38], [2.3, 0.45, 55], [3.5, 0.25, 80]];
const FRUIT: readonly Mode[] = [[1, 1, 50], [1.5, 0.35, 70], [2.2, 0.15, 100]];

/** One struck stone/wood/plastic tick at base pitch f. */
const tick = (f: number, set: readonly Mode[], dur: number, hit: number, hitF: number, kScale = 1, hitQ = 0.8): Float32Array =>
  modal(modes(f, set, kScale), dur, { hit, hitF, hitQ });

const jitter = (v: number, p = 0.06): number => v * rr(1 - p, 1 + p);

const rock: readonly HitVariant[] = [
  {
    label: 'глухий бам + кам’яні перекати',
    make: () => {
      const thud = add(tick(88, STONE, 0.18, 0.9, 1800, 0.8, 0.5), burst(0.03, 'hp', 3500, 0.7, 420));
      const clack = (f: number) => tick(f, STONE, 0.08, 0.7, 3200, 2.2);
      return seq([0, thud, 1], [0.17, clack(300), 0.5], [0.3, clack(380), 0.35], [0.4, clack(450), 0.22]);
    },
  },
  {
    label: 'сухий тріск + жорства',
    make: () => {
      const crack = add(burst(0.05, 'bp', 4200, 0.9, 260), tick(140, STONE, 0.12, 0.3, 3000, 1.5));
      const low = tick(70, STONE, 0.2, 0.2, 900, 0.7);
      const gravel = grains(0.4, [[0, 60], [0.4, 10]], () => burst(0.012, 'bp', rr(2500, 5500), 2, 500));
      return seq([0, crack, 1], [0, low, 0.9], [0.06, scale(gravel, 0.35), 1]);
    },
  },
  {
    label: 'тук-тук-тук, камінь стрибає',
    make: () => {
      const hit = (f: number, g: number, t: number): readonly [number, Float32Array, number] => [t, tick(f, STONE, 0.14, 0.8, 2800, 1.4), g];
      return seq(hit(120, 1, 0), hit(150, 0.65, 0.17), hit(185, 0.4, 0.3), hit(230, 0.25, 0.39), hit(260, 0.15, 0.45));
    },
  },
];

const log: readonly HitVariant[] = [
  {
    label: 'порожній дерев’яний бух',
    make: () => seq([0, tick(165, WOOD_HOLLOW, 0.22, 0.6, 1500, 1, 0.8), 1], [0, tick(70, [[1, 0.8, 35]], 0.15, 0, 1000), 1], [0.2, tick(210, WOOD_HOLLOW, 0.1, 0.3, 1500, 1.5), 0.3]),
  },
  {
    label: 'гулке «тук» колоди + стук',
    make: () => seq(
      [0, modal(modes(120, WOOD_HOLLOW, 0.8), 0.3, { hit: 0.5, hitF: 1200, bend: 0.94 }), 1],
      [0.16, tick(200, WOOD_HOLLOW, 0.1, 0.4, 1800, 1.5), 0.4],
    ),
  },
  {
    label: 'ксилофонний ток + дуф',
    make: () => seq(
      [0, tick(310, WOOD_BAR, 0.2, 0.7, 2500, 1.1), 0.8],
      [0, scale(decay(osc('sine', 0.15, { f: [[0, 90], [0.15, 60]] }), 22), 1), 0.9],
      [0.19, tick(380, WOOD_BAR, 0.1, 0.4, 2500, 1.5), 0.3],
    ),
  },
];

const barrier: readonly HitVariant[] = [
  {
    label: 'грюк + пластикове торохтіння',
    make: () => {
      const rattle = grains(0.45, [[0, 70], [0.2, 40], [0.45, 12]], () => tick(rr(500, 1400), WOOD_BAR, 0.05, 0.6, 3000, 2.5));
      return seq([0, tick(150, WOOD_HOLLOW, 0.12, 0.8, 2000, 1.5), 1], [0.03, scale(rattle, 0.5), 1]);
    },
  },
  {
    label: 'дерев’яні планки: клац-клац-клац',
    make: () => seq(
      [0, tick(240, WOOD_BAR, 0.12, 0.8, 2800, 1.6), 1],
      [0.08, tick(330, WOOD_BAR, 0.1, 0.7, 2800, 1.8), 0.8],
      [0.15, tick(290, WOOD_BAR, 0.1, 0.7, 2800, 1.8), 0.6],
      [0.24, tick(420, WOOD_BAR, 0.1, 0.6, 3000, 2), 0.45],
      [0.3, tick(380, WOOD_BAR, 0.08, 0.6, 3000, 2.2), 0.3],
    ),
  },
  {
    label: 'гучне падіння + брязкіт',
    make: () => {
      const clatter = grains(0.4, [[0, 90], [0.4, 15]], () => add(burst(0.02, 'bp', rr(1800, 4000), 3, 250), tick(rr(700, 1800), PLASTIC, 0.04, 0, 1, 3)));
      return seq([0, tick(110, WOOD_HOLLOW, 0.2, 0.9, 1500, 1), 1], [0.04, scale(clatter, 0.35), 1]);
    },
  },
];

const cone: readonly HitVariant[] = [
  {
    label: 'пластиковий бонк + підскоки',
    make: () => seq(
      [0, modal(modes(310, PLASTIC), 0.25, { hit: 0.4, hitF: 2200, bend: 0.93 }), 1],
      [0.2, tick(340, PLASTIC, 0.1, 0.3, 2200, 1.5), 0.4],
      [0.31, tick(380, PLASTIC, 0.08, 0.3, 2200, 1.8), 0.22],
    ),
  },
  {
    label: 'гумовий бвонг',
    make: () => {
      const b = amp(osc('sine', 0.3, { f: [[0, 420], [0.04, 300], [0.3, 250]] }), [[0, 0], [0.002, 1], [0.3, 0]]);
      const body = decay(b, 11);
      const hollow = tick(620, PLASTIC, 0.2, 0.5, 2500, 1.2);
      return seq([0, body, 1], [0, hollow, 0.5], [0.22, scale(tick(480, PLASTIC, 0.08, 0.3, 2500, 2), 1), 0.25]);
    },
  },
  {
    label: 'порожній тук-тук-тук',
    make: () => {
      const p = (f: number, g: number, t: number): readonly [number, Float32Array, number] => [t, tick(f, PLASTIC, 0.1, 0.5, 2800, 1.8), g];
      return seq(p(450, 1, 0), p(520, 0.6, 0.12), p(600, 0.4, 0.21), p(690, 0.22, 0.27));
    },
  },
];

const blocks: readonly HitVariant[] = [
  {
    label: 'яскраві тук-тук-тук',
    make: () => {
      const t = (f: number, at: number, g: number): readonly [number, Float32Array, number] => [at, tick(f, WOOD_BAR, 0.1, 0.7, 4000, 1.6), g];
      return seq(t(520, 0, 1), t(690, 0.07, 0.9), t(610, 0.15, 0.8), t(880, 0.23, 0.6), t(760, 0.31, 0.4), t(950, 0.36, 0.25));
    },
  },
  {
    label: 'каскад з піднятих кубиків',
    make: () => {
      const hits = grains(0.45, [[0, 25], [0.2, 30], [0.45, 8]], () => tick(jitter(rr(450, 1100), 0.02), WOOD_BAR, 0.08, 0.6, 4000, 1.8));
      return seq([0, tick(300, WOOD_BAR, 0.12, 0.7, 3500, 1.3), 1], [0.02, scale(hits, 0.7), 1]);
    },
  },
  {
    label: 'ксилофонне «тарам»',
    make: () => {
      const n = (f: number, at: number, g: number): readonly [number, Float32Array, number] => [at, modal([[f, 1, 30], [f * 4, 0.25, 90]], 0.2, { hit: 0.4, hitF: 3500 }), g];
      return seq(n(660, 0, 0.8), n(784, 0.08, 0.8), n(988, 0.16, 0.9), n(1320, 0.26, 1));
    },
  },
];

const barrow: readonly HitVariant[] = [
  {
    label: 'клац тачки + яблучка тук-тук',
    make: () => {
      const clunk = add(tick(180, WOOD_HOLLOW, 0.2, 0.6, 1600, 1.2), burst(0.04, 'bp', 700, 2, 120));
      const ap = (f: number, at: number, g: number): readonly [number, Float32Array, number] => [at, tick(f, FRUIT, 0.1, 0.5, 1400, 1.6), g];
      return seq([0, clunk, 1], ap(300, 0.16, 0.6), ap(360, 0.22, 0.5), ap(330, 0.3, 0.4), ap(400, 0.34, 0.35), ap(350, 0.42, 0.25), ap(420, 0.47, 0.2));
    },
  },
  {
    label: 'скрип + м’які яблучка',
    make: () => {
      const creak = amp(drive(osc('saw', 0.22, { f: [[0, 260], [0.1, 340], [0.22, 220]], jitter: 0.05 }), 2), [[0, 0], [0.03, 0.25], [0.12, 0.2], [0.22, 0]]);
      const creakF = biquad(creak, 'bp', 900, 3);
      const apples = grains(0.5, [[0, 28], [0.5, 8]], () => tick(rr(230, 430), FRUIT, 0.09, 0.4, 1200, 1.8));
      return seq([0, tick(160, WOOD_HOLLOW, 0.15, 0.6, 1500, 1.4), 0.9], [0.02, scale(creakF, 1), 1], [0.14, scale(apples, 0.6), 1]);
    },
  },
  {
    label: 'брязк відра + котяться яблука',
    make: () => {
      const metal = modal([[420, 1, 25], [1130, 0.6, 35], [2050, 0.35, 50], [3100, 0.2, 70]], 0.3, { hit: 0.4, hitF: 3000 });
      const roll = grains(0.5, [[0, 20], [0.5, 12]], () => tick(rr(200, 330), FRUIT, 0.12, 0.35, 900, 1.5));
      return seq([0, metal, 0.8], [0, tick(110, WOOD_HOLLOW, 0.15, 0.4, 1000), 0.6], [0.1, scale(roll, 0.55), 1]);
    },
  },
];

const pumpkin: readonly HitVariant[] = [
  {
    label: 'глибокий круглий БУМ',
    make: () => seq(
      [0, modal([[75, 1, 14], [130, 0.45, 22], [210, 0.2, 35]], 0.5, { hit: 0.25, hitF: 600, hitQ: 0.5, bend: 0.85 }), 1],
      [0.3, tick(95, [[1, 1, 25]], 0.2, 0.1, 500), 0.3],
    ),
  },
  {
    label: 'м’який бумс + плюсь',
    make: () => {
      const squish = amp(biquad(noise(0.15), 'lp', [[0, 900], [0.15, 300]], 1.5), [[0, 0], [0.01, 1], [0.15, 0]]);
      return seq([0, decay(osc('sine', 0.4, { f: [[0, 110], [0.4, 70]] }), 10), 1], [0, scale(squish, 0.5), 1], [0.28, tick(100, FRUIT, 0.15, 0.2, 500, 1), 0.3]);
    },
  },
  {
    label: 'гулке «бум-бум» вгору',
    make: () => seq(
      [0, modal([[90, 1, 16], [165, 0.4, 28], [260, 0.15, 40]], 0.35, { hit: 0.3, hitF: 800, hitQ: 0.5 }), 1],
      [0.26, modal([[105, 1, 18], [190, 0.3, 30]], 0.25, { hit: 0.15, hitF: 800, hitQ: 0.5 }), 0.5],
    ),
  },
];

/** Bright coin ping. */
const coin = (f: number): Float32Array => modal([[f, 1, 14], [f * 1.5, 0.4, 20], [f * 2.76, 0.3, 30], [f * 4.1, 0.15, 45]], 0.25, { hit: 0.25, hitF: 6000, hitQ: 1.5 });

const chest: readonly HitVariant[] = [
  {
    label: 'клац кришки + дзенькіт монет',
    make: () => {
      const jingle = grains(0.5, [[0, 28], [0.5, 10]], () => coin(rr(2200, 4200)));
      const sparkle = amp(osc('sine', 0.4, { f: [[0, 2600], [0.4, 5200]] }), [[0, 0], [0.05, 0.35], [0.4, 0]]);
      return seq([0, tick(200, WOOD_HOLLOW, 0.15, 0.7, 1800, 1.3), 1], [0.05, scale(jingle, 0.2), 1], [0.1, sparkle, 0.4]);
    },
  },
  {
    label: 'тук + чарівна арпеджіо',
    make: () => {
      const n = (f: number, at: number, g: number): readonly [number, Float32Array, number] => [at, coin(f), g];
      return seq([0, tick(180, WOOD_HOLLOW, 0.12, 0.6, 1600, 1.5), 0.9], n(1046, 0.08, 0.6), n(1318, 0.15, 0.6), n(1568, 0.22, 0.65), n(2093, 0.29, 0.7));
    },
  },
  {
    label: 'золотий дзвін + блиск',
    make: () => {
      const gold = modal([[1250, 1, 7], [1875, 0.6, 9], [3450, 0.4, 14], [5100, 0.2, 22]], 0.6, { hit: 0.35, hitF: 5000 });
      const shimmer = grains(0.5, [[0, 50], [0.5, 20]], () => modal([[rr(4000, 7000), 1, 60]], 0.08, { hit: 0 }));
      return seq([0, tick(150, WOOD_HOLLOW, 0.12, 0.6, 1600, 1.5), 0.8], [0.03, gold, 0.7], [0.1, scale(shimmer, 0.2), 1]);
    },
  },
];

export const THING_HITS: HitGroup<K> = { rock, log, barrier, cone, blocks, barrow, pumpkin, chest };
