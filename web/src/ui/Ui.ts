import './styles.css';
import type { GameUi, UiActions, UiMode, UiState } from './types';
import { Cheer } from './components/Cheer';
import { GameOver } from './components/GameOver';
import { Hud } from './components/Hud';
import { Menu } from './components/Menu';
import type { Component } from './components/dom';

/**
 * DOM overlay for the menu, the race HUD and the cheer banner.
 * `root` should be a full-screen element above the canvas; this class makes it click-through
 * (`pointer-events: none`) and only the buttons catch input.
 */
export class DomUi implements GameUi {
  private mode: UiMode | null = null;
  private menu: Menu | null = null;
  private hud: Hud;
  private cheer: Cheer;
  private over: GameOver;

  constructor(private root: HTMLElement, private actions: UiActions) {
    root.classList.add('ui-root');
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    this.hud = new Hud(root, actions);
    this.over = new GameOver(root, actions);
    this.cheer = new Cheer(root);
  }

  update(s: UiState, dt: number): void {
    if (!this.menu) this.menu = new Menu(this.root, s, this.actions);
    if (s.mode !== this.mode) {
      this.mode = s.mode;
      this.root.classList.toggle('mode-menu', s.mode === 'menu');
      this.root.classList.toggle('mode-race', s.mode === 'race');
      this.root.classList.toggle('mode-over', s.mode === 'over');
      this.menu.closePanel();
    }
    const active: Component = s.mode === 'menu' ? this.menu : this.hud; // 'over' keeps the HUD (hearts, score) under the card
    active.update(s, dt);
    if (s.mode === 'over') this.over.update(s);
    this.cheer.update(s);
  }
}
