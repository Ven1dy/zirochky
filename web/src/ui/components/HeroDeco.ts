/**
 * Wearable decorations on the menu hero. An absolutely positioned overlay inside the hero's box
 * (the box holds the front-view <img>, object-fit: contain). The hat sits on the head top found by
 * scanning the sprite's alpha (core/spriteTop), the back item is tied to the hero's side and floats
 * above it, the trail is a few CSS-animated particles drifting out from behind.
 * set() is cheap when nothing changed; layout is redone only on a change or a box resize.
 */

import { spriteBounds, type SpriteBounds } from '../../core/spriteTop';
import type { DecoSlot } from '../../config/shop';
import { DECO_SVG, TRAIL_PARTICLE } from '../decoArt';

type Worn = Readonly<Partial<Record<DecoSlot, string>>>;

/** Hat width relative to the hero's body width, per hat. */
const HAT_K: Record<string, number> = { flower: 0.3, bow: 0.36, party: 0.34, cap: 0.44, crown: 0.4 };
const BACK_K: Record<string, number> = { balloon: 0.62, flag: 0.7, kite: 0.7 };
const DRIFT = [
  [-0.42, 0.32, 0.0], [0.4, 0.3, 0.5], [-0.15, 0.5, 1.0], [0.18, 0.55, 1.5], [-0.5, 0.15, 2.0], [0.5, 0.12, 2.5],
];

const el = (cls: string, html = ''): HTMLElement => {
  const e = document.createElement('div');
  e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

export class HeroDeco {
  readonly root: HTMLElement;
  private key = '';
  private heroId = '';
  private worn: Worn = {};
  private bounds: SpriteBounds | null = null;
  private dirty = true;
  private hat: HTMLElement | null = null;
  private back: HTMLElement | null = null;
  private trail: HTMLElement[] = [];
  private readonly parent: HTMLElement;
  private watched: HTMLImageElement | null = null;
  private readonly ro: ResizeObserver | null;

  constructor(parent: HTMLElement) {
    this.parent = parent;
    this.root = el('hd-root');
    parent.appendChild(this.root);
    this.ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => (this.dirty = true)) : null;
    this.ro?.observe(parent);
  }

  set(heroId: string, deco: Worn): void {
    const key = `${heroId}|${deco.hat ?? ''}|${deco.back ?? ''}|${deco.trail ?? ''}`;
    if (key === this.key) {
      if (this.dirty) this.layout();
      return;
    }
    const heroChanged = heroId !== this.heroId;
    this.key = key;
    this.worn = { hat: deco.hat, back: deco.back, trail: deco.trail };
    if (heroChanged) {
      this.heroId = heroId;
      this.bounds = null;
      const url = `${import.meta.env.BASE_URL}heroes/${heroId}/front_0.webp`;
      void spriteBounds(url).then((b) => {
        if (this.heroId !== heroId) return;
        this.bounds = b;
        this.dirty = true;
      });
    }
    this.build();
    this.layout();
  }

  private build(): void {
    const { hat, back, trail } = this.worn;
    this.root.replaceChildren();
    this.hat = this.back = null;
    this.trail = [];
    if (trail) {
      if (trail === 'rainbow') {
        const r = el('hd-item hd-rainbow', DECO_SVG.rainbow);
        this.trail.push(r);
        this.root.appendChild(r);
      } else if (TRAIL_PARTICLE[trail]) {
        for (let i = 0; i < DRIFT.length; i++) {
          const p = el('hd-item hd-puff', TRAIL_PARTICLE[trail]);
          p.style.animationDelay = `${-DRIFT[i][2]}s`;
          this.trail.push(p);
          this.root.appendChild(p);
        }
      }
    }
    if (back && DECO_SVG[back]) {
      this.back = el(`hd-item hd-back hd-${back}`, DECO_SVG[back]);
      this.root.appendChild(this.back);
    }
    if (hat && DECO_SVG[hat]) {
      this.hat = el(`hd-item hd-hat hd-${hat}`, DECO_SVG[hat]);
      this.root.appendChild(this.hat);
    }
    this.root.style.display = this.hat || this.back || this.trail.length ? '' : 'none';
  }

  private layout(): void {
    const b = this.bounds;
    if (!b) return;
    const W = this.parent.clientWidth;
    const H = this.parent.clientHeight;
    if (W < 2 || H < 2) return;
    this.dirty = false;
    // The front <img> is object-fit: contain, centred in the box.
    const img = this.parent.querySelector('img');
    if (img && img !== this.watched) {
      // Re-layout whenever the picture (re)loads, e.g. when its src is swapped.
      this.watched = img;
      img.addEventListener('load', () => (this.dirty = true));
    }
    // Not loaded yet: its natural size is unknown; the load event above will re-run the layout.
    if (!img || !img.complete || !img.naturalWidth) return;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const k = Math.min(W / nw, H / nh);
    const rw = nw * k;
    const rh = nh * k;
    const ox = (W - rw) / 2;
    const oy = (H - rh) / 2;
    const bodyW = (b.right - b.left) * rw;
    const topY = oy + b.top * rh;
    const cx = ox + b.cx * rw;
    const bodyH = (b.bottom - b.top) * rh;

    const place = (e: HTMLElement, size: number, x: number, y: number): void => {
      const s = e.style;
      s.width = s.height = `${size}px`;
      s.left = `${x - size / 2}px`;
      s.top = `${y - size}px`;
    };
    if (this.hat) {
      const size = bodyW * (HAT_K[this.worn.hat!] ?? 0.36);
      place(this.hat, size, cx, topY + size * 0.16);
    }
    if (this.back) {
      const size = bodyW * (BACK_K[this.worn.back!] ?? 0.6);
      const tx = ox + b.right * rw - bodyW * 0.14;
      place(this.back, size, tx, topY + bodyH * 0.5);
    }
    if (this.worn.trail === 'rainbow' && this.trail[0]) {
      const size = bodyW * 1.15;
      place(this.trail[0], size, cx, oy + b.bottom * rh + size * 0.04);
    } else {
      const size = bodyW * 0.16;
      const fy = oy + b.bottom * rh - bodyH * 0.1;
      this.trail.forEach((p, i) => {
        const d = DRIFT[i];
        place(p, size, cx + bodyW * d[0] * 0.5, fy);
        p.style.setProperty('--dx', `${bodyW * d[0] * 0.55}px`);
        p.style.setProperty('--dy', `${bodyH * d[1]}px`);
      });
    }
  }
}
