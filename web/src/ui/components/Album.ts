import { t } from '../../i18n';
import { BIOME_NAMES } from '../../config/biomes';
import { STICKERS, type StickerDef } from '../../config/stickers';
import { TRIPS } from '../../config/trips';
import type { SeasonId } from '../../config/themes';
import { StickerPic } from '../stickerArt';
import type { UiActions, UiState } from '../types';
import { button, el, replay, type Component } from './dom';
import { albumIcon } from './icons';
import { appRect, toApp } from '../../core/Orient';
import { DEST_ICONS } from './tripIcons';

interface Cell {
  def: StickerDef;
  root: HTMLElement;
  pic: StickerPic;
  found: boolean;
  /** Page index in the book. */
  page: number;
}

interface Section {
  cells: Cell[];
  /** «2/8» badges on its pages (none for a whole part such as «Подорожі»). */
  badges: HTMLElement[];
  /** The count in its contents chip. */
  chip: HTMLElement;
}

/** Ribbon colour per biome page (BIOME_NAMES order), then the seasonal and the rare page. */
const BIOME_COLORS = [
  '#5cc94f', '#2f9a55', '#7d93c4', '#3aa8e6', '#ec9450', '#e2b630',
  '#8b7cf0', '#2b82d6', '#df6d3d', '#b56ef5', '#ff7fbf',
];
const SEASON_COLOR = '#4fb8f0';
const RARE_COLOR = '#f2a900';
/** «Подорожі»: the part's chip and intro page, then a ribbon colour per destination (fallback for new ones). */
const TRIPS_COLOR = '#ff8a5c';
const TRIP_COLORS: Record<string, string> = {
  grandma: '#e57b9a', sea: '#3aa8e6', castle: '#8b7cf0', candy: '#ff7fbf', farm: '#7cbf3f',
  shop: '#ec9450', park: '#e2b630', space: '#5b6fd6', zoo: '#5fae4e', aqua: '#2fc0c8',
};
const TRIP_FALLBACK = ['#4fb8f0', '#df6d3d', '#b56ef5', '#2f9a55'];
const seasonHint = (s: SeasonId): string =>
  t(({ winter: 'stickers.hintWinter', spring: 'stickers.hintSpring', summer: 'stickers.hintSummer', autumn: 'stickers.hintAutumn' } as const)[s]);

const arrow = (d: string): string =>
  `<svg viewBox="0 0 40 40"><path d="${d}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PREV_SVG = arrow('M24 8 L12 20 L24 32');
const NEXT_SVG = arrow('M16 8 L28 20 L16 32');

/** Stickers per page: a biome (8) fills a spread. */
const PER_PAGE = 4;
/** Stickers fanned out on the cover. */
const COVER_PICS = ['ladybug', 'gold_star', 'unicorn'];
const TURN_MS = 520;
const SWIPE_PX = 36;

/**
 * Modal «Мої наліпки»: a book filling the screen. A spread of two pages in landscape, one page in
 * portrait. Page 0 is the cover with the totals, page 1 the contents, then four stickers a page: a
 * spread per biome, the seasonal stickers and the golden star. Turn with the arrows, a swipe or ←/→.
 */
export class AlbumPanel implements Component {
  readonly button: HTMLButtonElement;
  private modal: HTMLElement;
  private book: HTMLElement;
  private spread: HTMLElement;
  private slotL: HTMLElement;
  private slotR: HTMLElement;
  private prevBtn: HTMLButtonElement;
  private nextBtn: HTMLButtonElement;
  private count: HTMLElement;
  private bar: HTMLElement;
  private stars: HTMLElement;
  private pages: HTMLElement[] = [];
  private sections: Section[] = [];
  private cells: Cell[] = [];
  private coverPics: StickerPic[] = [];
  /** Lazy pics by page index: baked only when their page is (nearly) on screen. */
  private pagePics: StickerPic[][] = [];

  private addPic(page: number, pic: StickerPic): void {
    this.coverPics.push(pic);
    (this.pagePics[page] ??= []).push(pic);
  }

  /** Ask for the pics of the visible pages first, then the neighbouring spreads. */
  private wantAround(): void {
    const per = this.two ? 2 : 1;
    const lo = Math.max(0, this.page - per);
    const hi = Math.min(this.pages.length - 1, this.page + per * 2 - 1);
    for (let i = this.page; i < this.page + per; i++) for (const p of this.pagePics[i] ?? []) p.want();
    for (let i = lo; i <= hi; i++) for (const p of this.pagePics[i] ?? []) p.want();
  }
  private isOpen = false;
  private key = '';
  /** First visible page (always even on a two-page spread). */
  private page = 0;
  private two = true;
  /** Ends the running page turn at once (null when no turn is running). */
  private finishTurn: (() => void) | null = null;
  private swipeX = NaN;
  private swipeY = 0;
  private swiped = false;
  private newDot: HTMLElement;
  private last: UiState | null = null;

  constructor(menuRoot: HTMLElement, col: HTMLElement, private actions: UiActions) {
    this.button = button('round-btn album-btn ui-hit', col, albumIcon, t('stickers.albumTitle'));
    this.newDot = el('span', 'new-dot t-ink', this.button, '★');
    this.newDot.hidden = true;
    this.button.addEventListener('click', () => {
      actions.uiClick();
      this.setOpen(true);
    });

    this.modal = el('div', 'lb-modal bk-modal ui-hit', menuRoot);
    this.modal.hidden = true;
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    this.book = el('div', 'bk', this.modal);
    this.spread = el('div', 'bk-spread', this.book);
    this.slotL = el('div', 'bk-slot bk-l', this.spread);
    this.slotR = el('div', 'bk-slot bk-r', this.spread);
    el('div', 'bk-spine', this.spread);

    this.prevBtn = button('bk-nav bk-prev ui-hit', this.book, PREV_SVG, t('stickers.back'));
    this.nextBtn = button('bk-nav bk-next ui-hit', this.book, NEXT_SVG, t('stickers.next'));
    this.prevBtn.addEventListener('click', () => this.step(-1));
    this.nextBtn.addEventListener('click', () => this.step(1));
    const x = button('lb-x bk-x ui-hit', this.book, '×', t('stickers.close'));
    x.addEventListener('click', () => this.close());

    // --- cover: title, totals ---
    const cover = this.newPage('bk-cover-page');
    el('div', 'bk-title t-ink', cover, t('stickers.albumTitle'));
    const fan = el('div', 'bk-fan', cover);
    for (const id of COVER_PICS) this.addPic(0, new StickerPic(fan, id, '', true));
    const tally = el('div', 'bk-tally', cover);
    this.count = el('span', 'bk-count t-ink', tally);
    const st = el('span', 'bk-stars t-ink', tally);
    el('i', 'lb-star', st, '★');
    this.stars = el('b', '', st);
    const track = el('div', 'bk-bar', cover);
    this.bar = el('i', '', track);

    // --- contents ---
    const contents = this.newPage('bk-toc-page');
    const tocHead = el('div', 'bk-head', contents);
    el('span', 'bk-ribbon t-ink', tocHead, t('stickers.contents'));
    const toc = el('div', 'bk-toc', contents);

    // --- four stickers a page ---
    const section = (title: string, color: string, defs: StickerDef[], into = toc, chipName = title, icon = ''): Cell[] => {
      if (!defs.length) return [];
      const first = this.pages.length;
      const badges: HTMLElement[] = [];
      const cells: Cell[] = [];
      for (let k = 0; k < defs.length; k += PER_PAGE) {
        const chunk = defs.slice(k, k + PER_PAGE);
        const page = this.newPage();
        page.style.setProperty('--sec', color);
        const head = el('div', 'bk-head', page);
        el('span', 'bk-ribbon t-ink', head, title);
        badges.push(el('span', 'bk-badge', head));
        const grid = el('div', `bk-cells n${chunk.length}`, page);
        for (const d of chunk) cells.push(this.cell(grid, d, this.pages.length - 1));
      }
      this.cells.push(...cells);

      this.chip(into, color, chipName, icon, first, cells, badges);
      return cells;
    };
    BIOME_NAMES.forEach((n, i) =>
      section(n, BIOME_COLORS[i] ?? SEASON_COLOR, STICKERS.filter((s) => s.biome === i && !s.season && !s.rare)),
    );
    section(t('stickers.seasonal'), SEASON_COLOR, STICKERS.filter((s) => s.season));
    section(t('stickers.rare'), RARE_COLOR, STICKERS.filter((s) => s.rare));

    // --- «Подорожі»: arrival gifts, a spread of the intro and the destinations, then a spread per destination ---
    if (STICKERS.some((s) => s.trip)) {
      if (this.pages.length % 2) this.newPage('bk-blank');
      const intro = this.newPage('bk-trips-page');
      const introAt = this.pages.length - 1;
      intro.style.setProperty('--sec', TRIPS_COLOR);
      el('span', 'bk-ribbon t-ink', el('div', 'bk-head', intro), t('stickers.trips'));
      const fan = el('div', 'bk-fan', intro);
      for (const t of TRIPS.slice(0, 3)) {
        const first = STICKERS.find((s) => s.trip === t.id);
        if (first) this.addPic(introAt, new StickerPic(fan, first.id, '', true));
      }
      el('div', 'bk-trips-hint t-ink', intro, t('stickers.tripsHint'));
      const list = this.newPage('bk-toc-page');
      list.style.setProperty('--sec', TRIPS_COLOR);
      el('span', 'bk-ribbon t-ink', el('div', 'bk-head', list), t('stickers.tripsList'));
      const tripToc = el('div', 'bk-toc', list);
      const all: Cell[] = [];
      TRIPS.forEach((t, i) => {
        const color = TRIP_COLORS[t.id] ?? TRIP_FALLBACK[i % TRIP_FALLBACK.length];
        all.push(...section(t.title, color, STICKERS.filter((s) => s.trip === t.id), tripToc, t.short, DEST_ICONS[t.id] ?? ''));
      });
      this.chip(toc, TRIPS_COLOR, t('stickers.trips'), '', introAt, all);
    }
    this.pages.forEach((p, i) => el('span', 'bk-num', p, String(i + 1)));
    // swipe to turn
    this.book.addEventListener('pointerdown', (e) => {
      const p = toApp(e.clientX, e.clientY);
      this.swipeX = p.x;
      this.swipeY = p.y;
      this.swiped = false;
    });
    this.book.addEventListener('pointerup', (e) => {
      const p = toApp(e.clientX, e.clientY);
      const dx = p.x - this.swipeX;
      const dy = p.y - this.swipeY;
      this.swipeX = NaN;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
        this.swiped = true;
        this.step(dx < 0 ? 1 : -1);
      }
    });
    this.book.addEventListener('pointercancel', () => (this.swipeX = NaN));
    // A swipe that ends on a sticker must not also tap it.
    this.book.addEventListener('click', (e) => {
      if (this.swiped) {
        this.swiped = false;
        e.stopPropagation();
      }
    }, true);

    // ←/→ turn, Esc closes; the keys must not reach the hero picker behind the book.
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      const c = e.code;
      if (c === 'ArrowLeft' || c === 'KeyA') this.step(-1);
      else if (c === 'ArrowRight' || c === 'KeyD' || c === 'Space' || c === 'Enter') this.step(1);
      else if (c === 'Escape') this.close();
      else return;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    window.addEventListener('resize', () => {
      if (this.isOpen) this.layout();
    });
  }

  /** A contents chip: colour, name, found count; a tap turns to `page`. */
  private chip(
    into: HTMLElement, color: string, name: string, icon: string, page: number, cells: Cell[], badges: HTMLElement[] = [],
  ): void {
    const chip = button('bk-chip ui-hit', into, '');
    chip.style.setProperty('--sec', color);
    if (icon) el('span', 'bk-chip-ico', chip, icon);
    el('span', 'bk-chip-name', chip, name);
    const n = el('span', 'bk-chip-n', chip);
    chip.addEventListener('click', () => {
      if (this.swiped) return;
      this.actions.uiClick();
      this.turnTo(page);
    });
    this.sections.push({ cells, badges, chip: n });
  }

  private newPage(cls = ''): HTMLElement {
    const p = el('div', `bk-page ${cls}`);
    this.pages.push(p);
    return p;
  }

  private cell(grid: HTMLElement, def: StickerDef, page: number): Cell {
    const root = el('button', 'al-cell bk-cell', grid);
    root.type = 'button';
    root.tabIndex = -1;
    const pic = new StickerPic(root, def.id, '', true);
    (this.pagePics[page] ??= []).push(pic);
    el('span', 'al-q t-ink', root, '?');
    el('span', 'al-name', root, def.name);
    if (def.season) el('span', 'al-hint', root, seasonHint(def.season));
    el('span', 'al-new t-ink', root, '★');
    const c: Cell = { def, root, pic, found: false, page };
    root.addEventListener('click', () => {
      this.actions.uiClick();
      replay(root, c.found ? 'wig' : 'nope');
      if (c.found && root.classList.contains('fresh')) this.peel(root);
    });
    return c;
  }

  /** A new sticker's first tap: its «new» star peels off, flies up spinning and fades in a puff of sparkles. */
  private peel(root: HTMLElement): void {
    const star = root.querySelector<HTMLElement>('.al-new');
    const r = star && appRect(star.getBoundingClientRect());
    root.classList.remove('fresh');
    if (!star || !r?.width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const m = appRect(this.modal.getBoundingClientRect());
    const x = r.left - m.left;
    const y = r.top - m.top;
    const s = r.height;
    const fly = el('span', 'al-peel t-ink', this.modal, '★');
    fly.style.cssText = `left:${x}px;top:${y}px;width:${r.width}px;height:${s}px;font-size:${getComputedStyle(star).fontSize}`;
    const d = appRect(root.getBoundingClientRect()).left + root.offsetWidth / 2 > m.left + m.width / 2 ? 1 : -1; // fly outwards
    fly.animate([
      { transform: 'translate(0, 0) rotate(0deg) scale(1)' },
      // a corner lifts off the paper
      { transform: `translate(${-0.08 * s * d}px, ${0.05 * s}px) rotate(${-16 * d}deg) skewX(${14 * d}deg) scale(1.12, 0.82)`, offset: 0.16 },
      { transform: `translate(${0.15 * s * d}px, ${-0.5 * s}px) rotate(${12 * d}deg) scale(1.4)`, offset: 0.36 },
      { transform: `translate(${1.3 * s * d}px, ${-3.4 * s}px) rotate(${260 * d}deg) scale(0.5)`, opacity: 0 },
    ], { duration: 950, easing: 'cubic-bezier(0.33, 0.7, 0.45, 1)', fill: 'forwards' }).onfinish = () => fly.remove();
    // sparkles from where the star was stuck
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.6;
      const k = el('span', 'al-spark', this.modal, '✦');
      k.style.cssText = `left:${x + r.width / 2}px;top:${y + s / 2}px;font-size:${s * 0.32}px`;
      const dist = s * (0.9 + Math.random() * 0.5);
      k.animate([
        { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) scale(1) rotate(90deg)`, opacity: 0 },
      ], { duration: 520, delay: 120, easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)', fill: 'backwards' }).onfinish = () => k.remove();
    }
  }

  // --- layout ------------------------------------------------------------------

  /** Size the book to the window and pick one page or a spread. */
  private layout(): void {
    const r = appRect(this.modal.getBoundingClientRect());
    const u = Math.min(24, Math.max(3.4, Math.min(r.width, r.height) / 100));
    const cs = getComputedStyle(this.modal);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const W = r.width - padX - Math.max(56, u * 13) * 1.1; // room for the arrows half outside
    const H = r.height - padY;
    const two = W > H * 1.15;
    let w: number;
    let h: number;
    if (two) {
      w = Math.min(W, H * 2.3);
      h = Math.min(H, (w / 2) / 0.7);
    } else {
      w = Math.min(W, H * 0.95);
      h = Math.min(H, w / 0.5);
    }
    this.book.style.width = `${Math.floor(w)}px`;
    this.book.style.height = `${Math.floor(h)}px`;
    if (two !== this.two) {
      this.two = two;
      this.book.classList.toggle('single', !two);
    }
    if (two && this.page % 2) this.page--;
    this.finishTurn?.();
    this.show();
  }

  /** Put the pages of the current view into the slots. */
  private show(): void {
    this.fill(this.slotL, this.page);
    this.fill(this.slotR, this.two ? this.page + 1 : -1);
    this.navState();
  }

  private fill(slot: HTMLElement, i: number): void {
    const p = this.pages[i];
    if (p && slot.firstChild === p && slot.childNodes.length === 1) return;
    slot.replaceChildren();
    if (p) slot.appendChild(p);
    else if (this.two && slot === this.slotR) el('div', 'bk-page bk-blank', slot);
  }

  private navState(): void {
    const per = this.two ? 2 : 1;
    this.prevBtn.classList.toggle('off', this.page <= 0);
    this.nextBtn.classList.toggle('off', this.page + per >= this.pages.length);
    if (this.isOpen) this.wantAround();
  }

  // --- turning -------------------------------------------------------------------

  private step(dir: -1 | 1): void {
    const per = this.two ? 2 : 1;
    const target = this.page + dir * per;
    if (target < 0 || target >= this.pages.length) {
      replay(dir < 0 ? this.prevBtn : this.nextBtn, 'nope');
      return;
    }
    this.actions.uiClick();
    this.turnTo(target);
  }

  /** Turn to page `target` with one flying leaf (any distance). */
  private turnTo(target: number): void {
    this.finishTurn?.();
    if (this.two) target -= target % 2;
    if (target === this.page) return;
    const fwd = target > this.page;
    const snap = (i: number): HTMLElement => {
      const p = this.pages[i];
      return p ? (p.cloneNode(true) as HTMLElement) : el('div', 'bk-page bk-blank');
    };

    const leaf = el('div', 'bk-leaf');
    const front = el('div', 'bk-face bk-front', leaf);
    const back = el('div', 'bk-face bk-back', leaf);
    const shadeF = el('div', 'bk-shade', front);
    const shadeB = el('div', 'bk-shade', back);
    let from: string;
    let to: string;
    let done: () => void;

    if (this.two) {
      if (fwd) {
        leaf.classList.add('on-r');
        front.prepend(snap(this.page + 1));
        back.prepend(snap(target));
        this.fill(this.slotR, target + 1);
        [from, to] = ['rotateY(0deg)', 'rotateY(-180deg)'];
        done = () => this.fill(this.slotL, target);
      } else {
        leaf.classList.add('on-l');
        front.prepend(snap(this.page));
        back.prepend(snap(target + 1));
        this.fill(this.slotL, target);
        [from, to] = ['rotateY(0deg)', 'rotateY(180deg)'];
        done = () => this.fill(this.slotR, target + 1);
      }
    } else {
      leaf.classList.add('on-r', 'solo');
      if (fwd) {
        front.prepend(snap(this.page));
        this.fill(this.slotL, target);
        [from, to] = ['rotateY(0deg)', 'rotateY(-180deg)'];
      } else {
        front.prepend(snap(target));
        [from, to] = ['rotateY(-180deg)', 'rotateY(0deg)'];
      }
      back.prepend(el('div', 'bk-page bk-blank'));
      done = () => this.fill(this.slotL, target);
    }
    this.page = target;
    this.navState();
    this.spread.appendChild(leaf);

    const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : TURN_MS;
    const ease = 'cubic-bezier(0.45, 0.05, 0.3, 1)';
    const anim = leaf.animate([{ transform: from }, { transform: to }], { duration: ms, easing: ease, fill: 'forwards' });
    const shade = [{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }];
    shadeF.animate(shade, { duration: ms, easing: ease });
    shadeB.animate(shade, { duration: ms, easing: ease });
    const end = (): void => {
      if (this.finishTurn !== end) return;
      this.finishTurn = null;
      anim.cancel();
      leaf.remove();
      done();
    };
    this.finishTurn = end;
    anim.onfinish = end;
  }

  // --- open / close ----------------------------------------------------------------

  private close(): void {
    this.actions.uiClick();
    this.setOpen(false);
  }

  /** Close silently (mode change). */
  reset(): void {
    this.setOpen(false);
  }

  private setOpen(v: boolean): void {
    if (v === this.isOpen) return;
    this.isOpen = v;
    this.modal.hidden = !v;
    this.finishTurn?.();
    if (v) {
      // Stickers found since the album was last opened get a star, and the book opens on the newest.
      const s = this.last;
      const fresh = new Set(s ? s.stickers.slice(s.stickersSeen) : []);
      for (const c of this.cells) c.root.classList.toggle('fresh', fresh.has(c.def.id));
      const newestId = s && fresh.size ? s.stickers[s.stickers.length - 1] : '';
      this.page = this.cells.find((c) => c.def.id === newestId)?.page ?? 0;
      this.key = '';
      this.layout();
      if (fresh.size) this.actions.albumSeen();
    }
  }

  update(s: UiState): void {
    this.last = s;
    const hasNew = s.stickers.length > s.stickersSeen && !this.isOpen;
    if (this.newDot.hidden === hasNew) this.newDot.hidden = !hasNew;
    if (!this.isOpen) return;
    const key = `${s.stickers.length}|${s.totalStars}`;
    if (key !== this.key) {
      this.key = key;
      const have = new Set(s.stickers);
      let n = 0;
      for (const c of this.cells) {
        c.found = have.has(c.def.id);
        if (c.found) n++;
        c.root.classList.toggle('found', c.found);
        c.root.classList.toggle('missing', !c.found);
      }
      for (const sec of this.sections) {
        const got = sec.cells.filter((c) => c.found).length;
        const txt = `${got}/${sec.cells.length}`;
        sec.chip.textContent = txt;
        const full = got === sec.cells.length;
        for (const b of sec.badges) {
          b.textContent = txt;
          b.classList.toggle('full', full);
        }
        sec.chip.parentElement?.classList.toggle('full', full);
      }
      this.count.textContent = `${n} / ${STICKERS.length}`;
      this.bar.style.width = `${(n / STICKERS.length) * 100}%`;
      this.stars.textContent = String(s.totalStars);
    }
    for (const c of this.cells) c.pic.refresh();
    for (const pic of this.coverPics) pic.refresh();
  }
}
