import { TRIPS, tripById } from '../../config/trips';
import { el, heroSrc, type Component } from './dom';
import { DEST_ICONS } from './tripIcons';
import type { UiState } from '../types';

/** «Подорож» progress strip at the top centre: the hero rides along the road to the destination icon. */
export class TripBar implements Component {
  private root: HTMLElement;
  private hero: HTMLImageElement;
  private goal: HTMLElement;
  private half: HTMLElement;
  private heroId = '';
  private dest = '';
  private pos = -1;
  private done: boolean | null = null;
  private shown = false;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'trip-bar glass', parent);
    this.root.hidden = true;
    const road = el('div', 'tb-road', this.root);
    el('div', 'tb-line', road);
    this.half = el('div', 'tb-half', road);
    this.hero = el('img', 'tb-hero', road);
    this.hero.alt = '';
    this.hero.draggable = false;
    this.goal = el('div', 'tb-goal', this.root);
  }

  update(s: UiState): void {
    const t = s.trip;
    if (!!t !== this.shown) {
      this.shown = !!t;
      this.root.hidden = !t;
    }
    if (!t) return;
    const id = s.heroes[s.pick].id;
    if (id !== this.heroId) {
      this.heroId = id;
      this.hero.src = heroSrc(id, 0);
    }
    if (t.dest !== this.dest) {
      this.dest = t.dest;
      this.goal.innerHTML = DEST_ICONS[tripById(t.dest).id] ?? DEST_ICONS[TRIPS[0].id];
    }
    const pos = Math.round(t.progress * 1000) / 10;
    if (pos !== this.pos) {
      this.pos = pos;
      this.hero.style.left = `${pos}%`;
      this.half.classList.toggle('passed', pos >= 50);
    }
    if (t.arrived !== this.done) {
      this.done = t.arrived;
      this.goal.classList.toggle('arrived', t.arrived);
    }
  }
}
