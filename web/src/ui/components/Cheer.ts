import { el, replay, type Component } from './dom';
import { starIcon } from './icons';
import type { UiState } from '../types';

/** Centred celebration banner with a rotating sunburst. */
export class Cheer implements Component {
  private root: HTMLElement;
  private inner: HTMLElement;
  private title: HTMLElement;
  private sub: HTMLElement;
  private id = -1;
  private on = false;
  private op = -1;
  private tt = '';
  private st = '';

  constructor(parent: HTMLElement) {
    this.root = el('div', 'cheer', parent);
    el('div', 'sunburst', this.root);
    this.inner = el('div', 'cheer-inner', this.root);
    const row = el('div', 'cheer-row', this.inner);
    el('span', 'cheer-star', row, starIcon);
    this.title = el('span', 'cheer-title t-ink', row);
    el('span', 'cheer-star r', row, starIcon);
    this.sub = el('div', 'cheer-sub t-ink', this.inner);
  }

  update(s: UiState): void {
    const c = s.cheer;
    const on = c !== null;
    if (on !== this.on) {
      this.on = on;
      this.root.classList.toggle('on', on);
      if (!on) {
        this.op = -1;
        this.root.style.opacity = '';
      }
    }
    if (!c) return;
    if (c.title !== this.tt) {
      this.tt = c.title;
      this.title.textContent = c.title;
    }
    if (c.sub !== this.st) {
      this.st = c.sub;
      this.sub.textContent = c.sub;
      this.sub.hidden = !c.sub;
    }
    if (c.id !== this.id) {
      this.id = c.id;
      replay(this.inner, 'pop');
    }
    const o = Math.round(Math.max(0, Math.min(1, c.t / 0.4)) * 50) / 50;
    if (o !== this.op) {
      this.op = o;
      this.root.style.opacity = String(o);
    }
  }
}
