import { t } from '../../i18n';
import { button, el } from './dom';
import { arrowIcon, brakeIcon, gasIcon, starIcon } from './icons';

const INK = '#3a2b4d';
const stroke = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;

/** A traffic cone: «об'їжджай перешкоди». */
const coneIcon =
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">` +
  `<path d="M3 20.5h18v-2.6H3z" fill="#ff8a3d" ${stroke}/>` +
  `<path d="M9.6 3.5h4.8l3.6 14.4H6z" fill="#ff8a3d" ${stroke}/>` +
  `<path d="M8.6 9.2h6.8M7.4 14h9.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` +
  `</svg>`;

/** Left/right chevrons side by side (arrowIcon points left; the right one is mirrored in CSS). */
const steerIcon = `<span class="ht-steer"><span>${arrowIcon}</span><span class="ht-r">${arrowIcon}</span></span>`;

/** Gas over brake, like the pedals on the right of the race screen. */
const pedalsIcon = `<span class="ht-pedals"><span>${gasIcon}</span><span>${brakeIcon}</span></span>`;

const rows = (): readonly [icon: string, text: string][] => [
  [steerIcon, t('ui.howSteer')],
  [pedalsIcon, t('ui.howPedals')],
  [starIcon, t('ui.howStars')],
  [coneIcon, t('ui.howCones')],
];

/** Keyboard cheat sheet: the «Клавіші» tab. */
const keyRows = (): readonly [keys: string, text: string][] => [
  ['← →', t('ui.keyArrows')],
  ['↑ ↓', t('ui.keyUpDown')],
  [t('ui.keySpaceName'), t('ui.keySpace')],
  ['Esc', t('ui.keyEsc')],
  ['M / N', t('ui.keyMusic')],
  ['L', t('ui.keyLanes')],
];

/**
 * «Як грати» card on the right of the menu. Two tabs: the picture rules for kids, and «Клавіші»,
 * the full keyboard list for grown-ups (the tab switch is hidden on touch screens).
 */
export class HowTo {
  constructor(parent: HTMLElement) {
    const root = el('div', 'howto glass', parent);
    const tabs = el('div', 'ht-tabs', root);
    const basic = el('div', 'ht-page', root);
    const keys = el('div', 'ht-page ht-keys', root);
    keys.hidden = true;

    const tab = (text: string, page: HTMLElement): HTMLButtonElement => {
      const b = button('ht-tab t-ink ui-hit', tabs, text);
      b.addEventListener('click', () => {
        for (const t of tabs.children) t.classList.toggle('on', t === b);
        basic.hidden = page !== basic;
        keys.hidden = page !== keys;
      });
      return b;
    };
    tab(t('ui.howTitle'), basic).classList.add('on');
    tab(t('ui.howKeysTab'), keys);

    for (const [icon, text] of rows()) {
      const row = el('div', 'ht-row', basic);
      el('span', 'ht-ico', row, icon);
      el('span', 'ht-txt', row, text);
    }
    for (const [k, text] of keyRows()) {
      el('span', 'ht-k', keys, k);
      el('span', 'ht-kt', keys, text);
    }
  }
}
