/**
 * Logical view + perspective projection of the straight road.
 *
 * Screen space is "logical px": the 1280x720 reference fitted into the window and expanded on the
 * extra side (like Godot's canvas_items + expand), so w >= 1280 or h >= 720.
 * Road space: x is a flat x at the hero's depth (lanes LANE_W apart, the road centred on w/2),
 * d is the distance ahead of the hero in road units.
 */

import { BASE_H, BASE_W, CAR_Y, DEPTH, HORIZON, LANE_W_BY, type LaneCount } from '../config/constants';

export class View {
  /** Logical size. */
  w = BASE_W;
  h = BASE_H;
  /** Logical px -> CSS px. */
  scale = 1;
  lanes: LaneCount = 3;
  laneW = LANE_W_BY[3];
  /** Sideways camera pan (px): shifts the far end of the road toward the hero's side. */
  cam = 0;

  resize(cssW: number, cssH: number): void {
    this.scale = Math.min(cssW / BASE_W, cssH / BASE_H);
    this.w = cssW / this.scale;
    this.h = cssH / this.scale;
  }

  setLanes(n: LaneCount): void {
    this.lanes = n;
    this.laneW = LANE_W_BY[n];
  }

  get cx(): number {
    return this.w * 0.5;
  }
  get horizon(): number {
    return this.h * HORIZON;
  }
  get carY(): number {
    return this.h * CAR_Y;
  }

  /** Perspective scale at distance d ahead (1 at the hero). */
  scaleAt(d: number): number {
    return 1 / Math.max(0.02, 1 + d / DEPTH);
  }

  projY(d: number): number {
    const h = this.horizon;
    return h + (this.carY - h) * this.scaleAt(d);
  }

  projX(x: number, d: number): number {
    const s = this.scaleAt(d);
    return this.cx + (x - this.cx) * s + this.cam * (1 - s);
  }

  /** Inverse of projY: the distance whose ground is at screen height y. */
  depthAt(y: number): number {
    const k = (y - this.horizon) / (this.carY - this.horizon);
    return DEPTH * (1 / Math.max(0.0001, k) - 1);
  }

  /** Screen x where the road meets the horizon. */
  get tipX(): number {
    return this.cx + this.cam;
  }

  /** Flat x of a lane centre (fractional lanes allowed). */
  laneX(i: number): number {
    return this.cx + (i - (this.lanes - 1) * 0.5) * this.laneW;
  }

  /** Flat x of the road's outer edges (tarmac incl. kerbs). */
  get roadL(): number {
    return this.cx - this.laneW * this.lanes * 0.5 - 24;
  }
  get roadR(): number {
    return this.cx + this.laneW * this.lanes * 0.5 + 24;
  }

  /** Flat x of something `off` units out from the road edge on `side` (-1 left, 1 right, 0 = centre). */
  sideX(side: number, off: number): number {
    if (side === 0) return this.cx;
    return side < 0 ? this.roadL - off : this.roadR + off;
  }
}
