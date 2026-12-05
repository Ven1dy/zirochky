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
    const again = button('over-btn again ui-hit', btns, '', 'Ще раз');
    el('span', 't-ink', again, 'Ще раз!');
    again.addEventListener('click', () => {
      actions.uiClick();
      actions.restart();
    });
    const menu = button('over-btn menu ui-hit', btns, '', 'Меню');
    el('span', 't-ink', menu, 'Меню');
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
      this.title.textContent = o.newBest ? 'Новий рекорд!' : 'Гру закінчено!';
      this.card.classList.toggle('best', o.newBest);
    }
    const sc = String(o.score);
    if (sc !== this.txtScore) {
      this.txtScore = sc;
      this.score.textContent = sc;
    }
    const pl = o.place > 0 ? `Місце в таблиці: ${o.place}` : 'Спробуй ще раз!';
    if (pl !== this.txtPlace) {
      this.txtPlace = pl;
      this.place.textContent = pl;
    }
    this.table.set(s.board, s.heroes, o.place - 1);
  }
}
