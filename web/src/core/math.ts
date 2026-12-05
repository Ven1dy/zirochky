/** Small numeric helpers shared by every module (GDScript built-ins ported 1:1). */

export const TAU = Math.PI * 2;

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v: number): number => clamp(v, 0, 1);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function smoothstep(e0: number, e1: number, x: number): number {
  if (e0 === e1) return x < e0 ? 0 : 1;
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** Frame-rate independent exponential approach: lerp(a, b, 1 - exp(-rate * dt)). */
export const damp = (a: number, b: number, rate: number, dt: number): number => lerp(a, b, 1 - Math.exp(-rate * dt));

export const moveToward = (v: number, to: number, step: number): number =>
  Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step;

/** Always-positive modulo (fposmod / posmod). */
export const fposmod = (a: number, m: number): number => ((a % m) + m) % m;

export const randf = (): number => Math.random();
export const randRange = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
export const randInt = (lo: number, hi: number): number => lo + Math.floor(Math.random() * (hi - lo + 1));
export const pickOne = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Stable pseudo-random 0..1 from an integer (same formula as the Godot version). */
export const hash = (i: number): number => fposmod(Math.sin(i * 12.9898 + 78.233) * 43758.5453, 1);

/** 1 at c, falling smoothly to 0 at distance wd. */
export const hump = (t: number, c: number, wd: number): number => 1 - smoothstep(0, wd, Math.abs(t - c));

export interface Vec2 {
  x: number;
  y: number;
}
export const v2 = (x = 0, y = 0): Vec2 => ({ x, y });
