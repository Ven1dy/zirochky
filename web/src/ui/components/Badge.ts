import { el } from './dom';
import { starIcon } from './icons';

/** Star counter pill: star icon + number, with a pop scale and an optional magnet ring/bar. */
export class Badge {
  readonly root: HTMLElement;
  private num: HTMLElement;
  private bar: HTMLElement;
  private value = -1;
  private pop = -1;
  private magnetOn = false;
  private blink = false;
  private bar01 = -1;

  constructor(parent: HTMLElement, cls = '', label = '') {
    this.root = el('div', `badge ${cls}`, parent);
    if (label) el('span', 'badge-label t-ink', this.root, label);
    el('span', 'badge-star', this.root, starIcon);
    this.num = el('span', 'badge-num t-ink', this.root);
    this.bar = el('span', 'magnet-bar', this.root);
    el('i', '', this.bar);
  }

  setValue(n: number): void {
    if (n === this.value) return;
    this.value = n;
    this.num.textContent = String(n);
  }

  setPop(p: number): void {
    const q = Math.round(p * 50) / 50;
    if (q === this.pop) return;
    this.pop = q;
    this.root.style.transform = q > 0 ? `scale(${1 + 0.25 * q})` : '';
  }

  /** `left` in seconds, `total` the full magnet duration. */
  setMagnet(left: number, total = 6): void {
    const on = left > 0;
    if (on !== this.magnetOn) {
      this.magnetOn = on;
      this.root.classList.toggle('magnet', on);
    }
    const blink = on && left < 1.5;
    if (blink !== this.blink) {
      this.blink = blink;
      this.root.classList.toggle('blink', blink);
    }
    const f = on ? Math.round(Math.min(1, left / total) * 100) / 100 : 0;
    if (f !== this.bar01) {
      this.bar01 = f;
      (this.bar.firstElementChild as HTMLElement).style.transform = `scaleX(${f})`;
    }
  }
}
