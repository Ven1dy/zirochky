import { button, el, heroSrc, replay, type Component } from './dom';
import { arrowIcon, heartIcon, lanesIcon, noteIcon, playIcon, rainbowIcon } from './icons';
import { LeaderboardPanel } from './Leaderboard';
import { Badge } from './Badge';
import { Roster } from './Roster';
import type { GameMode, UiActions, UiState } from '../types';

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
  private chip: HTMLElement;
  private name: HTMLElement;
  private stage: HTMLElement;
  private heroes = new Map<number, HeroEl>();
  private bubble: HTMLElement;
  private bubbleText: HTMLElement;
  private roster: Roster;
  private badge: Badge;
  private music: HTMLElement;
  private fps: HTMLElement;
  private lanes: HTMLElement;
  private lanesTxt: HTMLElement;
  private board: LeaderboardPanel;
  private modeBtns: Record<GameMode, HTMLElement>;
  private modeHint: HTMLElement;
  private gameMode: GameMode | null = null;

  private pick = -1;
  private frame = -1;
  private say = 0;
  private bubbleOp = -1;
  private bubbleTxt = '';
  private stars = -1;
  private musicOn: boolean | null = null;
  private fpsCap = -1;
  private laneN = -1;

  constructor(parent: HTMLElement, state: UiState, private actions: UiActions) {
    const root = el('div', 'menu', parent);
    el('div', 'menu-title t-ink', root, 'Ким граємо?');
    this.chip = el('div', 'chip t-ink', root);
    this.name = el('div', 'hero-name t-ink', root);

    this.stage = el('div', 'stage', root);
    this.bubble = el('div', 'bubble', this.stage);
    this.bubbleText = el('span', '', this.bubble);

    const arrow = (cls: string, dir: -1 | 1): void => {
      button(`big-arrow ${cls} ui-hit`, root, arrowIcon, dir < 0 ? 'Попередній' : 'Наступний').addEventListener(
        'click',
        () => actions.menuStep(dir),
      );
    };
    arrow('left', -1);
    arrow('right', 1);

    const play = button('play-btn ui-hit', root, '', 'Грати');
    el('span', 'play-ico', play, playIcon);
    el('span', 'play-txt t-ink', play, 'Грати!');
    play.addEventListener('click', () => {
      actions.uiClick();
      actions.start();
    });

    this.roster = new Roster(root, state, actions);
    this.badge = new Badge(root, 'badge-menu', 'Рекорд');

    const sw = el('div', 'mode-sw', root);
    const seg = el('div', 'seg glass', sw);
    const mk = (m: GameMode, icon: string, txt: string): HTMLElement => {
      const b = button('seg-btn ui-hit', seg, '', txt);
      el('span', 'seg-ico', b, icon);
      el('span', 't-ink', b, txt);
      b.addEventListener('click', () => {
        actions.uiClick();
        actions.setGameMode(m);
      });
      return b;
    };
    this.modeBtns = { easy: mk('easy', rainbowIcon, 'Легка'), normal: mk('normal', heartIcon, 'На рекорд') };
    this.modeHint = el('div', 'seg-hint t-ink', sw);

    const col = el('div', 'side-col', root);
    const mb = button('round-btn ui-hit', col, noteIcon, 'Музика');
    mb.addEventListener('click', () => {
      actions.uiClick();
      actions.toggleMusic();
    });
    this.music = mb;
    const fb = button('round-btn txt-btn ui-hit', col, '', 'FPS');
    fb.addEventListener('click', () => {
      actions.uiClick();
      actions.cycleFps();
    });
    this.fps = el('span', 't-ink', fb);
    const lb = button('round-btn txt-btn ui-hit', col, '', 'Смуги');
    lb.addEventListener('click', () => {
      actions.uiClick();
      actions.cycleLanes();
    });
    el('span', 'lane-ico', lb, lanesIcon);
    this.lanesTxt = el('span', 't-ink', lb);
    this.lanes = lb;
    this.board = new LeaderboardPanel(root, col, actions);
  }

  closePanel(): void {
    this.board.reset();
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
      this.chip.textContent = hero.run ? 'Бігати' : 'Їхати';
      this.chip.classList.toggle('run', hero.run);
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
    if (s.gameMode !== this.gameMode) {
      this.gameMode = s.gameMode;
      this.modeBtns.easy.classList.toggle('on', s.gameMode === 'easy');
      this.modeBtns.normal.classList.toggle('on', s.gameMode === 'normal');
      this.modeHint.textContent = s.gameMode === 'easy' ? 'зірочки не губляться' : '3 серця — і гру закінчено';
    }
    this.badge.setValue(s.bestStars);
    if (s.bestStars !== this.stars) {
      this.stars = s.bestStars;
      this.badge.root.hidden = s.bestStars <= 0;
    }

    if (s.musicOn !== this.musicOn) {
      this.musicOn = s.musicOn;
      this.music.classList.toggle('off', !s.musicOn);
    }
    if (s.fpsCap !== this.fpsCap) {
      this.fpsCap = s.fpsCap;
      this.fps.textContent = `FPS ${s.fpsCap}`;
    }
    if (s.lanes !== this.laneN) {
      this.laneN = s.lanes;
      this.lanesTxt.textContent = `${s.lanes} ${s.lanes === 3 ? 'смуги' : 'смуг'}`;
    }
    void dt;
    void this.lanes;
  }
}
