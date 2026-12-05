import { t } from '../../i18n';
import { button, el, replay, type Component } from './dom';
import { starIcon } from './icons';
import { BoardTable } from './Leaderboard';
import type { UiActions, UiState } from '../types';

/** «Гру закінчено!» result card for the «На рекорд» mode. */
export class GameOver implements Component {
  private card: HTMLElement;
  private title: HTMLElement;
  private score: HTMLElement;
  private place: HTMLElement;
  private table: BoardTable;
  private id = -1;
  private txtScore = '';
  private txtPlace = '';
  private newBest: boolean | null = null;

  constructor(parent: HTMLElement, actions: UiActions) {
    const root = el('div', 'over', parent);
    const wrap = el('div', 'over-wrap', root);
    el('div', 'over-shine', wrap);
    this.card = el('div', 'over-card glass', wrap);
    const head = el('div', 'over-head', this.card);
    this.title = el('div', 'over-title t-ink', head);
    const row = el('div', 'over-score', head);
    el('span', 'over-star', row, starIcon);
    this.score = el('span', 'over-num t-ink', row);
    this.place = el('div', 'over-place t-ink', head);
    const btns = el('div', 'over-btns', head);
    const again = button('over-btn again ui-hit', btns, '', t('ui.again'));
    el('span', 't-ink', again, t('ui.againBang'));
    again.addEventListener('click', () => {
      actions.uiClick();
      actions.restart();
    });
    const menu = button('over-btn home ui-hit', btns, '', t('ui.menu'));
    el('span', 't-ink', menu, t('ui.menu'));
    menu.addEventListener('click', () => {
      actions.uiClick();
      actions.back();
    });
    this.table = new BoardTable(this.card, 'lb-mini', 5, false);
  }

  update(s: UiState): void {
    const o = s.over;
    if (!o) return;
    if (o.id !== this.id) {
      this.id = o.id;
      replay(this.card, 'pop');
    }
    if (o.newBest !== this.newBest) {
      this.newBest = o.newBest;
      this.title.textContent = o.newBest ? t('ui.newBest') : t('ui.gameOver');
      this.card.classList.toggle('best', o.newBest);
    }
    const sc = String(o.score);
    if (sc !== this.txtScore) {
      this.txtScore = sc;
      this.score.textContent = sc;
    }
    const pl = o.place > 0 ? t('ui.place', { n: o.place }) : t('ui.tryAgain');
    if (pl !== this.txtPlace) {
      this.txtPlace = pl;
      this.place.textContent = pl;
    }
    this.table.set(s.board, s.heroes, o.place - 1);
  }
}
