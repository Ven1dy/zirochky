import { t } from '../../i18n';
import { STICKER_BY_ID } from '../../config/stickers';
import { nextTrip, tripById } from '../../config/trips';
import { StickerPic } from '../stickerArt';
import { button, el, heroSrc, replay, type Component } from './dom';
import { starIcon } from './icons';
import { DEST_ICONS } from './tripIcons';
import type { UiActions, UiState } from '../types';

/** «Приїхали!» card of the «Подорож» mode: stars, destination, «Ще раз» / «Далі» / «Меню». */
export class Arrive implements Component {
  private root: HTMLElement;
  private card: HTMLElement;
  private dest: HTMLElement;
  private icon: HTMLElement;
  private score: HTMLElement;
  private count: HTMLElement;
  private hero: HTMLImageElement;
  private next: HTMLElement;
  private id = -1;
  private shown: boolean | null = null;
  private txtDest = '';
  private txtScore = '';
  private txtCount = '';
  private heroId = '';
  private nextId = '';
  private giftBox: HTMLElement;
  private gift: StickerPic | null = null;
  private giftId: string | null = null;

  constructor(parent: HTMLElement, actions: UiActions) {
    this.root = el('div', 'arrive', parent);
    const wrap = el('div', 'over-wrap', this.root);
    el('div', 'over-shine arrive-shine', wrap);
    this.card = el('div', 'over-card glass arrive-card', wrap);
    const head = el('div', 'over-head', this.card);
    const top = el('div', 'arrive-top', head);
    this.hero = el('img', 'arrive-hero', top);
    this.hero.alt = '';
    this.hero.draggable = false;
    const titles = el('div', 'arrive-titles', top);
    el('div', 'over-title t-ink', titles, t('ui.arrived'));
    const row = el('div', 'arrive-dest', titles);
    this.icon = el('span', 'arrive-icon', row);
    this.dest = el('span', 'arrive-name t-ink', row);
    const sc = el('div', 'over-score', head);
    el('span', 'over-star', sc, starIcon);
    this.score = el('span', 'over-num t-ink', sc);
    this.count = el('div', 'over-place t-ink', head);
    // The arrival gift: a new «Подорож» sticker (or a note that all of them are collected).
    this.giftBox = el('div', 'arrive-gift', head);
    const btns = el('div', 'over-btns', head);
    const again = button('over-btn again ui-hit', btns, '', t('ui.again'));
    el('span', 't-ink', again, t('ui.again'));
    again.addEventListener('click', () => {
      actions.uiClick();
      actions.restart();
    });
    const nx = button('over-btn next ui-hit', btns, '', t('ui.next'));
    this.next = el('span', 't-ink', nx, t('ui.next'));
    nx.addEventListener('click', () => {
      actions.uiClick();
      // Next destination: choose it, then drive again.
      actions.setTripDest(this.nextId);
      actions.restart();
    });
    const menu = button('over-btn home ui-hit', btns, '', t('ui.menu'));
    el('span', 't-ink', menu, t('ui.menu'));
    menu.addEventListener('click', () => {
      actions.uiClick();
      actions.back();
    });
  }

  update(s: UiState): void {
    const tr = s.trip;
    const show = !!tr && tr.arrived;
    if (show !== this.shown) {
      this.shown = show;
      this.root.classList.toggle('show', show);
    }
    if (!tr || !show) return;
    if (tr.id !== this.id) {
      this.id = tr.id;
      replay(this.card, 'pop');
    }
    const d = tripById(tr.dest);
    if (d.title !== this.txtDest) {
      this.txtDest = d.title;
      this.dest.textContent = d.title;
      this.icon.innerHTML = DEST_ICONS[d.id] ?? '';
      this.nextId = nextTrip(d.id).id;
      this.next.textContent = t('ui.next');
    }
    const sc = String(s.score);
    if (sc !== this.txtScore) {
      this.txtScore = sc;
      this.score.textContent = sc;
    }
    const n = s.trips[d.id] ?? 0;
    const cnt = n > 1 ? t('ui.tripsHere', { n }) : t('ui.firstTrip');
    if (cnt !== this.txtCount) {
      this.txtCount = cnt;
      this.count.textContent = cnt;
    }
    if (tr.gift !== this.giftId) {
      this.giftId = tr.gift;
      this.giftBox.replaceChildren();
      this.gift = null;
      if (tr.gift) {
        this.gift = new StickerPic(this.giftBox, tr.gift, 'arrive-gift-pic');
        const txt = el('div', 'arrive-gift-txt', this.giftBox);
        el('b', 't-ink', txt, t('ui.newSticker'));
        el('span', '', txt, STICKER_BY_ID.get(tr.gift)?.name ?? '');
      } else {
        el('div', 'arrive-gift-txt', this.giftBox).append(el('span', '', undefined, t('ui.allStickers')));
      }
      replay(this.giftBox, 'pop');
    }
    this.gift?.refresh();
    const hid = s.heroes[s.pick].id;
    if (hid !== this.heroId) {
      this.heroId = hid;
      this.hero.src = heroSrc(hid, 0);
    }
  }
}
