/** Gentle vibration feedback driven by the event bus. No-op where navigator.vibrate is missing (iOS). */

import { bus } from './bus';

const MIN_GAP = 90;

export class Haptics {
  private last = 0;

  constructor(private readonly enabled: () => boolean) {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    bus.on('collect', () => this.buzz(8, MIN_GAP));
    bus.on('steer', (e) => this.buzz(e.bump ? 18 : 6));
    bus.on('hit', () => this.buzz(40, 0));
    bus.on('hurt', () => this.buzz([40, 50, 40], 0));
    bus.on('power', (e) => e.on && this.buzz(22));
    bus.on('sticker', () => this.buzz([15, 40, 15, 40, 25], 0));
    bus.on('cheer', () => this.buzz([12, 50, 18]));
    bus.on('arrive', () => this.buzz([20, 50, 20, 50, 20, 50, 40], 0));
    bus.on('honk', () => this.buzz(8));
  }

  private buzz(p: number | number[], gap = 40): void {
    if (!this.enabled() || document.visibilityState !== 'visible') return;
    const now = performance.now();
    if (now - this.last < gap) return;
    this.last = now;
    navigator.vibrate(p);
  }
}
