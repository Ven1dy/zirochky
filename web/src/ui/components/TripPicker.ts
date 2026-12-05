import { t } from '../../i18n';
import { TRIPS } from '../../config/trips';
import { isUnlocked, priceOf, shopId } from '../../config/shop';
import { PriceTag } from './locks';
import { button, el, heroSrc, replay } from './dom';
import { checkIcon, DEST_ICONS } from './tripIcons';
import type { UiActions, UiState } from '../types';

/**
 * «Подорож» page of the menu: a grid of big destination cards («Куди їдемо?») with a ✓ and the number of
 * arrivals; the chosen hero rides on the picked card. Visible in trip mode only (the hero stage is hidden then).
 */
export class TripPicker {
  private root: HTMLElement;
  private btns: HTMLElement[] = [];
  private marks: HTMLElement[] = [];
  private counts: HTMLElement[] = [];
  /** «Проходження»: price tags of the destinations not bought yet. */
  private tags: PriceTag[] = [];
  private lockSig = '';
  private rider: HTMLImageElement;
  private shown: boolean | null = null;
  private dest = '';
  private sig = '';
  private heroId = '';
  private frame = -1;

  constructor(parent: HTMLElement, actions: UiActions) {
    this.root = el('div', 'trip-pick', parent);
    TRIPS.forEach((t, i) => {
      const b = button('trip-card ui-hit', this.root, '', t.title);
      b.style.setProperty('--i', String(i));
      el('span', 'tc-ico', b, DEST_ICONS[t.id] ?? '');
      el('span', 'tc-name t-ink', b, t.short);
      this.marks.push(el('span', 'tc-check', b, checkIcon));
      this.counts.push(el('span', 'tc-count t-ink', b));
      this.tags.push(new PriceTag(b, 'tc-tag'));
      b.addEventListener('click', () => {
        actions.uiClick();
        // A locked destination is bought on the first tap; without enough stars the card shakes.
        if (actions.buy(shopId('trip', t.id))) {
          actions.setTripDest(t.id);
          replay(b, 'bump');
        } else replay(b, 'nope');
      });
      this.btns.push(b);
    });
    this.rider = el('img', 'tc-rider');
    this.rider.alt = '';
    this.rider.draggable = false;
  }

  update(s: UiState): void {
    const show = s.gameMode === 'trip';
    if (show !== this.shown) {
      this.shown = show;
      this.root.classList.toggle('on', show);
    }
    if (!show) return;

    const lockSig = `${s.play}|${s.wallet}|${s.owned.length}`;
    if (lockSig !== this.lockSig) {
      this.lockSig = lockSig;
      TRIPS.forEach((t, i) => {
        const id = shopId('trip', t.id);
        const locked = !isUnlocked(s, id);
        this.tags[i].set(locked ? priceOf(id) : 0, s.wallet >= priceOf(id));
        this.btns[i].classList.toggle('locked', locked);
      });
    }

    const hero = s.heroes[s.pick];
    const frame = Math.floor(s.clock * 3) % 4;
    if (hero.id !== this.heroId || frame !== this.frame) {
      if (hero.id !== this.heroId) replay(this.rider, 'bump');
      this.heroId = hero.id;
      this.frame = frame;
      this.rider.src = heroSrc(hero.id, frame);
    }

    const cur = s.tripDest || TRIPS[0].id;
    const sig = TRIPS.map((t) => s.trips[t.id] ?? 0).join(',');
    if (cur === this.dest && sig === this.sig) return;
    if (cur !== this.dest) {
      const i = TRIPS.findIndex((t) => t.id === cur);
      this.btns[i]?.appendChild(this.rider);
      replay(this.rider, 'hop');
    }
    this.dest = cur;
    this.sig = sig;
    TRIPS.forEach((td, i) => {
      const n = s.trips[td.id] ?? 0;
      this.btns[i].classList.toggle('cur', td.id === cur);
      this.marks[i].hidden = n <= 0;
      this.counts[i].hidden = n <= 1;
      this.counts[i].textContent = t('ui.tripCount', { n });
    });
  }
}
