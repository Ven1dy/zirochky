/**
 * Tilt steering, like a steering wheel that springs back: tilt the phone / tablet past TILT_ON degrees and
 * the hero moves ONE lane that way; level it again and it stays in that lane; tilt again for the next lane.
 * The on-screen arrows and taps keep working alongside. Handles landscape/portrait via the screen angle
 * (incl. a page drawn turned on a phone held upright, core/Orient.ts); the level pose is calibrated on
 * enable, at every race start and whenever the screen turns, and slowly follows the hands while level.
 */

import { onRotate, viewAngle } from './Orient';

/** Tilt (deg from level) that moves one lane. */
const TILT_ON = 12;
/** Back under this (deg) counts as level again: the next tilt may move another lane. */
const TILT_OFF = 6;
/** While level, the level pose follows the hands this fast (1/s), so a slowly drifting grip stays level. */
const DRIFT = 0.4;

type PermissionedEvent = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

export class Tilt {
  /** True once a deviceorientation event has actually arrived. */
  available = false;
  private on = false;
  private raw = 0;
  private neutral = 0;
  private smooth = 0;
  /** Direction already used by the current tilt (0 = level, the next tilt may steer). */
  private held: -1 | 0 | 1 = 0;
  private needCal = true;
  private angle = -1;

  constructor() {
    onRotate(() => this.calibrate());
  }

  private readonly handler = (e: DeviceOrientationEvent): void => {
    if (e.beta === null || e.gamma === null) return;
    this.available = true;
    const a = viewAngle();
    if (a !== this.angle) {
      // the screen turned: the old level pose means nothing on the new axis
      this.angle = a;
      this.needCal = true;
    }
    // Roll toward screen-right: portrait = gamma, landscape = +/-beta.
    let v: number;
    if (a === 90) v = e.beta;
    else if (a === 270) v = -e.beta;
    else if (a === 180) v = -e.gamma;
    else v = e.gamma;
    this.raw = v;
    if (this.needCal) {
      this.neutral = v;
      this.smooth = 0;
      this.needCal = false;
    }
  };

  /** iOS 13+ needs a permission prompt inside a user gesture; resolves true when tilt can be used. */
  static async requestPermission(): Promise<boolean> {
    if (typeof DeviceOrientationEvent === 'undefined') return false;
    const req = (DeviceOrientationEvent as PermissionedEvent).requestPermission;
    if (typeof req !== 'function') return true;
    try {
      return (await req.call(DeviceOrientationEvent)) === 'granted';
    } catch {
      return false;
    }
  }

  get enabled(): boolean {
    return this.on;
  }

  setEnabled(v: boolean): void {
    if (v === this.on || typeof window === 'undefined') return;
    this.on = v;
    if (v) {
      window.addEventListener('deviceorientation', this.handler);
      this.calibrate();
    } else {
      window.removeEventListener('deviceorientation', this.handler);
      this.held = 0;
    }
  }

  /** Take the current pose as neutral (next sample). */
  calibrate(): void {
    this.needCal = true;
    this.held = 0;
  }

  /** -1 / 1 once per tilt past TILT_ON (one lane that way), else 0. */
  pulse(dt: number): -1 | 0 | 1 {
    if (!this.on || this.needCal || !this.available) return 0;
    let d = this.raw - this.neutral;
    if (d > 180) d -= 360;
    else if (d < -180) d += 360;
    this.smooth += (d - this.smooth) * Math.min(1, dt * 14);
    const mag = Math.abs(this.smooth);
    if (mag < TILT_OFF) {
      this.held = 0;
      this.neutral += d * Math.min(1, dt * DRIFT);
      return 0;
    }
    if (mag < TILT_ON) return 0;
    const dir = this.smooth > 0 ? 1 : -1;
    if (this.held === dir) return 0;
    // From level, or flicked straight over to the other side: one lane that way.
    this.held = dir;
    return dir;
  }
}
