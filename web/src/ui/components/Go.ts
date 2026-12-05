import { t } from '../../i18n';
import { el, replay, type Component } from './dom';
import { starIcon } from './icons';
import type { UiState } from '../types';

/**
 * «Поїхали!» banner at every race start. From the menu it waits for the hero to land on the road
 * (CSS delay, see `.go-banner.from-menu`); a restart from the game-over card shows it at once.
 */
export class GoBanner implements Component {
  private root: HTMLElement;
  private text: HTMLElement;
  private id = -1;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'go-banner', parent);
    const row = el('div', 'go-row', this.root);
    el('span', 'go-star', row, starIcon);
    this.text = el('span', 'go-text t-ink', row);
    el('span', 'go-star r', row, starIcon);
    this.root.addEventListener('animationend', (e) => {
      if (e.animationName === 'go-pop') this.root.classList.remove('show');
    });
  }

  update(s: UiState): void {
    const g = s.go;
    if (this.id < 0) this.id = s.mode === 'menu' ? g.id : g.id - 1; // a debug ?race start shows it too
    if (s.mode === 'menu') this.root.classList.remove('show'); // «Додому» right after the start
    if (g.id === this.id) return;
    this.id = g.id;
    this.text.textContent = g.trip ? t('ui.goTrip') : t('ui.go');
    this.root.classList.toggle('from-menu', g.menu);
    replay(this.root, 'show');
  }
}
