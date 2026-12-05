import { RIDE_COUNT } from '../../config/heroes';
import { button, el, heroSrc, type Component } from './dom';
import type { UiActions, UiState } from '../types';

/** Bottom strip of hero discs; the track scrolls so the current hero is centred (all in CSS calc). */
export class Roster implements Component {
  private track: HTMLElement;
  private items: HTMLElement[] = [];
  private pick = -1;

  constructor(parent: HTMLElement, state: UiState, actions: UiActions) {
    const strip = el('div', 'roster glass', parent);
    this.track = el('div', 'r-track', strip);
    state.heroes.forEach((h, i) => {
      if (i === RIDE_COUNT && i > 0) el('div', 'r-div', this.track);
      const b = button('r-item ui-hit', this.track, '', h.name);
      const disc = el('span', `r-disc ${h.run ? 'runner' : 'rider'}`, b);
      const img = el('img', '', disc);
      img.src = heroSrc(h.id, 0);
      img.alt = '';
      img.draggable = false;
      b.addEventListener('click', () => actions.pickHero(i));
      this.items.push(b);
    });
  }

  update(s: UiState): void {
    if (s.pick === this.pick) return;
    this.items[this.pick]?.classList.remove('cur');
    this.pick = s.pick;
    this.items[s.pick]?.classList.add('cur');
    this.track.style.setProperty('--i', String(s.pick));
    this.track.style.setProperty('--after', s.pick >= RIDE_COUNT && RIDE_COUNT > 0 ? '1' : '0');
  }
}
