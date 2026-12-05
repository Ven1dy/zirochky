import './styles.css';
import type { GameUi, UiActions, UiMode, UiState } from './types';
import { Arrive } from './components/Arrive';
import { Cheer } from './components/Cheer';
import { GameOver } from './components/GameOver';
import { GoBanner } from './components/Go';
import { starIcon } from './components/icons';
import { Hud } from './components/Hud';
import { Menu } from './components/Menu';
import { StickerToast } from './components/StickerToast';
import { setStickerArt, type StickerArtFn } from './stickerArt';
import { onLangChange } from '../i18n';
import type { Component } from './components/dom';
import { appRect } from '../core/Orient';

/**
 * DOM overlay for the menu, the race HUD and the cheer banner.
 * `root` should be a full-screen element above the canvas; this class makes it click-through
 * (`pointer-events: none`) and only the buttons catch input.
 */
export class DomUi implements GameUi {
  private mode: UiMode | null = null;
  private menu: Menu | null = null;
  private hud!: Hud;
  private cheer!: Cheer;
  private stickerToast!: StickerToast;
  private over!: GameOver;
  private arrive!: Arrive;
  private go!: GoBanner;
  /** The last state, to rebuild in a new language right away. */
  private lastState: UiState | null = null;
  /** «Грати»: the menu stays up a moment to fly apart (`.menu-leave`), the HUD slides in (`.hud-enter`). */
  private leaveTimer = 0;
  private enterTimer = 0;

  constructor(private root: HTMLElement, private actions: UiActions) {
    root.classList.add('ui-root');
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    this.build();
    onLangChange(() => this.rebuild());
  }

  private build(): void {
    const { root, actions } = this;
    this.hud = new Hud(root, actions);
    this.over = new GameOver(root, actions);
    this.arrive = new Arrive(root, actions);
    this.cheer = new Cheer(root);
    this.stickerToast = new StickerToast(root);
    this.go = new GoBanner(root);
  }

  /** Where sticker pictures come from (the renderer bakes them); null = not ready yet. */
  setStickerArt(fn: StickerArtFn): void {
    setStickerArt(fn);
  }

  /**
   * A new language: every component writes its text once when built, so tear the whole overlay down
   * and build it again (the canvas and the game state are untouched). «Налаштування» stays open.
   */
  private rebuild(): void {
    const keepSettings = this.menu?.settingsOpen ?? false;
    this.endLeave();
    this.root.replaceChildren();
    this.menu = null;
    this.mode = null;
    this.build();
    if (!this.lastState) return;
    this.update(this.lastState, 0);
    const menu = this.menu as Menu | null; // update() built it again; TS still sees the null above
    if (keepSettings && this.mode === 'menu') menu?.openSettings();
  }

  update(s: UiState, dt: number): void {
    this.lastState = s;
    if (!this.menu) this.menu = new Menu(this.root, s, this.actions);
    if (s.mode !== this.mode) {
      if (this.mode === 'menu' && s.mode === 'race') this.leaveMenu();
      else this.endLeave();
      this.mode = s.mode;
      this.root.classList.toggle('mode-menu', s.mode === 'menu');
      this.root.classList.toggle('mode-race', s.mode === 'race');
      this.root.classList.toggle('mode-over', s.mode === 'over');
      this.menu.closePanel();
    }
    const active: Component = s.mode === 'menu' ? this.menu : this.hud; // 'over' keeps the HUD (hearts, score) under the card
    active.update(s, dt);
    if (s.mode === 'over') this.over.update(s);
    this.arrive.update(s);
    this.cheer.update(s);
    this.stickerToast.update(s);
    this.go.update(s);
  }

  /** Menu → race: everything flies off the screen, stars burst from «Грати», then the HUD slides in. */
  private leaveMenu(): void {
    this.endLeave();
    const root = this.root;
    root.classList.add('menu-leave', 'hud-enter');
    const play = root.querySelector<HTMLElement>('.play-btn');
    const rb = appRect(root.getBoundingClientRect());
    const pb = play && appRect(play.getBoundingClientRect());
    if (pb && pb.width > 0) {
      const burst = document.createElement('div');
      burst.className = 'go-burst';
      burst.style.left = `${pb.left + pb.width / 2 - rb.left}px`;
      burst.style.top = `${pb.top + pb.height / 2 - rb.top}px`;
      burst.innerHTML = '<i class="gb-ring"></i><i class="gb-ring r2"></i>';
      const cols = ['#ffe14a', '#ff7aa8', '#7fd8ff', '#8ef08a', '#ffb347', '#c69cff'];
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const d = 24 + Math.random() * 20; // in --u
        const st = document.createElement('i');
        st.className = 'gb-star';
        st.innerHTML = starIcon;
        st.style.cssText =
          `--dx:calc(var(--u) * ${(Math.cos(a) * d).toFixed(1)});--dy:calc(var(--u) * ${(Math.sin(a) * d * 0.8).toFixed(1)});` +
          `--rot:${Math.round((Math.random() - 0.5) * 540)}deg;--sz:${(0.7 + Math.random() * 0.6).toFixed(2)};` +
          `--c:${cols[i % cols.length]};animation-delay:${(Math.random() * 0.06).toFixed(2)}s`;
        burst.appendChild(st);
      }
      root.appendChild(burst);
      setTimeout(() => burst.remove(), 1100);
    }
    this.leaveTimer = window.setTimeout(() => root.classList.remove('menu-leave'), 520);
    this.enterTimer = window.setTimeout(() => root.classList.remove('hud-enter'), 1500);
  }

  private endLeave(): void {
    clearTimeout(this.leaveTimer);
    clearTimeout(this.enterTimer);
    this.root.classList.remove('menu-leave', 'hud-enter');
  }
}
