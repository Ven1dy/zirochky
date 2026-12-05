/**
 * Bakes sticker art into GPU textures on first use and caches them.
 *
 * Every (key, tint, variant, frame, season, night) combination is drawn once with the Pen into a
 * Graphics, rendered to a texture at BAKE_RES and reused by any number of sprites. A matching white
 * silhouette ("white" = true) is baked on demand for the fog overlay: tinted with the fog colour and
 * faded in with distance it makes far things dissolve into the haze.
 */

import { Graphics, Rectangle, type Renderer, type Texture } from 'pixi.js';
import { THEMES, type SeasonId } from '../config/themes';
import { drawSticker } from './art/Pen';
import type { ArtCtx, ArtEntry, ArtRegistry } from './art/types';

export const BAKE_RES = 1.5;
const PAD = 3;
/** Max baked texture side in px (safe on every WebGL2 device). */
const MAX_TEX = 4096;
const DEFAULT_INK = 3.4;

export interface Baked {
  tex: Texture;
  /** Anchor that puts the art's local origin (ground point) on the sprite position. */
  ax: number;
  ay: number;
  /** Season index it was baked for, or -1 if it looks the same all year. */
  season: number;
}

export interface BakeOpts {
  tint?: number;
  variant?: number;
  frame?: number;
  night?: boolean;
  white?: boolean;
}

export class TextureBank {
  /** key -> (packed options -> texture); numeric inner keys keep the per-sprite lookup allocation-free. */
  private readonly cache = new Map<string, Map<number, Baked>>();
  private seasonIndex = 0;

  constructor(
    private readonly renderer: Renderer,
    private readonly registry: ArtRegistry,
  ) {}

  /** Season the seasonal art is baked for (index into THEMES). Frees the old season's seasonal textures. */
  setSeason(index: number): void {
    if (index === this.seasonIndex) return;
    this.seasonIndex = index;
    for (const m of this.cache.values()) {
      for (const [id, b] of m) {
        if (b.season >= 0 && b.season !== index) {
          b.tex.destroy(true);
          m.delete(id);
        }
      }
    }
  }

  get season(): SeasonId {
    return THEMES[this.seasonIndex].id;
  }

  entry(key: string): ArtEntry | undefined {
    return this.registry[key];
  }

  has(key: string): boolean {
    return key in this.registry;
  }

  /** Frame index of an animated entry at time t (seconds), with a per-instance phase. */
  frameAt(key: string, t: number, phase = 0): number {
    const e = this.registry[key];
    const n = e?.frames ?? 1;
    if (n <= 1) return 0;
    return Math.floor(t * (e?.fps ?? 4) + phase * n) % n;
  }

  get(key: string, o: BakeOpts = {}): Baked | null {
    const e = this.registry[key];
    if (!e) return null;
    const tint = (e.tints ?? 1) > 1 ? ((o.tint ?? 0) % (e.tints ?? 1) + (e.tints ?? 1)) % (e.tints ?? 1) : 0;
    const variant = (e.variants ?? 1) > 1 ? Math.min(o.variant ?? 0, (e.variants ?? 1) - 1) : 0;
    const frame = (e.frames ?? 1) > 1 ? (o.frame ?? 0) % (e.frames ?? 1) : 0;
    const night = !!(e.night && o.night);
    const season = e.seasonal ? this.seasonIndex : 0;
    const white = !!o.white;
    const id = tint + 4096 * (variant + 256 * (frame + 256 * (season + 16 * ((night ? 1 : 0) + 2 * (white ? 1 : 0)))));
    let m = this.cache.get(key);
    if (!m) {
      m = new Map();
      this.cache.set(key, m);
    }
    let b = m.get(id);
    if (!b) {
      b = this.bake(e, { tint, variant, frame, night, season }, white);
      b.season = e.seasonal ? season : -1;
      m.set(id, b);
    }
    return b;
  }

  private bake(e: ArtEntry, o: { tint: number; variant: number; frame: number; night: boolean; season: number }, white: boolean): Baked {
    const theme = THEMES[e.seasonal ? o.season : this.seasonIndex];
    const ctx: ArtCtx = {
      tint: o.tint,
      variant: o.variant,
      frame: o.frame,
      season: theme.id,
      winter: theme.id === 'winter',
      night: o.night,
      leaf: theme.leaf,
      theme,
    };
    const g = new Graphics();
    drawSticker(g, (p) => e.draw(p, ctx), ctx, e.ink ?? DEFAULT_INK, white);
    const b = g.getLocalBounds();
    const frame = new Rectangle(Math.floor(b.x) - PAD, Math.floor(b.y) - PAD, Math.ceil(b.width) + PAD * 2, Math.ceil(b.height) + PAD * 2);
    // Huge stickers (the viaduct pieces) must stay under the GPU's texture size limit.
    const res = Math.min(BAKE_RES, MAX_TEX / Math.max(frame.width, frame.height));
    const tex = this.renderer.generateTexture({ target: g, frame, resolution: res, antialias: true });
    g.destroy();
    return { tex, ax: -frame.x / frame.width, ay: -frame.y / frame.height, season: -1 };
  }

  /** Drop everything (e.g. when the GPU context is lost). */
  clear(): void {
    for (const m of this.cache.values()) for (const b of m.values()) b.tex.destroy(true);
    this.cache.clear();
  }

  get size(): number {
    let n = 0;
    for (const m of this.cache.values()) n += m.size;
    return n;
  }
}
