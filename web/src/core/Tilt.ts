/**
 * Tilt steering: dip the right or left edge of the phone / tablet past TILT_ON degrees and the hero moves one
 * lane that way. Keep it tilted and it goes on moving a lane every REPEAT seconds; level the phone in time to
 * stay in the lane you want. The on-screen arrows and taps keep working alongside.
 *
 * The tilt is measured from gravity, not from the raw Euler angles: beta / gamma jump by 180° when a phone in
 * landscape is held near upright (gimbal lock), which used to fire a lane the wrong way or none at all. The
 * roll is the angle of the screen's left-right axis to the horizon, so "level" is simply both edges at the
 * same height, whatever the grip (flat on the knees or upright like a wheel), and there is nothing to
 * calibrate: a phone tilted at the moment of a race start or a screen turn no longer shifts the zero.
 * Landscape / portrait come from the screen angle (incl. a page drawn turned on a phone held upright,
 * core/Orient.ts).
 */

import { onRotate, viewAngle } from './Orient';

/** Tilt (deg from level) that moves one lane. */
const TILT_ON = 12;
/** Back under this (deg) counts as level again. */
const TILT_OFF = 6;
/** Held past TILT_ON: the first extra lane after this long (s)... */
const FIRST_REPEAT = 0.55;
/** ...then one more lane every this long (s). */
const REPEAT = 0.45;
/** Just after levelling, a swing past level to the other side (the hands springing back) is not a turn (s). */
const SPRING_BACK = 0.12;
const DEG = Math.PI / 180;

type PermissionedEvent = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

export class Tilt {
  /** True once a deviceorientation event has actually arrived. */
  available = false;
  /** The last non-zero pulse() was a repeat of a held tilt (not a fresh one). */
  repeated = false;
  private on = false;
  /** Roll toward screen-right, deg (-90..90). */
  private roll = 0;
  private smooth = 0;
  /** Side the phone is tilted to right now (0 = level). */
  private held: -1 | 0 | 1 = 0;
  /** Seconds to the next repeat lane while held. */
  private repeatT = Infinity;
  /** Side of the tilt just levelled, and how long the spring-back guard still holds. */
  private lastDir: -1 | 0 | 1 = 0;
  private guard = 0;
  /** Take the current pose as it is on the next pulse: a tilt already held must be levelled before it steers. */
  private snap = true;
  private angle = -1;

  constructor() {
    onRotate(() => this.reset());
  }

  private readonly handler = (e: DeviceOrientationEvent): void => {
    if (e.beta === null || e.gamma === null) return;
    this.available = true;
    const a = viewAngle();
    if (a !== this.angle) {
      // the screen turned: a new left-right axis
      this.angle = a;
      this.snap = true;
    }
    // "Up" in the device's own axes (x right, y top, z out of the screen), from W3C Z-X'-Y'' Euler angles:
    // continuous through the beta/gamma flips.
    const b = e.beta * DEG;
    const g = e.gamma * DEG;
    const ux = -Math.cos(b) * Math.sin(g);
    const uy = Math.sin(b);
    // The screen's right in device axes: portrait +x, 90° -y, 180° -x, 270° +y. The right edge dips -> "up"
    // leans to the left -> -up·right grows.
    let s: number;
    if (a === 90) s = uy;
    else if (a === 270) s = -uy;
    else if (a === 180) s = ux;
    else s = -ux;
    this.roll = Math.asin(Math.max(-1, Math.min(1, s))) / DEG;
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
    if (v) window.addEventListener('deviceorientation', this.handler);
    else window.removeEventListener('deviceorientation', this.handler);
    this.reset();
  }

  /** Race start / screen turn: a tilt held right now does not steer until the phone is levelled once. */
  reset(): void {
    this.snap = true;
  }

  /** -1 / 1 when the hero should move one lane that way (a fresh tilt, or a repeat while held), else 0. */
  pulse(dt: number): -1 | 0 | 1 {
    if (!this.on || !this.available) return 0;
    this.guard = Math.max(0, this.guard - dt);
    if (this.snap) {
      this.snap = false;
      this.smooth = this.roll;
      this.held = Math.abs(this.roll) < TILT_OFF ? 0 : this.roll > 0 ? 1 : -1;
      this.repeatT = Infinity;
      this.guard = 0;
      return 0;
    }
    this.smooth += (this.roll - this.smooth) * Math.min(1, dt * 14);
    const mag = Math.abs(this.smooth);
    if (mag < TILT_OFF) {
      if (this.held !== 0) {
        this.lastDir = this.held;
        this.guard = SPRING_BACK;
      }
      this.held = 0;
      return 0;
    }
    // between OFF and ON: still the same tilt, but too little to steer or repeat
    if (mag < TILT_ON) return 0;
    const dir = this.smooth > 0 ? 1 : -1;
    if (this.held === dir) {
      this.repeatT -= dt;
      if (this.repeatT > 0) return 0;
      this.repeatT = REPEAT;
      this.repeated = true;
      return dir;
    }
    if (this.held === 0 && dir === -this.lastDir && this.guard > 0) {
      // the hands sprang back past level: ignore this side until it is levelled again
      this.held = dir;
      this.repeatT = Infinity;
      return 0;
    }
    // From level, or flicked straight over to the other side: one lane that way.
    this.held = dir;
    this.repeatT = FIRST_REPEAT;
    this.repeated = false;
    return dir;
  }
}
