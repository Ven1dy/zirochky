/**
 * Tilt steering: the device angle (deviceorientation) becomes a TARGET LANE (absolute control:
 * level = middle lane, tilted ~TILT_RANGE deg = edge lane), which is easier for toddlers than pulses.
 * Handles landscape/portrait via the screen orientation angle; the neutral angle is calibrated
 * on enable and at every race start.
 */

/** Tilt (deg from neutral) that reaches the outermost lane. */
const TILT_RANGE = 20;
/** Extra lane-fraction needed to leave the current lane (hysteresis, prevents jitter). */
const HYST = 0.18;

type PermissionedEvent = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

export class Tilt {
  /** True once a deviceorientation event has actually arrived. */
  available = false;
  private on = false;
  private raw = 0;
  private neutral = 0;
  private smooth = 0;
  private lane = -1;
  private needCal = true;

  private readonly handler = (e: DeviceOrientationEvent): void => {
    if (e.beta === null || e.gamma === null) return;
    this.available = true;
    const a = screenAngle();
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
      this.lane = -1;
    }
  }

  /** Take the current pose as neutral (next sample). */
  calibrate(): void {
    this.needCal = true;
    this.lane = -1;
  }

  /** Target lane for `lanes` lanes, or -1 while no data. `cur` = the hero's current lane. */
  target(lanes: number, dt: number): number {
    if (!this.on || this.needCal || !this.available) return -1;
    let d = this.raw - this.neutral;
    if (d > 180) d -= 360;
    else if (d < -180) d += 360;
    this.smooth += (d - this.smooth) * Math.min(1, dt * 12);
    const x = Math.max(-1, Math.min(1, this.smooth / TILT_RANGE));
    const f = ((x + 1) / 2) * (lanes - 1);
    if (this.lane < 0 || this.lane >= lanes) this.lane = Math.round(f);
    else if (Math.abs(f - this.lane) > 0.5 + HYST) this.lane = Math.round(f);
    return this.lane;
  }
}

function screenAngle(): number {
  const so = typeof screen !== 'undefined' ? screen.orientation : undefined;
  let a = so ? so.angle : ((window as unknown as { orientation?: number }).orientation ?? 0);
  a = ((a % 360) + 360) % 360;
  return a;
}
