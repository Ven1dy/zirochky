/**
 * «Проходження» bits shared by the menu: lock / price tags on heroes, modes and trips, and the icons of
 * the play-style switch. Prices and unlock rules live in config/shop.ts.
 */

import { el } from './dom';
import { starIcon } from './icons';

const INK = '#3a2b4d';
const stroke = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const wrap = (body: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;

/** A chunky golden padlock. */
export const lockIcon = wrap(
  `<path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>` +
    `<path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="#c9c2d6" stroke-width="2" stroke-linecap="round"/>` +
    `<rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="#ffc93c" ${stroke}/>` +
    `<circle cx="12" cy="15.2" r="1.7" fill="${INK}"/><path d="M12 15.5v2.6" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M7 12.6h4" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`,
);

/** «Проходження»: steps up to a star. */
export const storyIcon = wrap(
  `<path d="M2.5 21.5h19v-4h-5v-4h-5v-4h-4v8h-5z" fill="#7fd6ff" ${stroke}/>` +
    `<path d="M15.5 2.2l1.4 2.9 3.2.4-2.3 2.2.6 3.2-2.9-1.6-2.9 1.6.6-3.2-2.3-2.2 3.2-.4z" fill="#ffd23f" ${stroke} stroke-width="1.6"/>`,
);

/** «Пісочниця»: a bucket and a spade. */
export const sandboxIcon = wrap(
  `<path d="M3 21.5c2-2.6 16-2.6 18 0z" fill="#ffd89a" ${stroke}/>` +
    `<path d="M5.5 9.5h9l-1.3 10h-6.4z" fill="#ff6f8e" ${stroke}/>` +
    `<path d="M6.5 9.5c0-4 7-4 7 0" fill="none" ${stroke}/>` +
    `<path d="M7 12.5h6" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>` +
    `<path d="M18.5 3v10" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>` +
    `<path d="M18.5 3v10" stroke="#a0703c" stroke-width="1.4" stroke-linecap="round"/>` +
    `<path d="M16.3 13h4.4l-.6 4.5c-.4 1.6-2.8 1.6-3.2 0z" fill="#3cb4ff" ${stroke}/>`,
);

/** «★ 40» price pill with an optional padlock (DOM). `set` only touches the DOM when something changed. */
export class PriceTag {
  readonly root: HTMLElement;
  private num: HTMLElement;
  private key = '';

  constructor(parent: HTMLElement, cls = '') {
    this.root = el('span', `price-tag ${cls}`, parent);
    el('span', 'pt-lock', this.root, lockIcon);
    el('span', 'pt-star', this.root, starIcon);
    this.num = el('b', 'pt-num t-ink', this.root);
    this.root.hidden = true;
  }

  /** price <= 0 hides the tag; `rich` = the wallet covers it (bright, pulsing). */
  set(price: number, rich: boolean): void {
    const key = `${price}|${rich}`;
    if (key === this.key) return;
    this.key = key;
    this.root.hidden = price <= 0;
    this.num.textContent = String(price);
    this.root.classList.toggle('rich', rich);
  }
}
