import { t } from '../../i18n';
import { button, el, pressFx, replay, type Component } from './dom';
import { arrowIcon, heartCrackIcon, heartGreyIcon, heartIcon, homeIcon } from './icons';
import { Badge } from './Badge';
import { Pedals } from './Pedals';
import { PowerBar } from './PowerBar';
import { Speedometer } from './Speedometer';
import { TripBar } from './TripBar';
import type { UiActions, UiState } from '../types';

/** Race overlay: score badge, home, speedometer, pedals, steering arrows. */
export class Hud implements Component {
  private badge: Badge;
  private powerBar: PowerBar;
  private parts: Component[];
  private hearts: HTMLElement;
  private slots: HTMLElement[] = [];
  private maxLives = 0;
  private lives = -1;
  private hurt = -1;
  private normal: boolean | null = null;
  private root: HTMLElement;
  private oneTouch = false;

  constructor(parent: HTMLElement, actions: UiActions) {
    const root = el('div', 'hud', parent);
    this.root = root;
    const tl = el('div', 'hud-tl', root);
    // home sits left of the score badge, in one row
    const top = el('div', 'hud-top', tl);
    button('round-btn home-btn ui-hit', top, homeIcon, t('ui.home')).addEventListener('click', () => {
      actions.uiClick();
      actions.back();
    });
    this.badge = new Badge(top, 'badge-live');
    this.powerBar = new PowerBar(tl);
    this.hearts = el('div', 'hearts', tl);

    const steer = (cls: string, dir: -1 | 1): void => {
      const b = button(`steer ${cls} ui-hit`, root, arrowIcon, dir < 0 ? t('ui.steerLeft') : t('ui.steerRight'));
      pressFx(b);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        actions.steer(dir);
      });
    };
    steer('steer-l', -1);
    steer('steer-r', 1);

    this.parts = [new Speedometer(root), new Pedals(root, actions), new TripBar(root)];
  }

  update(s: UiState, dt: number): void {
    if (s.settings.oneTouch !== this.oneTouch) {
      this.oneTouch = s.settings.oneTouch;
      this.root.classList.toggle('one-touch', this.oneTouch);
    }
    this.badge.setValue(s.score);
    this.badge.setPop(s.scorePop);
    this.badge.setMagnet(s.magnet);
    this.powerBar.update(s);
    this.updateHearts(s);
    for (const p of this.parts) p.update(s, dt);
  }

  private updateHearts(s: UiState): void {
    // A single life needs no hearts: the first crash simply ends the race.
    const normal = s.gameMode === 'normal' && s.maxLives > 1;
    if (normal !== this.normal) {
      this.normal = normal;
      this.hearts.hidden = !normal;
    }
    if (!normal) {
      this.hurt = s.hurtId;
      this.lives = -1;
      return;
    }
    if (s.maxLives !== this.maxLives) {
      this.maxLives = s.maxLives;
      this.hearts.textContent = '';
      this.slots = [];
      for (let i = 0; i < s.maxLives; i++) {
        const slot = el('div', 'heart', this.hearts);
        el('span', 'h-grey', slot, heartGreyIcon);
        el('span', 'h-red', slot, heartIcon);
        el('span', 'h-crack', slot, heartCrackIcon);
        el('span', 'h-half hl', slot, heartIcon);
        el('span', 'h-half hr', slot, heartIcon);
        this.slots.push(slot);
      }
      this.lives = -1;
    }
    if (s.lives === this.lives && s.hurtId === this.hurt) return;
    const animate = s.hurtId > this.hurt && this.hurt >= 0 && this.lives >= 0;
    this.slots.forEach((slot, i) => {
      const lost = i >= s.lives;
      const was = slot.classList.contains('lost');
      slot.classList.toggle('lost', lost);
      if (animate && lost && !was) replay(slot, 'breaking');
      else if (!lost) slot.classList.remove('breaking');
    });
    this.lives = s.lives;
    this.hurt = s.hurtId;
  }
}
