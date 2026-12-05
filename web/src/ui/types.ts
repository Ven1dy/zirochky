/**
 * Contract between the game core and the DOM user interface (menu, HUD, cheer banner).
 * The UI never touches game state directly: it renders a {@link UiState} snapshot every frame and
 * reports what the player pressed through {@link UiActions}.
 */

import type { HeroDef } from '../config/heroes';
import type { DecoSlot, PlayStyle } from '../config/shop';
import type { GameMode, LeaderEntry } from '../core/Storage';

export type { DecoSlot, GameMode, LeaderEntry, PlayStyle };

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

/** A sticker just found: the toast in the corner. */
export interface UiStickerToast {
  id: string;
  isNew: boolean;
  /** Seconds left (counts down). */
  t: number;
  /** Increases with every find (restart the animation). */
  n: number;
}

/** «Подорож» progress (null in other modes). */
export interface UiTrip {
  /** Destination id (config/trips.ts). */
  dest: string;
  /** 0..1 of the way. */
  progress: number;
  /** The hero has arrived: the arrival card is up. */
  arrived: boolean;
  /** Increases with every arrival (restart animations). */
  id: number;
  /** Sticker id given as the arrival gift ('' = all this destination's stickers are already collected). */
  gift: string;
}

/** Player settings shown in the settings panel. */
export interface UiSettings {
  oneTouch: boolean;
  tilt: boolean;
  haptics: boolean;
  /** The device can vibrate / report tilt at all (hide the toggle otherwise). */
  canVibrate: boolean;
  canTilt: boolean;
}

/** Power-up timers in seconds (0 = off) and their full durations, for the HUD rings. */
export interface UiPowers {
  shield: number;
  grow: number;
  turbo: number;
}

export type SettingKey = 'oneTouch' | 'tilt' | 'haptics';

/** A race just started: the «Поїхали!» banner (id bumps per start; menu = came from the menu). */
export interface UiGo {
  id: number;
  menu: boolean;
  trip: boolean;
}

export interface UiState {
  mode: UiMode;
  go: UiGo;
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
  /** Effects, voices and ambience on. */
  sfxOn: boolean;
  /** Volumes 0..1. */
  musicVol: number;
  sfxVol: number;
  lanes: 3 | 5;
  fpsCap: number;
  /** Seconds of the rainbow star magnet left (0 = off). */
  magnet: number;
  cheer: UiCheer | null;
  /** Hero voice bubble in the menu: seconds left (0 = hidden). */
  sayT: number;
  /** Seconds since start, for idle animations. */
  clock: number;
  /** Sticker album: found ids; the total count lives in config/stickers.ts. */
  stickers: readonly string[];
  /** The first `stickersSeen` of `stickers` were already seen in the album; the rest are new. */
  stickersSeen: number;
  stickerToast: UiStickerToast | null;
  /** Stars over all races. */
  totalStars: number;
  trip: UiTrip | null;
  /** «Подорож»: chosen destination id and arrivals per destination. */
  tripDest: string;
  trips: Readonly<Record<string, number>>;
  settings: UiSettings;
  powers: UiPowers;
  /** «Проходження» (buy to unlock) or «Пісочниця» (everything open). See config/shop.ts. */
  play: PlayStyle;
  /** Stars to spend in the shop. */
  wallet: number;
  /** Shop ids bought so far (`hero:fox`, `deco:crown`...). Use isUnlocked() from config/shop.ts. */
  owned: readonly string[];
  /** Decoration worn per slot (deco id), missing = none. */
  deco: Readonly<Partial<Record<DecoSlot, string>>>;
  /** The last purchase (celebration animations); `n` increases with every purchase. */
  bought: UiBought | null;
  /** The last purchase that failed for want of stars (a "collect more" hint); `n` increases every time. */
  short: UiShort | null;
}

/** Not enough stars for a shop item. */
export interface UiShort {
  /** Shop id. */
  id: string;
  /** Stars still missing. */
  need: number;
  n: number;
}

/** A purchase that just happened. */
export interface UiBought {
  /** Shop id. */
  id: string;
  n: number;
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
  /** The album was opened: every sticker found so far is no longer new. */
  albumSeen(): void;
  toggleMusic(): void;
  toggleSfx(): void;
  /** Settings sliders, 0..1. Moving the slider of a switched-off channel switches it on. */
  setMusicVolume(v: number): void;
  setSfxVolume(v: number): void;
  cycleFps(): void;
  cycleLanes(): void;
  /** Menu: choose the number of lanes. */
  setLanes(n: 3 | 5): void;
  /** On-screen pedal held (1 gas, -1 brake) or released (0). */
  setPedal(dir: -1 | 0 | 1): void;
  /** On-screen steering arrow tapped. */
  steer(dir: -1 | 1): void;
  /** Settings panel toggles. Must be called from the click handler (tilt asks for permission on iOS). */
  toggleSetting(key: SettingKey): void;
  /** Menu: choose the «Подорож» destination. */
  setTripDest(id: string): void;
  /** Menu: «Проходження» / «Пісочниця». */
  setPlay(play: PlayStyle): void;
  /** Settings: wipe all progress (stars, shop, stickers, records) and start over; settings stay. */
  resetGame(): void;
  /**
   * Buy a shop item with wallet stars. Returns false (and plays a soft "not yet" sound) when there are
   * not enough stars; true when bought or already open. A bought decoration is put on at once.
   */
  buy(id: string): boolean;
  /** Put on an owned decoration (deco id), or take it off if it is already worn. */
  toggleDeco(decoId: string): void;
}

export interface GameUi {
  /** Called every frame with a fresh snapshot (dt in seconds). Must be cheap: diff before touching the DOM. */
  update(state: UiState, dt: number): void;
}
