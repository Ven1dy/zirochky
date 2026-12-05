/** Progress and settings, kept in localStorage. */

import { BOARD_SIZE, LANE_OPTS, type LaneCount } from '../config/constants';

export const FPS_CAPS = [60, 72, 120, 144] as const;

/**
 * 'easy'   — «Легка»: no game over, bumps only wobble (stars are never lost).
 * 'normal' — «На рекорд»: MAX_LIVES hits end the race; the score goes to the leaderboard.
 */
export type GameMode = 'easy' | 'normal';
export const GAME_MODES: readonly GameMode[] = ['easy', 'normal'];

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
  fps: number;
  lanes: LaneCount;
  /** The roster grows over time, so the pick is remembered by id. */
  pickId: string;
}

const KEY = 'zirochky.save.v1';

const DEFAULTS: SaveData = { best: 0, mode: 'easy', board: [], music: true, fps: 144, lanes: 3, pickId: 'car' };

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const d = JSON.parse(raw) as Partial<SaveData>;
    return {
      best: Number.isFinite(d.best) ? Math.max(0, Math.floor(d.best as number)) : 0,
      mode: GAME_MODES.includes(d.mode as GameMode) ? (d.mode as GameMode) : 'easy',
      board: Array.isArray(d.board) ? d.board.filter(isEntry).slice(0, BOARD_SIZE) : [],
      music: typeof d.music === 'boolean' ? d.music : true,
      fps: (FPS_CAPS as readonly number[]).includes(d.fps as number) ? (d.fps as number) : 144,
      lanes: (LANE_OPTS as readonly number[]).includes(d.lanes as number) ? (d.lanes as LaneCount) : 3,
      pickId: typeof d.pickId === 'string' ? d.pickId : 'car',
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function writeSave(d: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // Private mode / quota: progress just isn't kept.
  }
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
