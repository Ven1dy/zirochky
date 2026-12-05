import { button, el, replay, type Component } from './dom';
import { arrowIcon, heartCrackIcon, heartGreyIcon, heartIcon, homeIcon } from './icons';
import { Badge } from './Badge';
import { Pedals } from './Pedals';
import { Speedometer } from './Speedometer';
import type { UiActions, UiState } from '../types';

/** Race overlay: score badge, home, speedometer, pedals, steering arrows. */
export class Hud implements Component {
  private badge: Badge;
  private parts: Component[];
  private hearts: HTMLElement;
  private slots: HTMLElement[] = [];
  private maxLives = 0;
  private lives = -1;
  private hurt = -1;
  private normal: boolean | null = null;

  constructor(parent: HTMLElement, actions: UiActions) {
    const root = el('div', 'hud', parent);
    const tl = el('div', 'hud-tl', root);
    this.badge = new Badge(tl, 'badge-live');
    this.hearts = el('div', 'hearts', tl);
    button('round-btn home-btn ui-hit', tl, homeIcon, 'Додому').addEventListener('click', () => {
      actions.uiClick();
      actions.back();
    });

    const steer = (cls: string, dir: -1 | 1): void => {
      const b = button(`steer ${cls} ui-hit`, root, arrowIcon, dir < 0 ? 'Ліворуч' : 'Праворуч');
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        actions.steer(dir);
      });
    };
    steer('steer-l', -1);
    steer('steer-r', 1);

    this.parts = [new Speedometer(root), new Pedals(root, actions)];
  }

  update(s: UiState, dt: number): void {
    this.badge.setValue(s.score);
    this.badge.setPop(s.scorePop);
    this.badge.setMagnet(s.magnet);
    this.updateHearts(s);
    for (const p of this.parts) p.update(s, dt);
  }

  private updateHearts(s: UiState): void {
    const normal = s.gameMode === 'normal';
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
