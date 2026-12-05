/**
 * Everything standing in the world as baked sticker sprites, far to near:
 *  - `decor` (colour-graded): roadside decor + rhythm posts, depth-sorted, fading into the haze.
 *  - `items` (not graded): stars, rainbows and obstacles on the road, on top of the decor
 *    (obstacles get a lighter night tint so they stay readable, stars glow at night).
 * Sprites live in pooled slots reused every frame; slot i is always the i-th thing drawn.
 */

import { Container, Sprite, type Texture } from 'pixi.js';
import { Biome, OB_SHADOW } from '../../config/biomes';
import { FOG_FAR, FOG_NEAR, STAR_LIFT, STAR_R, VERGE, VIEW_DIST } from '../../config/constants';
import { fromRgb, hsv } from '../../core/color';
import { clamp, fposmod, lerp, smoothstep, TAU } from '../../core/math';
import type { Race } from '../../gameplay/Race';
import type { Obstacle, Pickup } from '../../gameplay/types';
import type { Placed } from '../../world/types';
import type { FrameCtx } from '../FrameCtx';
import { discTexture, glowTexture, sparkleTexture } from '../softTextures';
import type { BakeOpts, Baked, TextureBank } from '../TextureBank';

const SHADOW_COL = 0x211a38;
const FOG_END = FOG_NEAR + (FOG_FAR - FOG_NEAR) * 0.93;

export const fogAt = (dist: number): number => smoothstep(FOG_NEAR, FOG_FAR, dist);

/** Art key of a road pickup: 'star', 'rainbow', 'st:<sticker id>' or 'pk:<power kind>'. */
export function pickupArt(it: Pickup): string {
  if (it.kind === 'star' || it.kind === 'rainbow') return it.kind;
  if (it.kind === 'sticker') return `st:${it.id ?? ''}`;
  return `pk:${it.kind}`;
}

/**
 * Things that drift sideways, back and forth across the land / water: [speed units/s, max swing].
 * Boats and ships sail, the tractor ploughs its field, balloons float about. The art faces +x.
 */
const DRIFT: Readonly<Record<string, readonly [number, number, boolean]>> = {
  boat: [60, 520, true],
  yacht: [75, 700, true],
  ship: [50, 900, true],
  tractor: [24, 160, true],
  balloon: [16, 380, false],
};
/** Closest a drifting thing may come to the road edge (keeps boats on the water). */
const DRIFT_MIN = 330;

/** Where a decor thing is right now: its off from the road edge and whether it is mirrored. */
function liveSpot(d: Placed, clock: number, out: { off: number; flip: boolean }): { off: number; flip: boolean } {
  out.off = d.off;
  out.flip = d.flip;
  const m = DRIFT[d.kind];
  if (!m || d.side === 0) return out;
  const swing = Math.min(m[1], Math.max(0, d.off - DRIFT_MIN));
  if (swing < 20) return out;
  const u = fposmod((clock * m[0]) / (4 * swing) + d.ph / TAU, 1);
  const out1 = u < 0.5;
  out.off = d.off + swing * (out1 ? 4 * u - 1 : 3 - 4 * u);
  // Sailing outward goes right on the right side and left on the left side.
  if (m[2]) out.flip = (out1 ? 1 : -1) * d.side < 0;
  return out;
}

class Slot {
  readonly root = new Container();
  readonly shadow = new Sprite(discTexture());
  readonly glow = new Sprite(glowTexture());
  readonly body = new Sprite();
  readonly part = new Sprite();
  readonly spark = new Sprite(sparkleTexture());

  constructor() {
    this.shadow.anchor.set(0.5);
    this.shadow.tint = SHADOW_COL;
    this.glow.anchor.set(0.5);
    this.glow.blendMode = 'add';
    this.spark.anchor.set(0.5);
    this.root.addChild(this.shadow, this.glow, this.body, this.part, this.spark);
  }

  reset(): void {
    this.root.visible = true;
    this.shadow.visible = this.glow.visible = this.part.visible = this.spark.visible = false;
    this.body.visible = true;
    this.body.rotation = 0;
    this.body.alpha = 1;
    this.body.tint = 0xffffff;
  }

  setBody(b: Baked, x: number, y: number, sx: number, sy: number): void {
    this.body.texture = b.tex;
    this.body.anchor.set(b.ax, b.ay);
    this.body.position.set(x, y);
    this.body.scale.set(sx, sy);
  }

  /** Same, but rotating around a point `cy` units above the ground origin. */
  setBodyRot(b: Baked, x: number, y: number, sx: number, sy: number, cy: number, rot: number): void {
    const t: Texture = b.tex;
    this.body.texture = t;
    this.body.anchor.set(b.ax, b.ay - cy / Math.max(1, t.height));
    this.body.position.set(x, y - cy * Math.abs(sy));
    this.body.scale.set(sx, sy);
    this.body.rotation = rot;
  }

  setShadow(x: number, y: number, rx: number, alpha: number): void {
    if (rx < 0.5 || alpha <= 0.005) return;
    this.shadow.visible = true;
    this.shadow.position.set(x, y);
    this.shadow.scale.set((rx * 2) / 128, (rx * 0.56) / 128);
    this.shadow.alpha = alpha;
  }
}

class Pool {
  private readonly slots: Slot[] = [];
  private used = 0;
  constructor(private readonly host: Container) {}
  begin(): void {
    this.used = 0;
  }
  next(): Slot {
    let s = this.slots[this.used];
    if (!s) {
      s = new Slot();
      this.slots.push(s);
      this.host.addChild(s.root);
    }
    this.used++;
    s.reset();
    return s;
  }
  end(): void {
    for (let i = this.used; i < this.slots.length; i++) this.slots[i].root.visible = false;
  }
}

/** Trees of a grove, back to front: [lateral shift, depth shift, scale]. */
const GROVE: readonly [number, number, number][] = [[60, 90, 1.08], [-55, 45, 0.94], [10, 0, 1.0], [-15, -55, 0.82]];

/** Trees of a grove per biome. */
const GROVE_MIX: Partial<Record<number, string[]>> = {
  [Biome.Mount]: ['pine', 'pine', 'pine', 'tree'],
  [Biome.Meadow]: ['tree', 'bush', 'tree', 'birch'],
  [Biome.Sea]: ['palm', 'palm', 'bush', 'palm'],
  [Biome.Canyon]: ['cactus', 'cactus_small', 'cactus', 'red_rock'],
  [Biome.Kingdom]: ['tree', 'topiary', 'birch', 'topiary'],
  [Biome.Candy]: ['lollipop', 'candy_cane', 'lollipop', 'gumdrops'],
};

/** Halo colour of the floating power-ups. */
const POWER_GLOW: Partial<Record<string, number>> = { shield: 0x9fe8ff, grow: 0xff9a8a };

export class ObjectsLayer {
  readonly decor = new Container();
  readonly items = new Container();
  private readonly decorPool = new Pool(this.decor);
  private readonly itemPool = new Pool(this.items);
  private readonly list: Placed[] = [];
  private readonly groves = new WeakMap<Placed, Placed[]>();
  private readonly order: (Pickup | Obstacle)[] = [];
  private readonly spot = { off: 0, flip: false };
  private readonly bakeOpt: BakeOpts = {};

  constructor(private readonly bank: TextureBank) {}

  update(f: FrameCtx, decor: readonly Placed[], race: Race | null): void {
    this.drawDecor(f, decor, race);
    this.drawItems(f, race);
  }

  // --- decor ------------------------------------------------------------------

  private drawDecor(f: FrameCtx, decor: readonly Placed[], race: Race | null): void {
    const v = f.view;
    const list = this.list;
    list.length = 0;
    const ev = race && f.racing ? race.events : null;
    const consider = (d: Placed) => {
      const dist = d.w - f.w;
      if (dist < -250 || dist > FOG_END) return;
      // Road events: no roadside decor inside a tunnel or on the rails of a crossing.
      if (ev && d.side !== 0 && ev.hidesDecor(d.w)) return;
      if (d.side !== 0 || d.dx) {
        const sc = v.scaleAt(dist) * d.s;
        const px = v.projX(v.sideX(d.side, liveSpot(d, f.clock, this.spot).off) + (d.dx ?? 0), dist);
        const m = 720 * sc;
        if (px < -m || px > v.w + m) return;
      }
      list.push(d);
    };
    for (const d of decor) {
      if (d.kind === 'grove') for (const t of this.groveTrees(d)) consider(t);
      else consider(d);
    }
    for (const d of f.posts) consider(d);
    list.sort((a, b) => b.w - a.w);

    const world = f.world;
    const night = world.night > 0.5;
    const winter = world.winter;
    this.decorPool.begin();
    for (const d of list) {
      const kind = this.decorKind(d, winter, night, world.season);
      if (!kind) continue;
      const dist = d.w - f.w;
      const fog = fogAt(dist);
      if (fog > 0.985) continue;
      const e = this.bank.entry(kind);
      if (!e) continue;
      const s = v.scaleAt(dist);
      const spot = liveSpot(d, f.clock, this.spot);
      const x = v.projX(v.sideX(d.side, spot.off) + (d.dx ?? 0), dist);
      let y = v.projY(dist);
      const sc = s * d.s;
      if (y - 700 * sc > v.h) continue;
      const o = this.bakeOpt;
      o.tint = d.tint;
      o.variant = d.variant ?? 0;
      o.night = night;
      o.frame = this.bank.frameAt(kind, f.clock, d.ph / TAU);
      const b = this.bank.get(kind, o);
      if (!b) continue;
      if (d.side !== 0 || d.dx) {
        // Exact horizontal extent of the sticker (flipped ones mirror around the origin).
        const tw = b.tex.width * sc;
        const l = spot.flip ? b.ax - 1 : -b.ax;
        if (x + (l + 1) * tw < -20 || x + l * tw > v.w + 20) continue;
      }
      const slot = this.decorPool.next();
      if (e.shadow) slot.setShadow(x, y + 2 * sc, e.shadow * sc, 0.16 * (1 - fog));
      let fx = spot.flip ? -sc : sc;
      if (kind === 'lamp') fx = d.side < 0 ? sc : -sc;
      let rot = 0;
      if (e.anim === 'float' || e.anim === 'bob') {
        y += Math.sin(f.clock * 1.7 + d.ph) * 2 * sc;
        if (e.anim === 'float') rot = Math.sin(f.clock * 1.3 + d.ph) * 0.06;
      } else if (e.anim === 'sway') rot = Math.sin(f.world.weather.sway + d.ph) * 0.05 * (1 + f.world.weather.gust * 2);
      let sy = sc;
      if (f.racing && f.honk.react(kind, false, d.w - f.honk.w0, d.ph, f.clock)) {
        y -= f.honk.dy * sc;
        sy *= f.honk.sq;
        rot += f.honk.rot;
      }
      slot.setBody(b, x, y, fx, sy);
      slot.body.rotation = rot;
      slot.body.alpha = 1 - fog;
      const part = e.parts?.[0];
      if (part) {
        const pb = this.bank.get(part.key, { tint: d.tint, night });
        if (pb) {
          slot.part.visible = true;
          slot.part.texture = pb.tex;
          slot.part.anchor.set(pb.ax, pb.ay);
          slot.part.position.set(x + part.x * fx, y + part.y * sc);
          slot.part.scale.set(fx, sc);
          slot.part.rotation = (part.spin ?? 0) * f.clock * Math.sign(fx) + d.ph;
          slot.part.alpha = 1 - fog;
        }
      }
    }
    this.decorPool.end();
  }

  private groveTrees(d: Placed): Placed[] {
    let trees = this.groves.get(d);
    if (!trees) {
      const mix = GROVE_MIX[d.biome] ?? ['pine', 'tree', 'pine', 'birch'];
      trees = [];
      GROVE.forEach(([lat, dep, sz], i) => {
        if (i === 3 && d.tint % 2 === 1) return;
        trees!.push({
          kind: mix[(d.tint + i) % mix.length], w: d.w + dep, side: d.side, off: Math.max(VERGE + 50, d.off + lat),
          s: d.s * sz, tint: d.tint + i, ph: d.ph + i, flip: (i + d.tint) % 2 === 0, biome: d.biome,
        });
      });
      this.groves.set(d, trees);
    }
    return trees;
  }

  /** Seasonal / night swaps of decor kinds. '' = hidden. */
  private decorKind(d: Placed, winter: boolean, night: boolean, season: string): string {
    const k = d.kind;
    if (winter) {
      if (k === 'flowers' || k === 'flowerbed' || k === 'mushroom') return d.tint === 0 ? 'snowman' : 'drift';
      if (k === 'umbrella') return d.tint % 2 === 0 ? 'snowman' : 'drift';
      if (k === 'butterfly' || k === 'hedgehog') return '';
    } else if (k === 'butterfly' && night) return '';
    else if (k === 'wheat' && season === 'autumn' && d.tint % 2 === 0) return 'pumpkin';
    return k;
  }

  // --- road items -------------------------------------------------------------

  /** Turbo pads and ramps lie flat on the road: no lift, bob, halo or magnet. */
  private flatPickup(f: FrameCtx, it: Pickup, gx: number, gy: number, s: number, clear: number): void {
    const key = pickupArt(it);
    const b = this.bank.get(key, { frame: this.bank.frameAt(key, f.clock, 0) });
    if (!b) return;
    const slot = this.itemPool.next();
    // Road fixtures fill most of their lane, whatever the art's own width.
    const k = Math.max(1, (f.view.laneW * 0.75) / Math.max(1, b.tex.width));
    if (it.kind === 'ramp') slot.setShadow(gx, gy + 6 * s * k, 50 * s * k, 0.18 * clear);
    slot.setBody(b, gx, gy, s * k, s * k);
    slot.body.alpha = clear;
  }

  private drawItems(f: FrameCtx, race: Race | null): void {
    this.itemPool.begin();
    if (!race || !f.racing) {
      this.itemPool.end();
      return;
    }
    const order = this.order;
    order.length = 0;
    for (const p of race.pickups) order.push(p);
    for (const o of race.obstacles) order.push(o);
    order.sort((a, b) => b.roadY - a.roadY);

    const v = f.view;
    const world = f.world;
    const gm = world.gradeMul;
    const obTint = fromRgb(lerp(1, gm[0], 0.6), lerp(1, gm[1], 0.6), lerp(1, gm[2], 0.6));
    const hx = race.heroX;
    const hy = race.carY - 40;
    for (const it of order) {
      const d = it.roadY - race.road;
      if (d > VIEW_DIST) continue;
      const s = v.scaleAt(d);
      const fog = fogAt(d);
      const clear = 1 - fog;
      if ('pull' in it) {
        const gx = v.projX(v.laneX(it.lane), d);
        const gy = v.projY(d);
        if (gy > v.h + 120) continue;
        if (it.kind === 'turbo' || it.kind === 'ramp') {
          this.flatPickup(f, it, gx, gy, s, clear);
          continue;
        }
        const bob = Math.sin(f.clock * 3 + it.roadY * 0.013) * 6;
        let px = gx;
        let py = gy + (-STAR_LIFT + bob - (it.fall ?? 0)) * s;
        const isSticker = it.kind === 'sticker';
        let sc = isSticker ? s * 1.45 : s;
        const slot = this.itemPool.next();
        if (it.pull > 0) {
          const k = it.pull * it.pull;
          px = lerp(px, hx, k);
          py = lerp(py, hy, k);
          sc = lerp(sc, 0.7, it.pull);
        } else slot.setShadow(gx, gy, 24 * s, 0.16 * clear);
        const wob = Math.sin(f.clock * 2.2 + it.lane * 1.7) * 0.14;
        const isRainbow = it.kind === 'rainbow';
        const b = this.bank.get(pickupArt(it));
        if (b) {
          slot.setBody(b, px, py, sc, sc);
          slot.body.rotation = wob;
          slot.body.alpha = clear;
        }
        // Halo: soft additive glow, stronger at night.
        slot.glow.visible = true;
        slot.glow.position.set(px, py);
        const dusk = Math.max(world.night, race.events.dark);
        const halo = STAR_R * (isRainbow ? 2.2 : isSticker ? 2.1 + 0.25 * Math.sin(f.clock * 4) : 1.6 + 0.6 * dusk) * sc;
        slot.glow.scale.set((halo * 2) / 128);
        slot.glow.tint = isRainbow ? hsv(fposmod(f.clock * 0.5, 1), 0.5, 1) : isSticker ? 0xffc83a : (POWER_GLOW[it.kind] ?? 0xffe9a0);
        slot.glow.alpha = (isRainbow ? 0.5 : isSticker ? 0.75 : 0.35 + 0.35 * dusk) * clear;
        const tw = isSticker ? 0.75 + 0.25 * Math.sin(f.clock * 7) : 0.5 + 0.5 * Math.sin(f.clock * 5 + it.roadY);
        if (tw > 0.55) {
          slot.spark.visible = true;
          // Stickers: the sparkle circles the picture.
          const ang = f.clock * 2.4;
          if (isSticker) slot.spark.position.set(px + Math.cos(ang) * STAR_R * 1.1 * sc, py + Math.sin(ang) * STAR_R * 1.1 * sc);
          else slot.spark.position.set(px + STAR_R * 0.9 * sc, py - STAR_R * 0.8 * sc);
          slot.spark.scale.set((9 * sc * tw * 2) / 64);
          slot.spark.alpha = 0.9 * clear;
        }
        continue;
      }
      // Obstacle.
      const ob = it;
      const gx = v.projX(race.obstacleX(ob), d);
      const gy = v.projY(d);
      if (gy > v.h + 120) continue;
      const slot = this.itemPool.next();
      const shadow = OB_SHADOW[ob.kind] ?? 0;
      if (shadow) slot.setShadow(gx, gy + 2 * s, shadow * s, 0.2 * clear);
      const rolling = ob.kind === 'hedgehog' && ob.mv === 'roll' && ob.go;
      const key = rolling ? 'ob:hedgeball' : `ob:${ob.kind}`;
      const frame = ob.walking ? this.bank.frameAt(key, f.clock, ob.sd) : 0;
      const variant = ob.kind === 'rock' && world.winter ? 1 : ob.kind === 'candy' ? Math.floor(ob.sd * 3) : 0;
      const b = this.bank.get(key, { variant, frame });
      if (!b) continue;
      const face = ob.face < 0 ? -1 : 1;
      if (key === 'ob:ball' || key === 'ob:hedgeball' || key === 'ob:tumbleweed') {
        const cy = 26;
        slot.setBodyRot(b, gx, gy, s, s, cy, ob.lx * 2.4 * (key === 'ob:hedgeball' ? ob.dir : 1));
      } else if (f.honk.react(ob.kind, true, ob.roadY - f.honk.road0, ob.sd * TAU, f.clock)) {
        slot.setBody(b, gx, gy - f.honk.dy * s, s * face, s * f.honk.sq);
      } else slot.setBody(b, gx, gy, s * face, s);
      slot.body.tint = obTint;
      slot.body.alpha = clamp(clear, 0, 1);
    }
    this.drawCloud(f, race);
    this.itemPool.end();
  }

  /** The star rain cloud, above the falling stars. */
  private drawCloud(f: FrameCtx, race: Race): void {
    const pt = race.patterns;
    if (!pt.cloudOn) return;
    const b = this.bank.get('pt:cloud');
    if (!b) return;
    const v = f.view;
    const s = v.scaleAt(pt.cloudD);
    const slot = this.itemPool.next();
    slot.setBody(b, v.projX(v.laneX(pt.cloudLane), pt.cloudD), v.projY(pt.cloudD) - pt.cloudH * s, s * 2.6, s * 2.6);
    slot.body.rotation = Math.sin(f.clock * 2) * 0.04;
    slot.body.alpha = 1 - fogAt(pt.cloudD) * 0.6;
  }
}
