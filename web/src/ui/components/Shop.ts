import { t as tr } from '../../i18n';
import { HEROES } from '../../config/heroes';
import {
  DECO_SLOTS, SHOP_ITEMS, buyTarget, isUnlocked,
  type DecoSlot, type ShopItem, type ShopKind,
} from '../../config/shop';
import { DECO_SVG } from '../decoArt';
import type { UiActions, UiState } from '../types';
import { button, el, heroSrc, replay, type Component } from './dom';
import { HeroDeco } from './HeroDeco';
import { heartIcon, rainbowIcon, roadIcon, shopIcon, starIcon } from './icons';
import { DEST_ICONS, checkIcon, tripIcon } from './tripIcons';

const TABS: readonly { kind: ShopKind; name: string }[] = [
  { kind: 'hero', get name() { return tr('shop.tabHeroes'); } },
  { kind: 'deco', get name() { return tr('shop.tabDecos'); } },
  { kind: 'mode', get name() { return tr('shop.tabModes'); } },
  { kind: 'trip', get name() { return tr('shop.tabTrips'); } },
];

const SLOT_TITLES: Record<DecoSlot, string> = {
  get hat() { return tr('shop.slotHat'); },
  get back() { return tr('shop.slotBack'); },
  get trail() { return tr('shop.slotTrail'); },
};
const MODE_ICONS: Record<string, string> = { easy: rainbowIcon, normal: heartIcon, trip: tripIcon, lanes5: roadIcon(5) };
const LOCK_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.500" width="14" height="10" rx="2.500" fill="#fff" stroke="#3a2b4d" stroke-width="2.200"/>' +
  '<path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500" fill="none" stroke="#3a2b4d" stroke-width="2.200" stroke-linecap="round"/></svg>';
const SPARKS = 9;

interface Card {
  item: ShopItem;
  root: HTMLElement;
  foot: HTMLElement;
  /** Last rendered state, to skip needless DOM writes. */
  st: string;
}

/** Modal «Крамниця»: wallet, four tabs, a grid of cards to buy and (decorations) wear. */
export class ShopPanel implements Component {
  readonly button: HTMLButtonElement;
  private modal: HTMLElement;
  private body: HTMLElement;
  private panes = new Map<ShopKind, HTMLElement>();
  private tabBtns = new Map<ShopKind, HTMLButtonElement>();
  private cards = new Map<string, Card>();
  private walletEl: HTMLElement;
  private noteEl: HTMLElement;
  private prevBox: HTMLElement;
  private prevImg: HTMLImageElement;
  private prevDeco: HeroDeco;
  private prevKey = '';
  private isOpen = false;
  private tab: ShopKind = 'hero';
  private key = '';
  private shown = NaN;
  private boughtN = 0;
  private last: UiState | null = null;
  private hlTimer = 0;

  constructor(menuRoot: HTMLElement, col: HTMLElement, private actions: UiActions) {
    this.button = button('round-btn ui-hit', col, shopIcon, tr('shop.title'));
    this.button.addEventListener('click', () => {
      actions.uiClick();
      this.open();
    });

    this.modal = el('div', 'lb-modal sh-modal ui-hit', menuRoot);
    this.modal.hidden = true;
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });
    const card = el('div', 'sh-card glass', this.modal);

    const head = el('div', 'sh-head', card);
    const wallet = el('div', 'sh-wallet', head);
    el('span', 'sh-wallet-star', wallet, starIcon);
    this.walletEl = el('b', 'sh-wallet-n t-ink', wallet, '0');
    el('div', 'sh-title t-ink', head, tr('shop.title'));
    const x = button('lb-x sh-x ui-hit', head, '×', tr('shop.close'));
    x.addEventListener('click', () => this.close());

    const tabs = el('div', 'sh-tabs', card);
    const tabIcon: Record<ShopKind, string> = {
      hero: `<img src="${heroSrc('car', 0)}" alt="" draggable="false">`,
      deco: DECO_SVG.crown ?? '',
      mode: rainbowIcon,
      trip: DEST_ICONS.sea ?? tripIcon,
    };
    for (const t of TABS) {
      const b = button('sh-tab ui-hit', tabs, '');
      el('span', 'sh-tab-ic', b, tabIcon[t.kind]);
      el('span', 'sh-tab-name', b, t.name);
      b.addEventListener('click', () => {
        actions.uiClick();
        this.setTab(t.kind);
      });
      this.tabBtns.set(t.kind, b);
    }

    this.noteEl = el('div', 'sh-note', card, tr('shop.sandboxNote'));
    this.noteEl.hidden = true;

    this.body = el('div', 'sh-body', card);
    for (const t of TABS) {
      const pane = el('div', `sh-pane sh-pane-${t.kind}`, this.body);
      this.panes.set(t.kind, pane);
    }

    // Decorations: a live preview on top, then the items grouped by slot.
    const dp = this.panes.get('deco')!;
    this.prevBox = el('div', 'sh-prev', dp);
    // HeroDeco expects a box the front <img> fills (object-fit: contain), so the hero gets its own box.
    const heroBox = el('div', 'sh-prev-hero', this.prevBox);
    this.prevImg = el('img', 'sh-prev-img', heroBox);
    this.prevImg.alt = '';
    this.prevImg.draggable = false;
    this.prevDeco = new HeroDeco(heroBox);

    const runners = new Map(HEROES.map((h) => [h.id, h.run]));
    const grids = new Map<string, HTMLElement>();
    for (const slot of DECO_SLOTS) {
      el('div', 'sh-slot-title t-ink', dp, SLOT_TITLES[slot]);
      grids.set(`deco:${slot}`, el('div', 'sh-grid', dp));
    }
    for (const t of TABS) if (t.kind !== 'deco') grids.set(t.kind, el('div', 'sh-grid', this.panes.get(t.kind)!));

    for (const item of SHOP_ITEMS) {
      const grid = grids.get(item.kind === 'deco' ? `deco:${item.slot}` : item.kind);
      if (!grid) continue;
      const root = el('div', `sh-item k-${item.kind}`, grid);
      root.dataset.id = item.id;
      const pic = el('div', 'sh-pic', root);
      if (item.kind === 'hero') {
        const disc = el('span', `r-disc sh-disc ${runners.get(item.ref) ? 'runner' : 'rider'}`, pic);
        const img = el('img', '', disc);
        img.src = heroSrc(item.ref, 0);
        img.alt = '';
        img.draggable = false;
        img.loading = 'lazy';
      } else if (item.kind === 'deco') {
        pic.innerHTML = DECO_SVG[item.ref] ?? '';
      } else if (item.kind === 'mode') {
        pic.innerHTML = MODE_ICONS[item.ref] ?? '';
      } else {
        pic.innerHTML = DEST_ICONS[item.ref] ?? '';
      }
      el('div', 'sh-name', root, item.name);
      const foot = el('div', 'sh-foot', root);
      const c: Card = { item, root, foot, st: '' };
      root.addEventListener('click', () => this.tap(c));
      this.cards.set(item.id, c);
    }

    // Esc closes, ←/→ switch tabs; the keys must not reach the game behind.
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      const c = e.code;
      if (c === 'Escape') this.close();
      else if (c === 'ArrowLeft' || c === 'KeyA') this.stepTab(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') this.stepTab(1);
      else {
        // Swallow every other key too, so nothing behind the modal reacts.
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    }, true);

    this.syncTabs();
  }

  // --- public ------------------------------------------------------------------

  /** Open on a tab; `focusId` scrolls to that item and makes it flash. */
  open(kind?: ShopKind, focusId?: string): void {
    const was = this.isOpen;
    if (!was) {
      this.isOpen = true;
      this.modal.hidden = false;
      this.boughtN = this.last?.bought?.n ?? 0;
      this.shown = NaN;
    }
    if (focusId) kind = this.cards.get(focusId)?.item.kind ?? kind;
    if (kind) this.tab = kind;
    this.syncTabs();
    this.key = '';
    this.prevKey = '';
    if (this.last) this.update(this.last, 0);
    this.body.scrollTop = 0;
    this.clearFocus();
    const c = focusId ? this.cards.get(focusId) : undefined;
    if (c) {
      c.root.scrollIntoView({ block: 'center' });
      replay(c.root, 'sh-flash');
      this.hlTimer = window.setTimeout(() => c.root.classList.remove('sh-flash'), 2600);
    }
  }

  /** Close silently (the game left the menu). */
  reset(): void {
    this.isOpen = false;
    this.modal.hidden = true;
    this.clearFocus();
  }

  update(s: UiState, dt = 0.016): void {
    this.last = s;
    if (!this.isOpen) return;

    // The wallet number ticks towards the real value.
    if (this.shown !== s.wallet) {
      if (Number.isNaN(this.shown)) this.shown = s.wallet;
      else {
        const d = s.wallet - this.shown;
        const step = Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, dt * 7)));
        this.shown = Math.abs(d) <= step ? s.wallet : this.shown + Math.sign(d) * step;
      }
      this.walletEl.textContent = String(this.shown);
    }

    const sb = s.bought;
    if (sb && sb.n !== this.boughtN) {
      this.boughtN = sb.n;
      this.celebrate(sb.id);
    }

    const sig = `${this.tab}|${s.play}|${s.wallet}|${s.owned.join(',')}|${DECO_SLOTS.map((k) => s.deco[k] ?? '').join(',')}|${s.short ? `${s.short.id},${s.short.n}` : ''}|${s.pick}`;
    if (sig === this.key) return;
    this.key = sig;
    this.render(s);
  }

  // --- internals ---------------------------------------------------------------

  private close(): void {
    this.actions.uiClick();
    this.reset();
  }

  private clearFocus(): void {
    window.clearTimeout(this.hlTimer);
    for (const c of this.cards.values()) c.root.classList.remove('sh-flash');
  }

  private setTab(kind: ShopKind): void {
    if (kind === this.tab) return;
    this.tab = kind;
    this.body.scrollTop = 0;
    this.clearFocus();
    this.syncTabs();
    if (this.last) this.update(this.last, 0);
  }

  private stepTab(dir: -1 | 1): void {
    const i = TABS.findIndex((t) => t.kind === this.tab);
    const n = TABS[i + dir];
    if (!n) return;
    this.actions.uiClick();
    this.setTab(n.kind);
  }

  private syncTabs(): void {
    for (const t of TABS) {
      this.tabBtns.get(t.kind)!.classList.toggle('on', t.kind === this.tab);
      this.panes.get(t.kind)!.hidden = t.kind !== this.tab;
    }
  }

  private tap(c: Card): void {
    const s = this.last;
    if (!s) return;
    const t = buyTarget(s, c.item);
    if (!isUnlocked(s, t.id)) {
      if (!this.actions.buy(t.id)) replay(c.root, 'sh-nope');
    } else if (c.item.kind === 'deco') {
      this.actions.toggleDeco(c.item.ref);
    } else {
      replay(c.root, 'sh-wig');
    }
  }

  private render(s: UiState): void {
    this.noteEl.hidden = s.play !== 'sandbox';
    const worn = new Set(DECO_SLOTS.map((k) => s.deco[k]).filter(Boolean));

    for (const c of this.cards.values()) {
      const { item } = c;
      if (item.kind !== this.tab) continue;
      const t = buyTarget(s, item);
      const open = isUnlocked(s, t.id);
      const on = item.kind === 'deco' && worn.has(item.ref);
      const afford = s.wallet >= t.price;
      const need = s.short && s.short.id === t.id && !afford ? t.price - s.wallet : 0;
      const st = open ? (item.kind === 'deco' ? (on ? 'on' : 'own') : 'own') : afford ? 'buy' : `poor${need}`;
      if (st === c.st) continue;
      c.st = st;
      const r = c.root;
      r.classList.toggle('is-owned', open);
      r.classList.toggle('is-buy', st === 'buy');
      r.classList.toggle('is-poor', st.startsWith('poor'));
      r.classList.toggle('is-on', on);
      c.foot.replaceChildren();
      if (open && item.kind === 'deco') {
        el('span', `sh-btn ${on ? 'off' : 'wear'}`, c.foot, on ? tr('shop.unequip') : tr('shop.equip'));
      } else if (open) {
        el('span', 'sh-check', c.foot, checkIcon);
      } else {
        const p = el('span', `sh-price ${afford ? 'go' : 'lock'}`, c.foot);
        if (!afford) el('i', 'sh-lock', p, LOCK_SVG);
        el('b', '', p, `★ ${t.price}`);
        if (need > 0) el('span', 'sh-need', c.foot, tr('shop.needMore', { n: need }));
      }
    }

    if (this.tab === 'deco') this.renderPreview(s);
  }

  private renderPreview(s: UiState): void {
    const hero = s.heroes[s.pick];
    if (!hero) return;
    const k = `${hero.id}|${DECO_SLOTS.map((d) => s.deco[d] ?? '').join(',')}`;
    if (k === this.prevKey) return;
    this.prevKey = k;
    this.prevImg.src = heroSrc(hero.id, 0);
    this.prevDeco.set(hero.id, s.deco);
  }

  /** Happy bounce and a burst of sparkles on the bought card. */
  private celebrate(id: string): void {
    const c = this.cards.get(id);
    if (!c) return;
    if (c.item.kind !== this.tab) return;
    replay(c.root, 'sh-bounce');
    const burst = el('div', 'sh-burst', c.root);
    for (let i = 0; i < SPARKS; i++) {
      const a = (i / SPARKS) * Math.PI * 2 + Math.random() * 0.5;
      const d = 5 + Math.random() * 4;
      const sp = el('i', 'sh-spark', burst, '★');
      sp.style.setProperty('--dx', `${Math.cos(a) * d}`);
      sp.style.setProperty('--dy', `${Math.sin(a) * d}`);
      sp.style.setProperty('--sc', `${0.6 + Math.random() * 0.8}`);
      sp.style.animationDelay = `${Math.random() * 0.1}s`;
    }
    window.setTimeout(() => burst.remove(), 1100);
  }
}
