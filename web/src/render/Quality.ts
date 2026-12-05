/**
 * Adaptive render resolution. Fill rate is what slows weak tablets down (rendering at 2x device
 * pixels costs about 2.5x the GPU time of 1x), so when the game cannot keep up with its frame target
 * the canvas resolution steps down until it can. The step reached is remembered per device; the next
 * launch starts one step better, so a one-off slow session does not stick forever.
 * When the script itself eats the frame (a slow CPU) fewer pixels would not help, so it stays put;
 * and when a step down brings no gain (the browser itself caps the rate, e.g. battery saver), it is
 * undone and adapting stops for the session.
 */

const STORE_KEY = 'zirochky.quality';
/** Skip the start-up (texture baking, hero loading) before judging. */
const WARMUP_MS = 4000;
/** Settle time after a change before judging again. */
const SETTLE_MS = 1500;
/** A verdict needs this much time and at least MIN_FRAMES frames. */
const WINDOW_MS = 1500;
const MIN_FRAMES = 20;
/** Too slow when the average frame takes this much longer than the target. */
const SLOW = 1.25;
/** CPU-bound when the script work alone takes this share of the target frame. */
const CPU_BOUND = 0.75;

export class QualityGovernor {
  /** Resolutions to try, best first. */
  readonly steps: number[];
  private step: number;
  private readonly samples: number[] = [];
  private readonly work: number[] = [];
  private windowMs = 0;
  private waitMs = WARMUP_MS;
  private good = 0;
  /** Average frame time before the last step down (0 = none pending). */
  private before = 0;
  private fixed: boolean;

  constructor(
    deviceRatio: number,
    private readonly apply: (resolution: number) => void,
    forced?: number,
  ) {
    const top = Math.min(Math.max(deviceRatio || 1, 1), 2);
    const steps = [top];
    for (const r of [1.75, 1.5, 1.25, 1]) if (r < top - 0.01) steps.push(r);
    // Even plain 1x is too much for some devices; a slightly soft picture beats stutter.
    steps.push(0.8);
    this.steps = steps;
    this.fixed = forced !== undefined && forced > 0;
    if (this.fixed) {
      this.steps = [forced!];
      this.step = 0;
      return;
    }
    const saved = Number(safeGet(STORE_KEY));
    this.step = Number.isFinite(saved) && saved > 0 ? Math.min(saved - 1, steps.length - 1) : 0;
  }

  get resolution(): number {
    return this.steps[this.step];
  }

  /**
   * Feed one frame: `dtMs` since the previous frame, `workMs` the script time spent on this one
   * (update + render submission), `fpsCap` the frame cap. Call only while the page is visible.
   */
  frame(dtMs: number, workMs: number, fpsCap: number): void {
    if (this.fixed || (this.step >= this.steps.length - 1 && this.before === 0)) return;
    if (this.waitMs > 0) {
      this.waitMs -= Math.min(dtMs, 100);
      return;
    }
    // Hitches (tab switches, GC pauses, a texture bake) say nothing about the steady rate.
    if (dtMs > 200) return;
    this.samples.push(dtMs);
    this.work.push(workMs);
    this.windowMs += dtMs;
    if (this.windowMs < WINDOW_MS || this.samples.length < MIN_FRAMES) return;
    this.windowMs = 0;
    // Trimmed means: vsync rounds single frames to whole refresh intervals, the mean still moves.
    const mean = trimmedMean(this.samples);
    const work = trimmedMean(this.work);
    this.samples.length = 0;
    this.work.length = 0;
    const target = 1000 / Math.min(fpsCap > 0 ? fpsCap : 60, 60);
    if (this.before > 0) {
      const gained = mean < this.before * 0.96;
      this.before = 0;
      if (!gained) {
        this.step--;
        this.fixed = true;
        this.apply(this.resolution);
        safeSet(STORE_KEY, String(this.step));
        return;
      }
    }
    if (this.step < this.steps.length - 1 && mean > target * SLOW && work < target * CPU_BOUND) {
      this.before = mean;
      this.step++;
      this.good = 0;
      this.waitMs = SETTLE_MS;
      this.apply(this.resolution);
      safeSet(STORE_KEY, String(this.step));
    } else if (++this.good === 5) {
      // Steady at this step: remember it (the next launch then tries one better).
      safeSet(STORE_KEY, String(this.step));
    }
  }
}

/** Mean without the slowest 10% (stray hitches). */
function trimmedMean(a: number[]): number {
  const s = a.slice().sort((x, y) => x - y);
  const n = Math.max(1, Math.floor(s.length * 0.9));
  let sum = 0;
  for (let i = 0; i < n; i++) sum += s[i];
  return sum / n;
}

function safeGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string): void {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
}
