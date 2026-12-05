import { t } from '../../i18n';
import { button, el, heroSrc, pressFx, replay, type Component } from './dom';
import { arrowIcon, heartIcon, playIcon, rainbowIcon, roadIcon, starIcon } from './icons';
import { AlbumPanel } from './Album';
import { LeaderboardPanel } from './Leaderboard';
import { SettingsPanel } from './Settings';
import { FullscreenButton } from './Fullscreen';
import { Badge } from './Badge';
import { Roster } from './Roster';
import { tripIcon } from './tripIcons';
import { TripPicker } from './TripPicker';
import { tripById } from '../../config/trips';
import { LANES5_ID, isUnlocked, priceOf, shopId } from '../../config/shop';
import { PriceTag, lockIcon } from './locks';
import { ShopPanel } from './Shop';
import { HeroDeco } from './HeroDeco';
import { HowTo } from './HowTo';
import type { GameMode, PlayStyle, UiActions, UiState } from '../types';

interface HeroEl {
  wrap: HTMLElement;
  img: HTMLImageElement;
  d: string;
  frame: number;
}

/** Signed distance on the ring, in -n/2..n/2. */
function ringDist(i: number, pick: number, n: number): number {
  return ((((i - pick) % n) + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
}

export class Menu implements Component {
  private root: HTMLElement;
  private title: HTMLElement;
  private playTxt: HTMLElement;
  private name: HTMLElement;
  private stage: HTMLElement;
  private heroes = new Map<number, HeroEl>();
  private bubble: HTMLElement;
  private bubbleText: HTMLElement;
  private roster: Roster;
  private badge: Badge;
  private laneBtns: Record<3 | 5, HTMLElement>;
  private board: LeaderboardPanel;
  private album: AlbumPanel;
  private settings: SettingsPanel;
  private modeBtns: Partial<Record<GameMode, HTMLElement>>;
  /** «Проходження» (the switch is in «Налаштування»): price tags on locked modes, the wallet. */
  private modeTags: Partial<Record<GameMode, PriceTag>> = {};
  /** «5 смуг» is bought in «Проходження», like a mode. */
  private laneTag!: PriceTag;
  private playIco: HTMLElement;
  private wallet: Badge;
  private playBtn: HTMLElement;
  private shortTip: HTMLElement;
  private lockSig = '';
  private shortN = 0;
  private playSt: PlayStyle | null = null;
  private shop: ShopPanel;
  /** Worn decorations over the picked hero (moves to the hero in the middle). */
  private decos = new Map<number, HeroDeco>();
  private decoOn = -1;
  private modeHint: HTMLElement;
  private tripPick: TripPicker;
  private hintTxt = '';
  private gameMode: GameMode | null = null;

  private pick = -1;
  private frame = -1;
  private say = 0;
  private bubbleOp = -1;
  private bubbleTxt = '';
  private stars = -1;
  private laneN = -1;

  constructor(parent: HTMLElement, state: UiState, private actions: UiActions) {
    const root = el('div', 'menu', parent);
    this.root = root;
    this.title = el('div', 'menu-title t-ink', root, t('ui.whoPlays'));
    this.name = el('div', 'hero-name t-ink', root);

    this.stage = el('div', 'stage', root);
    this.bubble = el('div', 'bubble', this.stage);
    this.bubbleText = el('span', '', this.bubble);

    // arrows flank the play button in one centred row
    const row = el('div', 'play-row', root);
    const arrow = (cls: string, dir: -1 | 1): void => {
      const b = button(`big-arrow ${cls} ui-hit`, row, arrowIcon, dir < 0 ? t('ui.heroPrev') : t('ui.heroNext'));
      pressFx(b);
      b.addEventListener('click', () => actions.menuStep(dir));
    };
    arrow('left', -1);

    const play = button('play-btn ui-hit', row, '', t('ui.play'));
    this.playBtn = play;
    this.playIco = el('span', 'play-ico', play, playIcon);
    this.playTxt = el('span', 'play-txt t-ink', play, t('ui.playBang'));
    play.addEventListener('click', () => {
      actions.uiClick();
      actions.start();
    });
    arrow('right', 1);
    this.shortTip = el('div', 'short-tip t-ink', root);

    this.roster = new Roster(root, state, actions);
    this.badge = new Badge(root, 'badge-menu', t('ui.record'));

    const sw = el('div', 'mode-sw', root);
    const seg = el('div', 'seg glass', sw);
    const mk = (m: GameMode, icon: string, txt: string): HTMLElement => {
      const b = button('seg-btn ui-hit', seg, '', txt);
      el('span', 'seg-ico', b, icon);
      // a locked mode shows only a small padlock over its icon (the panel keeps its width)
      el('span', 'seg-lock', b, lockIcon);
      el('span', 't-ink', b, txt);
      // the price pops out beside the button on a tap without enough stars, then fades
      const tag = new PriceTag(b, 'seg-tag');
      this.modeTags[m] = tag;
      b.addEventListener('click', () => {
        actions.uiClick();
        // «Проходження»: a locked mode is bought on the first tap (or shakes when there aren't enough stars).
        if (actions.buy(shopId('mode', m))) actions.setGameMode(m);
        else {
          replay(b, 'nope');
          replay(tag.root, 'show');
        }
      });
      return b;
    };
    this.modeBtns = {
      easy: mk('easy', rainbowIcon, t('ui.modeEasy')), normal: mk('normal', heartIcon, t('ui.modeNormal')), trip: mk('trip', tripIcon, t('ui.modeTrip')),
    };
    this.modeHint = el('div', 'seg-hint t-ink', sw);

    // lanes: a road with 3 or 5 lanes, same look as the modes
    const lseg = el('div', 'seg lane-seg glass', sw);
    const lane = (n: 3 | 5): HTMLElement => {
      const b = button('seg-btn ui-hit', lseg, '', n === 3 ? t('ui.lanes3') : t('ui.lanes5'));
      el('span', 'seg-ico lane-ico', b, roadIcon(n));
      el('span', 't-ink lane-n', b, String(n));
      if (n === 5) {
        el('span', 'seg-lock', b, lockIcon);
        this.laneTag = new PriceTag(b, 'seg-tag');
      }
      b.addEventListener('click', () => {
        actions.uiClick();
        // «Проходження»: the wide road is bought on the first tap, like a locked mode.
        if (n === 3 || actions.buy(LANES5_ID)) actions.setLanes(n);
        else {
          replay(b, 'nope');
          replay(this.laneTag.root, 'show');
        }
      });
      return b;
    };
    this.laneBtns = { 3: lane(3), 5: lane(5) };
    this.tripPick = new TripPicker(root, actions);
    new HowTo(root);

    // music and FPS live in «Налаштування»
    const col = el('div', 'side-col', root);
    this.shop = new ShopPanel(root, col, actions);
    // The wallet sits on the shop button as a «★ 235» pill: one icon, a tap opens the shop.
    this.wallet = new Badge(this.shop.button, 'badge-wallet');

    this.board = new LeaderboardPanel(root, col, actions);
    this.album = new AlbumPanel(root, col, actions);
    this.settings = new SettingsPanel(root, col, actions);
    new FullscreenButton(col, actions);
  }

  /** «Налаштування» is up: kept open across a language switch (the UI is rebuilt under it). */
  get settingsOpen(): boolean {
    return this.settings.opened;
  }

  openSettings(): void {
    this.settings.open();
  }

  closePanel(): void {
    this.board.reset();
    this.album.reset();
    this.settings.reset();
    this.shop.reset();
  }

  private heroEl(i: number, s: UiState): HeroEl {
    let h = this.heroes.get(i);
    if (h) return h;
    const wrap = el('div', 'hero');
    const img = el('img', '', wrap);
    img.src = heroSrc(s.heroes[i].id, 0);
    img.alt = s.heroes[i].name;
    img.draggable = false;
    h = { wrap, img, d: '', frame: 0 };
    wrap.addEventListener('click', () => {
      const d = Number(wrap.dataset.d);
      if (d === 0) this.actions.start();
      else if (d === -1 || d === 1) this.actions.menuStep(d);
    });
    this.stage.appendChild(wrap);
    this.heroes.set(i, h);
    return h;
  }

  update(s: UiState, dt: number): void {
    const n = s.heroes.length;
    const frame = Math.floor(s.clock * 3) % 4;
    if (s.pick !== this.pick) {
      this.pick = s.pick;
      const hero = s.heroes[s.pick];
      this.name.textContent = hero.name;
      replay(this.name, 'bump');
      for (let i = 0; i < n; i++) {
        const d = ringDist(i, s.pick, n);
        if (Math.abs(d) > 2 && !this.heroes.has(i)) continue;
        const h = this.heroEl(i, s);
        const ds = Math.abs(d) <= 2 ? String(d) : d < 0 ? 'fl' : 'fr';
        if (ds !== h.d) {
          h.d = ds;
          h.wrap.dataset.d = ds;
        }
        if (d !== 0 && h.frame !== 0) {
          h.frame = 0;
          h.img.src = heroSrc(s.heroes[i].id, 0);
        }
      }
      this.frame = -1;
    }
    if (frame !== this.frame) {
      this.frame = frame;
      const h = this.heroes.get(s.pick);
      if (h && h.frame !== frame) {
        h.frame = frame;
        h.img.src = heroSrc(s.heroes[s.pick].id, frame);
      }
    }

    // speech bubble
    const hs = s.heroes[s.pick];
    if (hs.say !== this.bubbleTxt) {
      this.bubbleTxt = hs.say;
      this.bubbleText.textContent = hs.say;
    }
    if (s.sayT > this.say + 0.01 || (s.sayT > 0 && this.say <= 0)) replay(this.bubble, 'show');
    this.say = s.sayT;
    const op = s.sayT <= 0 ? 0 : Math.round(Math.min(1, s.sayT / 0.3) * 20) / 20;
    if (op !== this.bubbleOp) {
      this.bubbleOp = op;
      this.bubble.style.opacity = String(op);
    }

    this.roster.update(s);
    this.board.update(s);
    this.album.update(s);
    this.settings.update(s);
    this.shop.update(s, dt);
    this.updateDeco(s);
    if (s.gameMode !== this.gameMode) {
      this.gameMode = s.gameMode;
      this.stars = -1;
      for (const [m, b] of Object.entries(this.modeBtns)) b.classList.toggle('on', s.gameMode === m);
      // «Подорож» turns the middle of the menu into its own page: «Куди їдемо?» + destination cards
      const trip = s.gameMode === 'trip';
      this.root.classList.toggle('trip-on', trip);
      this.title.textContent = trip ? t('ui.whereTo') : t('ui.whoPlays');
      this.playTxt.textContent = trip ? t('ui.go') : t('ui.playBang');
      this.lockSig = '';
      replay(this.title, 'bump');
    }
    const hint =
      s.gameMode === 'easy' ? t('ui.hintEasy')
      : s.gameMode === 'trip' ? tripById(s.tripDest).hint
      : t('ui.hintNormal');
    if (hint !== this.hintTxt) {
      this.hintTxt = hint;
      this.modeHint.textContent = hint;
    }
    this.tripPick.update(s);
    this.updateLocks(s);
    this.badge.setValue(s.bestStars);
    if (s.bestStars !== this.stars) {
      this.stars = s.bestStars;
      this.badge.root.hidden = s.bestStars <= 0 || s.gameMode === 'trip';
    }

    if (s.lanes !== this.laneN) {
      this.laneN = s.lanes;
      this.laneBtns[3].classList.toggle('on', s.lanes === 3);
      this.laneBtns[5].classList.toggle('on', s.lanes === 5);
    }
    void dt;
  }

  /** The worn decorations ride on the hero in the middle of the stage (one overlay per hero box). */
  private updateDeco(s: UiState): void {
    const h = this.heroes.get(s.pick);
    if (!h) return;
    if (this.decoOn !== s.pick) {
      this.decos.get(this.decoOn)?.set(s.heroes[this.decoOn].id, {});
      this.decoOn = s.pick;
    }
    let d = this.decos.get(s.pick);
    if (!d) this.decos.set(s.pick, (d = new HeroDeco(h.wrap)));
    d.set(s.heroes[s.pick].id, s.deco);
  }

  /** «Проходження»: price tags, the play button turning into «★ 40» for a locked hero, the wallet, the hint. */
  private updateLocks(s: UiState): void {
    if (s.play !== this.playSt) {
      this.playSt = s.play;
      this.wallet.root.hidden = s.play === 'sandbox';
    }
    this.wallet.setValue(s.wallet);
    const heroId = shopId('hero', s.heroes[s.pick].id);
    const sig = `${s.play}|${s.wallet}|${s.owned.length}|${s.pick}`;
    if (sig !== this.lockSig) {
      this.lockSig = sig;
      for (const [m, tag] of Object.entries(this.modeTags) as [GameMode, PriceTag][]) {
        const id = shopId('mode', m);
        const locked = !isUnlocked(s, id);
        tag.set(locked ? priceOf(id) : 0, s.wallet >= priceOf(id));
        this.modeBtns[m]?.classList.toggle('locked', locked);
        this.modeBtns[m]?.classList.toggle('rich', locked && s.wallet >= priceOf(id));
      }
      const laneLocked = !isUnlocked(s, LANES5_ID);
      const lanePrice = priceOf(LANES5_ID);
      this.laneTag.set(laneLocked ? lanePrice : 0, s.wallet >= lanePrice);
      this.laneBtns[5].classList.toggle('locked', laneLocked);
      this.laneBtns[5].classList.toggle('rich', laneLocked && s.wallet >= lanePrice);
      const locked = !isUnlocked(s, heroId);
      const price = priceOf(heroId);
      const rich = s.wallet >= price;
      for (const [i, h] of this.heroes) h.wrap.classList.toggle('locked', !isUnlocked(s, shopId('hero', s.heroes[i].id)));
      this.playBtn.classList.toggle('buy', locked);
      this.playBtn.classList.toggle('poor', locked && !rich);
      this.playTxt.textContent = locked ? String(price) : s.gameMode === 'trip' ? t('ui.go') : t('ui.playBang');
      this.playIco.innerHTML = locked ? starIcon : playIcon;
      this.playBtn.setAttribute('aria-label', locked ? t('ui.buyFor', { n: price }) : t('ui.play'));
    }
    if (s.short && s.short.n !== this.shortN) {
      const first = this.shortN === 0 && s.short.n > 1;
      this.shortN = s.short.n;
      if (!first) {
        this.shortTip.textContent = t('ui.shortTip', { n: s.short.need });
        replay(this.shortTip, 'show');
        if (s.short.id === heroId) replay(this.playBtn, 'nope');
      }
    }
  }
}
