/**
 * Contract between the game core and the DOM user interface (menu, HUD, cheer banner).
 * The UI never touches game state directly: it renders a {@link UiState} snapshot every frame and
 * reports what the player pressed through {@link UiActions}.
 */

import type { HeroDef } from '../config/heroes';
import type { GameMode, LeaderEntry } from '../core/Storage';

export type { GameMode, LeaderEntry };

/** 'over' = «На рекорд» race ended: the game-over card is shown over the stopped road. */
export type UiMode = 'menu' | 'race' | 'over';

/** Result card after a «На рекорд» race. */
export interface UiGameOver {
  score: number;
  /** 1-based place in the leaderboard, 0 = did not make the top. */
  place: number;
  /** Beat the previous best (or first ever entry). */
  newBest: boolean;
  heroId: string;
  /** Increases with every game over (restart animations). */
  id: number;
}

export interface UiCheer {
  title: string;
  sub: string;
  /** Seconds left (counts down from `total`). */
  t: number;
  total: number;
  /** Increases by one for every new cheer, so the UI can restart its animation. */
  id: number;
}

export interface UiState {
  mode: UiMode;
  heroes: readonly HeroDef[];
  /** Index of the selected hero. */
  pick: number;
  /** Record of the selected mode: «Легка» best, or the top of the «На рекорд» board. */
  bestStars: number;
  gameMode: GameMode;
  /** «На рекорд»: lives left (MAX_LIVES..0). Always MAX_LIVES in «Легка». */
  lives: number;
  maxLives: number;
  /** Increases every time a life is lost (heart break animation). */
  hurtId: number;
  /** Set while mode === 'over'. */
  over: UiGameOver | null;
  /** «На рекорд» leaderboard, best first. */
  board: readonly LeaderEntry[];
  /** Stars this race (shown in the HUD). */
  score: number;
  /** 1 right after a star was picked up, decays to 0 (badge pulse). */
  scorePop: number;
  /** 0 at cruising speed, 1 at top speed. */
  speed01: number;
  /** Pedal currently pressed: 1 gas, -1 brake, 0 none (keyboard or touch). */
  gas: -1 | 0 | 1;
  musicOn: boolean;
  lanes: 3 | 5;
  fpsCap: number;
  /** Seconds of the rainbow star magnet left (0 = off). */
  magnet: number;
  cheer: UiCheer | null;
  /** Hero voice bubble in the menu: seconds left (0 = hidden). */
  sayT: number;
  /** Seconds since start, for idle animations. */
  clock: number;
}

export interface UiActions {
  /** Menu: previous / next hero. */
  menuStep(dir: -1 | 1): void;
  /** Menu: jump to a hero (roster click). */
  pickHero(index: number): void;
  /** Menu: start a new race (stars from zero). */
  start(): void;
  /** Race or game-over card: back to the menu. */
  back(): void;
  /** Game-over card: race again with the same hero and mode. */
  restart(): void;
  /** Menu: choose «Легка» / «На рекорд». */
  setGameMode(mode: GameMode): void;
  /** A UI button was pressed (click sound). */
  uiClick(): void;
  toggleMusic(): void;
  cycleFps(): void;
  cycleLanes(): void;
  /** On-screen pedal held (1 gas, -1 brake) or released (0). */
  setPedal(dir: -1 | 0 | 1): void;
  /** On-screen steering arrow tapped. */
  steer(dir: -1 | 1): void;
}

export interface GameUi {
  /** Called every frame with a fresh snapshot (dt in seconds). Must be cheap: diff before touching the DOM. */
  update(state: UiState, dt: number): void;
}
