/** Progress and settings, kept in localStorage. */

import { BOARD_SIZE, LANE_OPTS, type LaneCount } from '../config/constants';
import { DECO_SLOTS, decoById, PLAY_STYLES, type DecoSlot, type PlayStyle } from '../config/shop';

export const FPS_CAPS = [30, 60, 72, 120, 144] as const;
export const DEFAULT_FPS = 60;

/**
 * Bumped when a stored setting must be reset for everyone. v2: the FPS default went from 144 to 60,
 * so saves without it get 60 once; after that the player's own pick is kept.
 * v3: oneTouch is reset to off once (it had been left on by testing with &onetouch).
 * v4: tilt steering became on by default, so older saves get it switched on once.
 */
const SAVE_V = 4;

/**
 * 'easy'   — «Легка»: no game over, bumps only wobble (stars are never lost).
 * 'normal' — «На рекорд»: MAX_LIVES hits end the race; the score goes to the leaderboard.
 * 'trip'   — «Подорож»: a short drive to a chosen destination (no game over), ends with an arrival party.
 */
export type GameMode = 'easy' | 'normal' | 'trip';
export const GAME_MODES: readonly GameMode[] = ['easy', 'normal', 'trip'];

/** One finished «На рекорд» race. */
export interface LeaderEntry {
  score: number;
  heroId: string;
  /** Date.now() when the race ended. */
  date: number;
}

export interface SaveData {
  /** «Легка» mode record: most stars in one race. («На рекорд» record = board[0].) */
  best: number;
  mode: GameMode;
  /** «На рекорд» leaderboard, best first, at most BOARD_SIZE entries. */
  board: LeaderEntry[];
  music: boolean;
  /** Effects, voices and ambience (everything but the music). */
  sfx: boolean;
  /** Player volumes 0..1. */
  musicVol: number;
  sfxVol: number;
  fps: number;
  lanes: LaneCount;
  /** The roster grows over time, so the pick is remembered by id. */
  pickId: string;
  /** Stars collected over all races (all modes). */
  totalStars: number;
  /** Sticker album: ids of the stickers found (see config/stickers.ts), in the order found. */
  stickers: string[];
  /** How many of `stickers` the player has already seen in the album (the rest are new: a star on its button). */
  stickersSeen: number;
  /** «Подорож»: the chosen destination id (config/trips.ts) and arrivals per destination. */
  tripDest: string;
  trips: Record<string, number>;
  /** Accessibility / controls. oneTouch: the gas is always held, only steering is left. */
  oneTouch: boolean;
  /** Steer by tilting the tablet / phone. */
  tilt: boolean;
  /** Vibration on hits, pickups... (where the device supports it). */
  haptics: boolean;
  /** «Проходження» (buy to unlock) or «Пісочниця» (everything open), see config/shop.ts. */
  play: PlayStyle;
  /** Stars to spend in the shop (earned in every play style). */
  wallet: number;
  /** Shop ids bought (`hero:fox`, `mode:trip`, `deco:crown`...). */
  owned: string[];
  /** Decoration worn per slot (deco id). */
  deco: Partial<Record<DecoSlot, string>>;
}

const KEY = 'zirochky.save.v1';

const DEFAULTS: SaveData = {
  best: 0, mode: 'easy', board: [], music: true, sfx: true, musicVol: 1, sfxVol: 1, fps: DEFAULT_FPS, lanes: 3, pickId: 'car',
  totalStars: 0, stickers: [], stickersSeen: 0, tripDest: '', trips: {}, oneTouch: false, tilt: true, haptics: true,
  play: 'story', wallet: 0, owned: [], deco: {},
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const d = JSON.parse(raw) as Partial<SaveData> & { v?: number };
    const v = d.v ?? 0;
    const fpsKept = v >= 2 && (FPS_CAPS as readonly number[]).includes(d.fps as number);
    const stickers = Array.isArray(d.stickers) ? [...new Set(d.stickers.filter((x) => typeof x === 'string'))] : [];
    return {
      best: Number.isFinite(d.best) ? Math.max(0, Math.floor(d.best as number)) : 0,
      mode: GAME_MODES.includes(d.mode as GameMode) ? (d.mode as GameMode) : 'easy',
      board: Array.isArray(d.board) ? d.board.filter(isEntry).slice(0, BOARD_SIZE) : [],
      music: typeof d.music === 'boolean' ? d.music : true,
      sfx: typeof d.sfx === 'boolean' ? d.sfx : true,
      musicVol: vol01(d.musicVol),
      sfxVol: vol01(d.sfxVol),
      fps: fpsKept ? (d.fps as number) : DEFAULT_FPS,
      lanes: (LANE_OPTS as readonly number[]).includes(d.lanes as number) ? (d.lanes as LaneCount) : 3,
      pickId: typeof d.pickId === 'string' ? d.pickId : 'car',
      totalStars: Number.isFinite(d.totalStars) ? Math.max(0, Math.floor(d.totalStars as number)) : 0,
      stickers,
      // Older saves had no counter: what they found so far counts as seen.
      stickersSeen: Number.isFinite(d.stickersSeen)
        ? Math.max(0, Math.min(stickers.length, Math.floor(d.stickersSeen as number)))
        : stickers.length,
      tripDest: typeof d.tripDest === 'string' ? d.tripDest : '',
      trips: isCountMap(d.trips) ? { ...d.trips } : {},
      oneTouch: v >= 3 && typeof d.oneTouch === 'boolean' ? d.oneTouch : false,
      tilt: v >= 4 && typeof d.tilt === 'boolean' ? d.tilt : true,
      haptics: typeof d.haptics === 'boolean' ? d.haptics : true,
      play: PLAY_STYLES.includes(d.play as PlayStyle) ? (d.play as PlayStyle) : 'story',
      // Saves from before the shop: every star collected so far is there to spend.
      wallet: Number.isFinite(d.wallet)
        ? Math.max(0, Math.floor(d.wallet as number))
        : Number.isFinite(d.totalStars) ? Math.max(0, Math.floor(d.totalStars as number)) : 0,
      owned: Array.isArray(d.owned) ? [...new Set(d.owned.filter((x) => typeof x === 'string'))] : [],
      deco: cleanDeco(d.deco),
    };
  } catch {
    return fresh();
  }
}

export function writeSave(d: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...d, v: SAVE_V }));
  } catch {
    // Private mode / quota: progress just isn't kept.
  }
}

/**
 * «Почати все спочатку»: progress goes (stars, shop, stickers, records, trips), the grown-up's choices
 * stay (sound, smoothness, controls, play style).
 */
export function resetProgress(d: SaveData): SaveData {
  const { music, sfx, musicVol, sfxVol, fps, lanes, oneTouch, tilt, haptics, play } = d;
  return { ...fresh(), music, sfx, musicVol, sfxVol, fps, lanes, oneTouch, tilt, haptics, play };
}

function fresh(): SaveData {
  return { ...DEFAULTS, board: [], stickers: [], trips: {}, owned: [], deco: {} };
}

/** Keeps only known decorations in their own slot. */
function cleanDeco(m: unknown): Partial<Record<DecoSlot, string>> {
  const out: Partial<Record<DecoSlot, string>> = {};
  if (!m || typeof m !== 'object') return out;
  for (const slot of DECO_SLOTS) {
    const id = (m as Record<string, unknown>)[slot];
    if (typeof id === 'string' && decoById(id)?.slot === slot) out[slot] = id;
  }
  return out;
}

function vol01(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1;
}

function isCountMap(m: unknown): m is Record<string, number> {
  return !!m && typeof m === 'object' && !Array.isArray(m) && Object.values(m).every((v) => Number.isFinite(v));
}

function isEntry(e: unknown): e is LeaderEntry {
  const o = e as LeaderEntry;
  return !!o && Number.isFinite(o.score) && typeof o.heroId === 'string' && Number.isFinite(o.date);
}

/**
 * Inserts a finished race into the board (sorted best first, ties: older first, capped at BOARD_SIZE).
 * Returns the 1-based place, or 0 if the score did not make the board.
 */
export function addToBoard(board: LeaderEntry[], entry: LeaderEntry): number {
  let i = board.findIndex((e) => entry.score > e.score);
  if (i < 0) i = board.length;
  if (i >= BOARD_SIZE) return 0;
  board.splice(i, 0, entry);
  if (board.length > BOARD_SIZE) board.length = BOARD_SIZE;
  return i + 1;
}
