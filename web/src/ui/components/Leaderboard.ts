import { t } from '../../i18n';
import { HEROES, HERO_SECTION, type HeroDef } from '../../config/heroes';
import { button, el, heroSrc, type Component } from './dom';
import { trophyIcon } from './icons';
import type { LeaderEntry, UiActions, UiState } from '../types';

const pad = (n: number): string => String(n).padStart(2, '0');
function fmtDate(t: number): string {
  const d = new Date(t);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
}

/** Reusable table of leaderboard rows (full panel and the game-over mini table). */
export class BoardTable {
  readonly root: HTMLElement;
  private key = '';

  constructor(parent: HTMLElement, cls: string, private limit: number, private showDate: boolean) {
    this.root = el('div', `lb-table ${cls}`, parent);
  }

  /** `hl` is the 0-based row to highlight (-1 = none). */
  set(board: readonly LeaderEntry[], heroes: readonly HeroDef[], hl = -1): void {
    const rows = board.slice(0, this.limit);
    const key = `${hl}|` + rows.map((e) => `${e.score},${e.heroId},${e.date}`).join(';');
    if (key === this.key) return;
    this.key = key;
    this.root.textContent = '';
    if (!rows.length) {
      el('div', 'lb-empty', this.root, t('ui.lbEmpty'));
      return;
    }
    rows.forEach((e, i) => {
      const h = heroes.find((x) => x.id === e.heroId);
      const row = el('div', `lb-row${i === hl ? ' hl' : ''}`, this.root);
      el('span', `lb-place p${i < 3 ? i + 1 : 0} t-ink`, row, String(i + 1));
      const sec = h ? (HERO_SECTION[HEROES.indexOf(h)] ?? 0) : 0;
      const disc = el('span', `r-disc lb-disc sec${sec}`, row);
      if (h) {
        const img = el('img', '', disc);
        img.src = heroSrc(h.id, 0);
        img.alt = '';
        img.draggable = false;
      }
      el('span', 'lb-name', row, h ? h.name : '');
      const st = el('span', 'lb-stars', row);
      el('b', '', st, String(e.score));
      el('i', 'lb-star', st, '★');
      if (this.showDate) el('span', 'lb-date', row, fmtDate(e.date));
    });
  }
}

/** Modal «Таблиця рекордів», opened from the trophy button in the menu. */
export class LeaderboardPanel implements Component {
  readonly button: HTMLButtonElement;
  private modal: HTMLElement;
  private table: BoardTable;
  private isOpen = false;

  constructor(menuRoot: HTMLElement, col: HTMLElement, private actions: UiActions) {
    this.button = button('round-btn ui-hit', col, trophyIcon, t('ui.lbTitle'));
    this.button.addEventListener('click', () => {
      actions.uiClick();
      this.setOpen(true);
    });

    this.modal = el('div', 'lb-modal ui-hit', menuRoot);
    this.modal.hidden = true;
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });
    const card = el('div', 'lb-card glass', this.modal);
    el('div', 'lb-title t-ink', card, t('ui.lbTitle'));
    const x = button('lb-x ui-hit', card, '×', t('ui.close'));
    x.addEventListener('click', () => this.close());
    this.table = new BoardTable(card, 'lb-full', 10, true);
  }

  private close(): void {
    this.actions.uiClick();
    this.setOpen(false);
  }

  /** Close silently (mode change). */
  reset(): void {
    this.setOpen(false);
  }

  private setOpen(v: boolean): void {
    this.isOpen = v;
    this.modal.hidden = !v;
  }

  update(s: UiState): void {
    if (this.isOpen) this.table.set(s.board, s.heroes);
  }
}
