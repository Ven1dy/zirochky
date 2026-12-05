/**
 * The sticker pen. An art function is run twice: first in the INK pass, where every opaque shape is
 * drawn inflated by the outline width in the ink colour, then in the COLOUR pass, where it is drawn
 * normally. Overlapping shapes therefore share one clean outer outline, like a sticker.
 *
 * Rules (same as the Godot helpers these mirror):
 *  - Shapes with alpha <= 0.85 are never outlined (highlights, glass glints, shading).
 *  - `dot`, `oval`, `fill`, `stroke`, `glow` are decoration: drawn only in the colour pass.
 *  - Use `p.inkPass` to skip expensive decoration early (`if (p.inkPass) return;` at the point
 *    where only decoration is left, exactly like `if ink: return` in the Godot code).
 *
 * Godot -> Pen cheat sheet:
 *   _c(p, r, col)            -> p.c(x, y, r, col, a)
 *   _ell(c, rx, ry, col)     -> p.ell(x, y, rx, ry, col, a)
 *   _poly(pts, col)          -> p.poly([x0, y0, x1, y1, ...], col, a)
 *   _rect(Rect2(x,y,w,h))    -> p.rect(x, y, w, h, col, a)
 *   _rrect(Rect2, rad, col)  -> p.rrect(x, y, w, h, rad, col, a)
 *   _line(a, b, col, w)      -> p.line(ax, ay, bx, by, col, w, a)
 *   _cap(a, b, r, col)       -> p.cap(ax, ay, bx, by, r, col, a)
 *   _arc(c, r, a0, a1, col, w) -> p.arc(cx, cy, r, a0, a1, col, w, a)
 *   _dot / _oval / _fill / draw_line / draw_polyline -> p.dot / p.oval / p.fill / p.stroke
 *   _star_pts(r, inner, off) + _poly -> p.star(x, y, r, inner, col)
 *   _eyes / _smile / _blush / _snowtop / _win -> same-named helpers below
 *   _leaf(i) -> c.leaf[i];  _tc("water") -> c.theme.water;  _season() == "snow" -> c.winter
 *   _g(col) -> just col (day/night grading and fog are applied by the renderer)
 *   Color("#rrggbb") -> 0xrrggbb;  Color(1, 1, 1, 0.3) -> (0xffffff, alpha 0.3)
 *   clock / anim based motion -> use c.frame (bake a few frames) or ArtEntry.anim / parts.
 */

import type { Graphics } from 'pixi.js';
import { INK } from '../../config/constants';
import { hash, TAU } from '../../core/math';
import type { ArtCtx } from './types';

export const EYE = 0x2a2140;
export const GLASS = 0xa9e4ff;
export const TIRE = 0x3b3548;
export const SKIN = 0xf7cfa6;
export const SNOW = 0xfbfdff;
export const WOOD = 0x9b6a43;

export interface Pen {
  /** True while the outline pass runs. */
  readonly inkPass: boolean;
  readonly ctx: ArtCtx;

  // --- outlined shapes -------------------------------------------------------
  c(x: number, y: number, r: number, color: number, alpha?: number): void;
  ell(x: number, y: number, rx: number, ry: number, color: number, alpha?: number): void;
  /** Flat list of coordinates: [x0, y0, x1, y1, ...]. Any simple polygon (convex or not). */
  poly(pts: readonly number[], color: number, alpha?: number): void;
  rect(x: number, y: number, w: number, h: number, color: number, alpha?: number): void;
  rrect(x: number, y: number, w: number, h: number, rad: number, color: number, alpha?: number): void;
  /** Straight line of width w with round ends. */
  line(ax: number, ay: number, bx: number, by: number, color: number, w: number, alpha?: number): void;
  /** Capsule of radius r from a to b (a fat round-ended line). */
  cap(ax: number, ay: number, bx: number, by: number, r: number, color: number, alpha?: number): void;
  /** Arc stroke (angles in radians, 0 = +x, PI/2 = down). */
  arc(cx: number, cy: number, r: number, a0: number, a1: number, color: number, w: number, alpha?: number): void;
  /** n-pointed star, first point straight up; inner = inner radius as a share of r. */
  star(x: number, y: number, r: number, inner: number, color: number, alpha?: number, points?: number): void;

  // --- decoration (colour pass only, never outlined) ---------------------------
  dot(x: number, y: number, r: number, color: number, alpha?: number): void;
  oval(x: number, y: number, rx: number, ry: number, color: number, alpha?: number): void;
  fill(pts: readonly number[], color: number, alpha?: number): void;
  /** Polyline (open unless closed = true). */
  stroke(pts: readonly number[], color: number, w: number, alpha?: number, closed?: boolean): void;
  /** Soft round glow (concentric translucent discs), e.g. lit windows, lamps. */
  glow(x: number, y: number, r: number, color: number, alpha?: number): void;

  // --- character / building helpers -------------------------------------------
  /** Two cartoon eyes at height y, `gap` from the centre, radius r. */
  eyes(y: number, gap: number, r: number, x?: number): void;
  smile(x: number, y: number, r: number, w: number): void;
  blush(y: number, gap: number, r: number, x?: number): void;
  /** Snow cap on a round crown centred at (x, y) of radius r (colour pass only). */
  snowtop(x: number, y: number, r: number): void;
  /** A window; `seed` decides whether it is lit at night (some stay dark). */
  win(x: number, y: number, w: number, h: number, rad: number, seed: number): void;
  /** How lit a window with this seed is in the current variant (0 or 1). */
  lit(seed: number): number;
}

/** Pen drawing into a Pixi Graphics. `white` = silhouette mode (everything white, alpha kept), used for fog. */
export class GraphicsPen implements Pen {
  inkPass = false;

  constructor(
    private readonly g: Graphics,
    readonly ctx: ArtCtx,
    private readonly inkW: number,
    private readonly white = false,
  ) {}

  private col(c: number): number {
    return this.white ? 0xffffff : c;
  }
  private get inkCol(): number {
    return this.white ? 0xffffff : INK;
  }

  c(x: number, y: number, r: number, color: number, alpha = 1): void {
    if (r <= 0) return;
    if (this.inkPass) {
      if (alpha > 0.85) this.g.circle(x, y, r + this.inkW).fill(this.inkCol);
      return;
    }
    this.g.circle(x, y, r).fill({ color: this.col(color), alpha });
  }

  ell(x: number, y: number, rx: number, ry: number, color: number, alpha = 1): void {
    if (rx <= 0 || ry <= 0) return;
    if (this.inkPass) {
      if (alpha > 0.85) this.g.ellipse(x, y, rx + this.inkW, ry + this.inkW).fill(this.inkCol);
      return;
    }
    this.g.ellipse(x, y, rx, ry).fill({ color: this.col(color), alpha });
  }

  poly(pts: readonly number[], color: number, alpha = 1): void {
    if (pts.length < 6) return;
    if (this.inkPass) {
      if (alpha > 0.85)
        this.g
          .poly(pts as number[], true)
          .fill(this.inkCol)
          .stroke({ width: this.inkW * 2, color: this.inkCol, join: 'round' });
      return;
    }
    this.g.poly(pts as number[], true).fill({ color: this.col(color), alpha });
  }

  rect(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    if (this.inkPass) {
      if (alpha > 0.85) this.g.rect(x - this.inkW, y - this.inkW, w + this.inkW * 2, h + this.inkW * 2).fill(this.inkCol);
      return;
    }
    this.g.rect(x, y, w, h).fill({ color: this.col(color), alpha });
  }

  rrect(x: number, y: number, w: number, h: number, rad: number, color: number, alpha = 1): void {
    const r = Math.max(0, Math.min(rad, Math.min(w, h) * 0.5));
    if (this.inkPass) {
      if (alpha > 0.85)
        this.g.roundRect(x - this.inkW, y - this.inkW, w + this.inkW * 2, h + this.inkW * 2, r + this.inkW).fill(this.inkCol);
      return;
    }
    this.g.roundRect(x, y, w, h, r).fill({ color: this.col(color), alpha });
  }

  line(ax: number, ay: number, bx: number, by: number, color: number, w: number, alpha = 1): void {
    if (this.inkPass) {
      if (alpha > 0.85)
        this.g.moveTo(ax, ay).lineTo(bx, by).stroke({ width: w + this.inkW * 2, color: this.inkCol, cap: 'round' });
      return;
    }
    this.g.moveTo(ax, ay).lineTo(bx, by).stroke({ width: w, color: this.col(color), alpha, cap: 'round' });
  }

  cap(ax: number, ay: number, bx: number, by: number, r: number, color: number, alpha = 1): void {
    const rr = this.inkPass ? r + this.inkW : r;
    if (this.inkPass && alpha <= 0.85) return;
    const c = this.inkPass ? this.inkCol : this.col(color);
    const a = this.inkPass ? 1 : alpha;
    if (Math.hypot(bx - ax, by - ay) < 0.5) {
      this.g.circle(ax, ay, rr).fill({ color: c, alpha: a });
      return;
    }
    this.g.moveTo(ax, ay).lineTo(bx, by).stroke({ width: rr * 2, color: c, alpha: a, cap: 'round' });
  }

  arc(cx: number, cy: number, r: number, a0: number, a1: number, color: number, w: number, alpha = 1): void {
    if (this.inkPass && alpha <= 0.85) return;
    const width = this.inkPass ? w + this.inkW * 2 : w;
    const c = this.inkPass ? this.inkCol : this.col(color);
    this.g
      .moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r)
      .arc(cx, cy, r, a0, a1)
      .stroke({ width, color: c, alpha: this.inkPass ? 1 : alpha, cap: 'round' });
  }

  star(x: number, y: number, r: number, inner: number, color: number, alpha = 1, points = 5): void {
    const pts: number[] = [];
    for (let i = 0; i < points * 2; i++) {
      const a = (i * Math.PI) / points - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * inner;
      pts.push(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    this.poly(pts, color, alpha);
  }

  dot(x: number, y: number, r: number, color: number, alpha = 1): void {
    if (this.inkPass || r <= 0) return;
    this.g.circle(x, y, r).fill({ color: this.col(color), alpha });
  }

  oval(x: number, y: number, rx: number, ry: number, color: number, alpha = 1): void {
    if (this.inkPass || rx <= 0 || ry <= 0) return;
    this.g.ellipse(x, y, rx, ry).fill({ color: this.col(color), alpha });
  }

  fill(pts: readonly number[], color: number, alpha = 1): void {
    if (this.inkPass || pts.length < 6) return;
    this.g.poly(pts as number[], true).fill({ color: this.col(color), alpha });
  }

  stroke(pts: readonly number[], color: number, w: number, alpha = 1, closed = false): void {
    if (this.inkPass || pts.length < 4) return;
    this.g.poly(pts as number[], closed).stroke({ width: w, color: this.col(color), alpha, cap: 'round', join: 'round' });
  }

  glow(x: number, y: number, r: number, color: number, alpha = 0.4): void {
    if (this.inkPass || r <= 0) return;
    const steps = 6;
    for (let i = steps; i >= 1; i--) {
      this.g.circle(x, y, (r * i) / steps).fill({ color: this.col(color), alpha: alpha / steps });
    }
  }

  eyes(y: number, gap: number, r: number, x = 0): void {
    for (const sx of [-1, 1]) {
      const px = x + gap * sx;
      this.c(px, y, r, 0xffffff);
      this.c(px, y + r * 0.12, r * 0.7, EYE);
      this.c(px - r * 0.24, y - r * 0.14, r * 0.3, 0xffffff);
      this.c(px + r * 0.22, y + r * 0.34, r * 0.13, 0xffffff, 0.8);
    }
  }

  smile(x: number, y: number, r: number, w: number): void {
    this.arc(x, y, r, 0.35, Math.PI - 0.35, EYE, w, 0.84);
  }

  blush(y: number, gap: number, r: number, x = 0): void {
    this.c(x - gap, y, r, 0xff7389, 0.42);
    this.c(x + gap, y, r, 0xff7389, 0.42);
  }

  snowtop(x: number, y: number, r: number): void {
    this.oval(x, y - r * 0.45, r * 0.82, r * 0.48, SNOW);
  }

  lit(seed: number): number {
    if (!this.ctx.night) return 0;
    if (seed < 0) return 1;
    if (((seed % 7) + 7) % 7 === 0) return 0;
    return hash(seed) < 0.82 ? 1 : 0;
  }

  win(x: number, y: number, w: number, h: number, rad: number, seed: number): void {
    if (this.inkPass) {
      this.g.roundRect(x - this.inkW, y - this.inkW, w + this.inkW * 2, h + this.inkW * 2, rad + this.inkW).fill(this.inkCol);
      return;
    }
    const on = this.lit(seed);
    if (on > 0) this.glow(x + w / 2, y + h / 2, Math.max(w, h) * 1.1, 0xffcc59, 0.5);
    this.g.roundRect(x, y, w, h, rad).fill(this.col(on > 0 ? 0xffd668 : GLASS));
    if (on === 0) {
      const lx = x + w * 0.3;
      this.g
        .moveTo(lx, y + 2)
        .lineTo(lx, y + h - 2)
        .stroke({ width: Math.max(1.5, w * 0.12), color: 0xffffff, alpha: 0.6 });
    }
  }
}

/** Runs an art function into a Graphics as a sticker: ink pass, then colour pass. */
export function drawSticker(g: Graphics, fn: (p: Pen) => void, ctx: ArtCtx, inkW: number, white = false): void {
  const pen = new GraphicsPen(g, ctx, inkW, white);
  if (inkW > 0.01) {
    pen.inkPass = true;
    fn(pen);
    pen.inkPass = false;
  }
  fn(pen);
}

/** Points of an ellipse / arc as a flat list (handy for blobby polygons). */
export function arcPts(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number, rAlt = 1): number[] {
  const pts: number[] = [];
  const full = a1 - a0 >= TAU - 0.01;
  for (let i = 0; i < n; i++) {
    const a = full ? a0 + (TAU * i) / n : a0 + ((a1 - a0) * i) / (n - 1);
    const k = i % 2 === 0 ? 1 : rAlt;
    pts.push(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k);
  }
  return pts;
}
