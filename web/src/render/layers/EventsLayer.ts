/**
 * Road events, drawn in perspective: the tunnel (portal + hill, interior walls / ceiling / lamps,
 * bright exit) and the level crossing (rails, signal masts, barrier arms, the passing train).
 *
 *  - `under` sits in the graded back group right after the ground: rails and sleepers lie on the road.
 *  - `over` sits after the decor and before the road items: tunnel parts, masts, train, barrier arms
 *    and additive lamp glows. It is not colour-graded, so shapes run through {@link gc} (day/night
 *    grade + haze colour) by hand; the tunnel interior uses its own dark palette.
 * Shapes are written into ShapeBatch meshes (cleared every frame, no Graphics, no per-frame objects);
 * sprites live in small pools. Everything works on the flat road coordinates of View: a point at
 * lateral x (relative to the road centre), height h and depth d lands at (gx, gy).
 */

import { Container, Sprite } from 'pixi.js';
import { DEPTH, INK, VIEW_DIST } from '../../config/constants';
import { lerp, smoothstep } from '../../core/math';
import type { Crossing, Tunnel } from '../../gameplay/RoadEvents';
import { TRAIN_SC, TUNNEL_H } from '../../gameplay/RoadEvents';
import type { Race } from '../../gameplay/Race';
import type { View } from '../../world/View';
import type { WorldState } from '../../world/WorldState';
import type { FrameCtx } from '../FrameCtx';
import { glowTexture } from '../softTextures';
import { ShapeBatch } from '../ShapeBatch';
import type { TextureBank } from '../TextureBank';
import { fogAt } from './ObjectsLayer';

/** Length of one tunnel ring (depth units) and how far the interior is drawn. */
const RING = 300;
const FAR = 5200;
const RAIL_Y = 434;
const STONE = 0xd8c4a8;
const STONE_LT = 0xeadcc6;
const MORTAR = 0xa48c70;
const DARK_END = 0x0b0814;
const WALL: readonly number[] = [0x40365a, 0x4a3f64];
const CEIL: readonly number[] = [0x2f2745, 0x372d4d];
const SKIRT = 0x5f5280;
const LAMP = 0xffc766;
const ROCK: readonly number[] = [0x8f879f, 0xc4623a, 0xb5593f, 0x57a352];
const ROCK_LT: readonly number[] = [0xa9a2b8, 0xdb7d52, 0xcc6f53, 0x72bd6c];
/** Rock tufts on the hill: [along 0..1, height share]. */
const TUFTS: readonly (readonly [number, number])[] = [[0.12, 0.35], [0.38, 0.6], [0.66, 0.3], [0.88, 0.55], [0.52, 0.18]];

function mixc(a: number, b: number, t: number): number {
  const r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t;
  const g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t;
  const bl = (a & 255) * (1 - t) + (b & 255) * t;
  return ((r | 0) << 16) | ((g | 0) << 8) | (bl | 0);
}

class SpritePool {
  private readonly items: Sprite[] = [];
  private used = 0;
  constructor(private readonly host: Container, private readonly add = false) {}
  begin(): void {
    this.used = 0;
  }
  next(): Sprite {
    let s = this.items[this.used];
    if (!s) {
      s = new Sprite();
      s.anchor.set(0.5);
      if (this.add) s.blendMode = 'add';
      this.items.push(s);
      this.host.addChild(s);
    }
    this.used++;
    s.visible = true;
    s.rotation = 0;
    s.alpha = 1;
    s.tint = 0xffffff;
    return s;
  }
  end(): void {
    for (let i = this.used; i < this.items.length; i++) this.items[i].visible = false;
  }
}

export class EventsLayer {
  /** Rails on the road (graded back group). */
  readonly under = new Container();
  /** Tunnel, masts, train, arms, glows (after the decor, before the road items). */
  readonly over = new Container();

  private readonly sbU = new ShapeBatch();
  private readonly sbA = new ShapeBatch();
  private readonly sbB = new ShapeBatch();
  private readonly far = new Container();
  private readonly trainC = new Container();
  private readonly near = new Container();
  private readonly glowC = new Container();
  private readonly farPool = new SpritePool(this.far);
  private readonly trainPool = new SpritePool(this.trainC);
  private readonly nearPool = new SpritePool(this.near);
  private readonly glowPool = new SpritePool(this.glowC, true);

  // per-frame state
  private v!: View;
  private world!: WorldState;
  private clock = 0;
  private half = 0;
  private gm: readonly number[] = [1, 1, 1];
  private ga: readonly number[] = [0, 0, 0];
  private fr = 0;
  private fg = 0;
  private fb = 0;
  private tint = 0xffffff;
  private readonly P: number[] = [];
  private readonly Q: number[] = new Array<number>(8).fill(0);

  constructor(private readonly bank: TextureBank) {
    this.under.addChild(this.sbU);
    this.over.addChild(this.sbA, this.far, this.trainC, this.sbB, this.near, this.glowC);
  }

  update(f: FrameCtx, race: Race | null): void {
    this.sbU.clear();
    this.sbA.clear();
    this.sbA.alpha = 1;
    this.sbB.clear();
    this.farPool.begin();
    this.trainPool.begin();
    this.nearPool.begin();
    this.glowPool.begin();
    if (race && f.racing) {
      const ev = race.events;
      this.begin(f);
      if (ev.tunnel) this.drawTunnel(race, ev.tunnel);
      if (ev.cross) this.drawCrossing(f, race, ev.cross);
    }
    this.farPool.end();
    this.trainPool.end();
    this.nearPool.end();
    this.glowPool.end();
  }

  private begin(f: FrameCtx): void {
    const w = f.world;
    this.v = f.view;
    this.world = w;
    this.clock = f.clock;
    this.half = f.view.laneW * f.view.lanes * 0.5 + 24;
    this.gm = w.gradeMul;
    this.ga = w.gradeAdd;
    const c = w.skyBot;
    this.fr = (c >> 16) & 255;
    this.fg = (c >> 8) & 255;
    this.fb = c & 255;
    this.tint = ((lerp(1, w.gradeMul[0], 0.6) * 255) << 16) | ((lerp(1, w.gradeMul[1], 0.6) * 255) << 8) | (lerp(1, w.gradeMul[2], 0.6) * 255);
    this.tint &= 0xffffff;
  }

  // --- helpers ---------------------------------------------------------------------

  private gx(x: number, d: number): number {
    return this.v.projX(this.v.cx + x, d);
  }

  private gy(h: number, d: number): number {
    return this.v.projY(d) - h * this.v.scaleAt(d);
  }

  /** Day/night grade of the world applied by hand, then faded toward the haze colour. */
  private gc(c: number, fog = 0): number {
    const gm = this.gm;
    const ga = this.ga;
    let r = ((c >> 16) & 255) * gm[0] + ga[0] * 255;
    let g = ((c >> 8) & 255) * gm[1] + ga[1] * 255;
    let b = (c & 255) * gm[2] + ga[2] * 255;
    r = r > 255 ? 255 : r;
    g = g > 255 ? 255 : g;
    b = b > 255 ? 255 : b;
    r += (this.fr - r) * fog;
    g += (this.fg - g) * fog;
    b += (this.fb - b) * fog;
    return ((r | 0) << 16) | ((g | 0) << 8) | (b | 0);
  }

  private quad(sb: ShapeBatch, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, col: number, alpha = 1): void {
    const q = this.Q;
    q[0] = x0; q[1] = y0; q[2] = x1; q[3] = y1; q[4] = x2; q[5] = y2; q[6] = x3; q[7] = y3;
    sb.poly(q).fill(alpha < 1 ? { color: col, alpha } : col);
  }

  /** A band of the plane x = const between depths da..db and heights h0..h1. */
  private wall(sb: ShapeBatch, x: number, da: number, db: number, h0: number, h1: number, col: number, alpha = 1): void {
    const xa = this.gx(x, da);
    const xb = this.gx(x, db);
    this.quad(sb, xa, this.gy(h0, da), xa, this.gy(h1, da), xb, this.gy(h1, db), xb, this.gy(h0, db), col, alpha);
  }

  private glow(x: number, y: number, rad: number, col: number, alpha: number, sy = 1): void {
    if (alpha <= 0.01 || rad < 1) return;
    const s = this.glowPool.next();
    s.texture = glowTexture();
    s.position.set(x, y);
    s.scale.set((rad * 2) / 128, (rad * 2 * sy) / 128);
    s.tint = col;
    s.alpha = alpha;
  }

  // --- tunnel ----------------------------------------------------------------------

  private drawTunnel(race: Race, t: Tunnel): void {
    const v = this.v;
    const road = race.road;
    const dS = t.s - road;
    const dE = t.e - road;
    if (dE < -200 || dS > VIEW_DIST) return;
    const sb = this.sbA;
    const W = this.half + 60;
    const H = TUNNEL_H;
    const d0 = Math.max(dS, -200);
    const d1 = Math.min(dE, FAR);
    if (d1 <= d0) return;
    const inside = dS <= 0;
    // Fade the whole tunnel in out of the haze, like the decor (a solid haze-coloured hill with
    // ink outlines popped up at the horizon otherwise).
    if (!inside) {
      const clear = 1 - fogAt(dS);
      if (clear < 0.01) return;
      sb.alpha = clear;
    }

    if (inside) {
      // Solid ground / rock outside the walls (only seen on wide screens).
      const c = DARK_END;
      this.quad(sb, this.gx(-6000, d1), this.gy(0, d1), this.gx(-W, d1), this.gy(0, d1), this.gx(-W, d0), this.gy(0, d0), this.gx(-6000, d0), this.gy(0, d0), c);
      this.quad(sb, this.gx(W, d1), this.gy(0, d1), this.gx(6000, d1), this.gy(0, d1), this.gx(6000, d0), this.gy(0, d0), this.gx(W, d0), this.gy(0, d0), c);
    }

    const k0 = Math.max(0, Math.floor((d0 + road - t.s) / RING));
    for (let k = k0; ; k++) {
      const a = t.s + k * RING - road;
      if (a >= d1) break;
      const da = Math.max(a, d0);
      const db = Math.min(a + RING, d1);
      const mid = Math.max(0, (da + db) * 0.5);
      const fade = smoothstep(600, 4900, mid) * 0.92;
      const alt = k & 1;
      const wc = mixc(WALL[alt], DARK_END, fade);
      this.wall(sb, -W, da, db, 0, H, wc);
      this.wall(sb, W, da, db, 0, H, wc);
      // skirting board and a warm stripe along both walls
      const sk = mixc(SKIRT, DARK_END, fade);
      this.wall(sb, -W, da, db, 0, 60, sk);
      this.wall(sb, W, da, db, 0, 60, sk);
      const st = mixc(0x9a7440, DARK_END, fade);
      this.wall(sb, -W, da, db, 250, 270, st);
      this.wall(sb, W, da, db, 250, 270, st);
      // ceiling
      const cc = mixc(CEIL[alt], DARK_END, fade);
      const ya = this.gy(H, da);
      const yb = this.gy(H, db);
      this.quad(sb, this.gx(-W, da), ya, this.gx(W, da), ya, this.gx(W, db), yb, this.gx(-W, db), yb, cc);
      // the floor fades into the dark
      const fa = 0.8 * smoothstep(250, 3600, mid);
      if (fa > 0.01) {
        const gya = this.gy(0, da);
        const gyb = this.gy(0, db);
        this.quad(sb, this.gx(-W, da), gya, this.gx(W, da), gya, this.gx(W, db), gyb, this.gx(-W, db), gyb, DARK_END, fa);
      }
      // lamps every other ring, alternating sides
      if (alt === 0 && a + RING * 0.5 > -150 && a + RING * 0.5 < FAR && a >= d0 - RING) {
        const m = a + RING * 0.5;
        const side = (k >> 1) & 1 ? 1 : -1;
        const s = v.scaleAt(m);
        const lf = 1 - smoothstep(600, 4600, m);
        const lx = this.gx(side * (W - 22), m);
        const ly = this.gy(H - 80, m);
        sb.roundRect(lx - 22 * s, ly - 8 * s, 44 * s, 16 * s, 6 * s).fill(mixc(0xffe9b0, DARK_END, 1 - lf));
        this.glow(lx, ly, 230 * s, LAMP, 0.5 * lf);
        const poolX = this.gx(side * W * 0.35, m);
        const poolY = this.gy(0, m);
        const pw = 360 * s;
        this.glow(poolX, poolY, pw, LAMP, 0.38 * lf, (v.carY - v.horizon) * s * 0.9 * 380 / (DEPTH * 360));
      }
    }

    // far end: bright exit opening, or the dark continues
    const exitVisible = dE <= FAR;
    const ox0 = this.gx(-W, d1);
    const ox1 = this.gx(W, d1);
    const oy0 = this.gy(H, d1);
    const oy1 = this.gy(0, d1);
    if (exitVisible) {
      const light = mixc(this.world.skyBot, 0xffffff, 0.5);
      this.quad(sb, ox0, oy0, ox1, oy0, ox1, oy1, ox0, oy1, light, 0.72);
      const s = v.scaleAt(d1);
      this.glow((ox0 + ox1) * 0.5, (oy0 + oy1) * 0.5, Math.max(W, H) * s * 1.5, 0xfff3c8, 0.5 * (1 - smoothstep(0, 400, -d1)));
      if (dE > -200) this.frame(d1, W, H, 0.25);
    } else this.quad(sb, ox0, oy0, ox1, oy0, ox1, oy1, ox0, oy1, DARK_END);

    // entrance: portal + hill
    if (dS > -250) this.facade(t, dS, W, H);
  }

  /** Stone jambs and lintel around the opening at depth d (the exit seen from inside). */
  private frame(d: number, W: number, H: number, shade: number): void {
    const sb = this.sbA;
    const s = this.v.scaleAt(d);
    const J = 70;
    const LH = 100;
    const c = mixc(STONE, DARK_END, shade);
    const ink = Math.max(1.2, 4 * s);
    const y0 = this.v.projY(d);
    const xl = this.gx(-W - J, d);
    const xl2 = this.gx(-W, d);
    const xr1 = this.gx(W, d);
    const xr2 = this.gx(W + J, d);
    sb.rect(xl, y0 - H * s, xl2 - xl, H * s).fill(c).stroke({ width: ink, color: INK });
    sb.rect(xr1, y0 - H * s, xr2 - xr1, H * s).fill(c).stroke({ width: ink, color: INK });
    sb.rect(xl, y0 - (H + LH) * s, xr2 - xl, LH * s).fill(c).stroke({ width: ink, color: INK });
  }

  /** The portal: rock hill with the arch, brick courses, a keystone with a star and two lamps. */
  private facade(t: Tunnel, d: number, W: number, H: number): void {
    const v = this.v;
    const sb = this.sbA;
    const s = v.scaleAt(d);
    const fog = fogAt(d);
    const y0 = v.projY(d);
    const XF = 1800;
    const J = 70;
    const LH = 100;
    const style = t.style;
    const rock = this.gc(ROCK[style], fog);
    const rockLt = this.gc(ROCK_LT[style], fog);
    const stone = this.gc(STONE, fog);
    const stoneLt = this.gc(STONE_LT, fog);
    const mortar = this.gc(MORTAR, fog);
    const ink = Math.max(1.2, 4 * s);
    const top = (x: number): number => {
      const u = x / XF;
      return 60 + (H + 360) * (1 - u * u);
    };
    const xi = W + J;

    // hill pieces: left, right (down to the ground) and above the lintel
    this.hill(-XF, -xi, 0, d, y0, s, top, rock);
    this.hill(xi, XF, 0, d, y0, s, top, rock);
    this.hill(-xi, xi, H + LH, d, y0, s, top, rock);
    // darker ground band and rock tufts
    const shade = this.gc(0x2a2140, fog);
    for (let side = -1; side <= 1; side += 2) {
      const xa = this.gx(side < 0 ? -XF : xi, d);
      const xb = this.gx(side < 0 ? -xi : XF, d);
      sb.rect(xa, y0 - 36 * s, xb - xa, 36 * s).fill({ color: shade, alpha: 0.22 });
      for (let i = 0; i < TUFTS.length; i++) {
        const tf = TUFTS[i];
        const x = side < 0 ? -XF + (XF - xi) * tf[0] : xi + (XF - xi) * tf[0];
        const hh = top(x) * tf[1];
        sb.ellipse(this.gx(x, d), y0 - hh * s, (46 + i * 9) * s, (28 + i * 4) * s).fill(i % 2 === 0 ? rockLt : rock);
      }
    }
    // outline of the hill silhouette
    this.hillOutline(-XF, XF, d, y0, s, top, ink);

    // stone frame
    const jl = this.gx(-W - J, d);
    const jlr = this.gx(-W, d);
    const jr = this.gx(W, d);
    const jrr = this.gx(W + J, d);
    const yTop = y0 - H * s;
    sb.rect(jl, yTop, jlr - jl, H * s).fill(stone).stroke({ width: ink, color: INK });
    sb.rect(jr, yTop, jrr - jr, H * s).fill(stone).stroke({ width: ink, color: INK });
    sb.rect(jl, y0 - (H + LH) * s, jrr - jl, LH * s).fill(stone).stroke({ width: ink, color: INK });
    // brick courses and arch stones
    const ml = Math.max(1, 2.5 * s);
    for (let h = 60; h < H; h += 60) {
      sb.rect(jl, y0 - h * s, jlr - jl, ml).fill(mortar);
      sb.rect(jr, y0 - h * s, jrr - jr, ml).fill(mortar);
    }
    for (let x = -W - J + 60; x < W + J - 30; x += 70) {
      if (Math.abs(x) < 50) continue;
      sb.rect(this.gx(x, d), y0 - (H + LH) * s, ml, LH * s).fill(mortar);
    }
    // keystone with a golden star
    const kx0 = this.gx(-48, d);
    const kx1 = this.gx(48, d);
    sb.rect(kx0, y0 - (H + LH + 26) * s, kx1 - kx0, (LH + 52) * s).fill(stoneLt).stroke({ width: ink, color: INK });
    const cx = (kx0 + kx1) * 0.5;
    const cy = y0 - (H + LH * 0.5) * s;
    const P = this.P;
    P.length = 0;
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = (i & 1 ? 15 : 36) * s;
      P.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    sb.poly(P).fill(this.gc(0xffc928, fog)).stroke({ width: Math.max(1, 2.6 * s), color: INK });
    // lamps on the jambs
    for (let side = -1; side <= 1; side += 2) {
      const lx = this.gx(side * (W + J * 0.5), d);
      const ly = y0 - (H - 40) * s;
      sb.circle(lx, ly, 13 * s).fill(0xffe9b0).stroke({ width: Math.max(1, 2.4 * s), color: INK });
      this.glow(lx, ly, 120 * s, LAMP, 0.55 * (1 - fog));
    }
  }

  /** Region between y = bottom height and the hill profile, from x = xa to xb (a convex polygon). */
  private hill(xa: number, xb: number, bottom: number, d: number, y0: number, s: number, top: (x: number) => number, col: number): void {
    const P = this.P;
    P.length = 0;
    P.push(this.gx(xa, d), y0 - bottom * s, this.gx(xb, d), y0 - bottom * s);
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const x = xb + ((xa - xb) * i) / n;
      P.push(this.gx(x, d), y0 - Math.max(top(x), bottom + 2) * s);
    }
    this.sbA.poly(P).fill(col);
  }

  private hillOutline(xa: number, xb: number, d: number, y0: number, s: number, top: (x: number) => number, ink: number): void {
    const P = this.P;
    P.length = 0;
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const x = xa + ((xb - xa) * i) / n;
      P.push(this.gx(x, d), y0 - top(x) * s);
    }
    this.sbA.poly(P, false).stroke({ width: ink, color: INK });
  }

  // --- level crossing --------------------------------------------------------------

  private drawCrossing(f: FrameCtx, race: Race, c: Crossing): void {
    const v = this.v;
    const road = race.road;
    const dC = c.x - road;
    if (c.state === 4 && dC < -400) return;
    if (dC < -450 || dC > VIEW_DIST - 300) return;
    const s = v.scaleAt(dC);
    const fog = fogAt(dC);
    const clear = 1 - fog;
    const half = this.half;
    const lit = c.state >= 1 && c.state <= 3;
    const blink = Math.floor(this.clock * 2.6) & 1;
    const frame = lit ? 1 + blink : 0;

    this.drawRails(dC, half, s);

    // warning sign ahead of the crossing, on the left verge
    const dW = dC - 950;
    if (dW > -150) {
      const b = this.bank.get('ev:warn');
      if (b) {
        const sw = v.scaleAt(dW);
        const sp = this.nearPool.next();
        sp.texture = b.tex;
        sp.anchor.set(b.ax, b.ay);
        sp.position.set(this.gx(-(half + 120), dW), v.projY(dW));
        sp.scale.set(sw);
        sp.tint = this.tint;
        sp.alpha = 1 - fogAt(dW);
      }
    }

    // far masts (behind the train), near masts (in front of it)
    const dFar = dC + 90;
    const dNear = dC - 90;
    for (let side = -1; side <= 1; side += 2) {
      this.mast(this.farPool, side * (half + 80), dFar, frame, clear);
      this.mast(this.nearPool, side * (half + 80), dNear, frame, clear);
    }

    // the train
    if (c.state === 2 && c.t < c.tClear) this.drawTrain(f, race, c, dC, s, clear);

    // barrier arms (near side)
    if (c.arm > 0.001 || lit) this.arms(c, dNear, half, fog, blink === 1 && lit);
  }

  private mast(pool: SpritePool, x: number, d: number, frame: number, clear: number): void {
    const b = this.bank.get('ev:signal', { frame });
    if (!b) return;
    const s = this.v.scaleAt(d);
    const sp = pool.next();
    sp.texture = b.tex;
    sp.anchor.set(b.ax, b.ay);
    sp.position.set(this.gx(x, d), this.v.projY(d));
    sp.scale.set(s);
    sp.tint = this.tint;
    sp.alpha = clear;
  }

  /** Gravel bed, sleepers and two rails across the whole view at the crossing line. */
  private drawRails(dC: number, half: number, s: number): void {
    const v = this.v;
    const sb = this.sbU;
    const R = (v.w * 0.5 + Math.abs(v.cam)) / s + 300;
    const da = dC - 52;
    const db = dC + 52;
    this.quad(sb, this.gx(-R, da), this.gy(0, da), this.gx(R, da), this.gy(0, da), this.gx(R, db), this.gy(0, db), this.gx(-R, db), this.gy(0, db), 0x8c8478);
    // planks over the road
    this.quad(sb, this.gx(-half, da), this.gy(0, da), this.gx(half, da), this.gy(0, da), this.gx(half, db), this.gy(0, db), this.gx(-half, db), this.gy(0, db), 0x6a5646);
    // sleepers (spaced at least ~22 px apart on screen)
    const st = Math.max(70, 22 / s);
    const sa = dC - 44;
    const sc = dC + 44;
    const ya = this.gy(0, sa);
    const yc = this.gy(0, sc);
    const w2 = Math.max(1, 12 * s);
    const first = Math.ceil(-R / st) * st;
    for (let x = first; x < R; x += st) {
      const px = this.gx(x, dC);
      this.quad(sb, px - w2, ya, px + w2, ya, px + w2 * 1.25, yc, px - w2 * 1.25, yc, 0x5a3f2c);
    }
    // rails
    for (let i = -1; i <= 1; i += 2) {
      const dr = dC + i * 26;
      const y1 = this.gy(0, dr);
      const y2 = this.gy(10, dr);
      this.quad(sb, this.gx(-R, dr), y2, this.gx(R, dr), y2, this.gx(R, dr), y1, this.gx(-R, dr), y1, 0xcfd5df);
      this.quad(sb, this.gx(-R, dr), y1, this.gx(R, dr), y1, this.gx(R, dr), y1 + Math.max(1, 3 * s), this.gx(-R, dr), y1 + Math.max(1, 3 * s), 0x3b3548, 0.5);
    }
  }

  private drawTrain(f: FrameCtx, race: Race, c: Crossing, dC: number, s: number, clear: number): void {
    const v = this.v;
    const sc = s * TRAIN_SC;
    const xl = race.events.trainX(c);
    const gy0 = v.projY(dC);
    const night = this.world.night > 0.5;
    const flip = c.dir > 0 ? 1 : -1;
    for (let i = 0; i < c.keys.length; i++) {
      const key = c.keys[i];
      const xi = xl - c.dir * c.offs[i] * TRAIN_SC;
      const px = this.gx(xi, dC);
      if (px < -300 * sc || px > v.w + 300 * sc) continue;
      const frameIdx = this.bank.frameAt(key, f.clock, i * 0.13);
      const b = this.bank.get(key, { tint: c.tints[i], frame: frameIdx, night });
      if (!b) continue;
      const sp = this.trainPool.next();
      sp.texture = b.tex;
      sp.anchor.set(b.ax, b.ay);
      sp.position.set(px, gy0 + RAIL_Y * sc);
      sp.scale.set(sc * flip, sc);
      sp.tint = this.tint;
      sp.alpha = clear;
    }
  }

  /** Both barrier arms (striped, hinged on the masts) and their blinking tip lights. */
  private arms(c: Crossing, d: number, half: number, fog: number, blinkOn: boolean): void {
    const sb = this.sbB;
    const piv = half + 62;
    const len = piv - 26;
    const ang = (1 - c.arm) * 1.35;
    const ux = Math.cos(ang);
    const uh = Math.sin(ang);
    const th = 11;
    const red = this.gc(0xe8473a, fog);
    const white = this.gc(0xfffaf0, fog);
    const N = 8;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < N; i++) {
        const t0 = (len * i) / N;
        const t1 = (len * (i + 1)) / N;
        // points along the arm, measured from the mast toward the road centre
        const ax = side * (piv - ux * t0);
        const ah = 96 + uh * t0;
        const bx = side * (piv - ux * t1);
        const bh = 96 + uh * t1;
        // thickness is perpendicular to the arm in the (x, h) plane
        const nx = side * uh * th;
        const nh = ux * th;
        this.quad(
          sb,
          this.gx(ax - nx, d), this.gy(ah - nh, d), this.gx(bx - nx, d), this.gy(bh - nh, d),
          this.gx(bx + nx, d), this.gy(bh + nh, d), this.gx(ax + nx, d), this.gy(ah + nh, d),
          i % 2 === 0 ? red : white,
        );
      }
      const tx = this.gx(side * (piv - ux * len), d);
      const ty = this.gy(96 + uh * len, d);
      const s = this.v.scaleAt(d);
      sb.circle(tx, ty, 9 * s).fill(blinkOn ? 0xff3b3b : 0x7a2030);
      if (blinkOn) this.glow(tx, ty, 60 * s, 0xff4040, 0.7 * (1 - fog));
    }
  }
}
