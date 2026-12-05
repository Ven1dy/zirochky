import { HERO_SECTION, SECTION_COUNT } from '../../config/heroes';
import { isUnlocked, shopId } from '../../config/shop';
import { button, el, heroSrc, type Component } from './dom';
import { lockIcon } from './locks';
import type { UiActions, UiState } from '../types';

/** Copies of the hero list laid end to end; the view lives in the middle one, so the strip reads as a ring. */
const COPIES = 5;
const MID = Math.floor(COPIES / 2);

/**
 * Bottom strip of hero discs, looped like a carousel: the track scrolls so the current hero is centred
 * (offset in CSS calc), always the short way round, then snaps back to the middle copy once it settles.
 */
export class Roster implements Component {
  private track: HTMLElement;
  /** items[g] for every copy: hero index = g % n. */
  private items: HTMLElement[] = [];
  private n: number;
  /** Dividers per copy: one between sections, plus one at the seam where the list starts over. */
  private divs = SECTION_COUNT;
  /** Dividers before hero i inside its copy. */
  private divsBefore: number[] = [];
  private pick = -1;
  /** Global slot (copy * n + hero) currently centred. */
  private pos = -1;
  /** Slot the user just clicked, so the strip goes to that very disc and not to another copy. */
  private hint = -1;
  /** «Проходження»: which heroes wear a padlock. */
  private lockSig = '';

  constructor(parent: HTMLElement, state: UiState, actions: UiActions) {
    const strip = el('div', 'roster glass', parent);
    this.track = el('div', 'r-track', strip);
    this.n = state.heroes.length;
    const newSection = (i: number): boolean => i > 0 && HERO_SECTION[i] !== HERO_SECTION[i - 1];
    for (let i = 0, d = 0; i < this.n; i++) this.divsBefore.push(newSection(i) ? ++d : d);
    for (let c = 0; c < COPIES; c++) {
      state.heroes.forEach((h, i) => {
        if (newSection(i)) el('div', 'r-div', this.track);
        const g = c * this.n + i;
        const b = button('r-item ui-hit', this.track, '', h.name);
        if (c !== MID) b.tabIndex = -1;
        const disc = el('span', `r-disc sec${HERO_SECTION[i] ?? 0}`, b);
        const img = el('img', '', disc);
        img.src = heroSrc(h.id, 0);
        img.alt = '';
        img.draggable = false;
        el('span', 'r-lock', b, lockIcon);
        b.addEventListener('click', () => {
          this.hint = g;
          actions.pickHero(i);
        });
        this.items.push(b);
      });
      el('div', 'r-div', this.track);
    }
    this.track.addEventListener('transitionend', (e) => {
      if (e.target === this.track && e.propertyName === 'transform') this.recentre();
    });
  }

  update(s: UiState): void {
    const sig = `${s.play}|${s.owned.length}`;
    if (sig !== this.lockSig) {
      this.lockSig = sig;
      s.heroes.forEach((h, i) => {
        const locked = !isUnlocked(s, shopId('hero', h.id));
        for (let c = 0; c < COPIES; c++) this.items[c * this.n + i]?.classList.toggle('locked', locked);
      });
    }
    if (s.pick === this.pick) return;
    const n = this.n;
    for (let c = 0; c < COPIES; c++) this.items[c * n + this.pick]?.classList.remove('cur');
    for (let c = 0; c < COPIES; c++) this.items[c * n + s.pick]?.classList.add('cur');

    let next: number;
    if (this.pos < 0) {
      next = MID * n + s.pick;
    } else if (this.hint >= 0 && this.hint % n === s.pick) {
      next = this.hint;
    } else {
      // Shortest way round the ring.
      const d = ((((s.pick - this.pick) % n) + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
      next = this.pos + d;
    }
    // Holding an arrow restarts the transition before it ends; keep a full copy of slack on both sides.
    if (next < n || next >= (COPIES - 1) * n) {
      const shift = (Math.floor(this.pos / n) - MID) * n;
      this.place(this.pos - shift, false);
      next -= shift;
    }
    this.hint = -1;
    this.pick = s.pick;
    this.place(next, this.pos >= 0);
  }

  /** Back to the same hero in the middle copy: the copies look identical, so the jump is invisible. */
  private recentre(): void {
    const c = Math.floor(this.pos / this.n);
    if (c !== MID) this.place(this.pos + (MID - c) * this.n, false);
  }

  private place(pos: number, animate: boolean): void {
    this.pos = pos;
    const n = this.n;
    const c = Math.floor(pos / n);
    const i = pos - c * n;
    const before = c * this.divs + (this.divsBefore[i] ?? 0);
    const t = this.track;
    if (!animate) t.style.transition = 'none';
    t.style.setProperty('--i', String(pos));
    t.style.setProperty('--after', String(before));
    if (!animate) {
      void t.offsetWidth;
      t.style.transition = '';
    }
  }
}
