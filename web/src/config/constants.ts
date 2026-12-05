/**
 * Tuning constants. Distances are "road units": 1 unit = 1 screen px at the hero's depth on the
 * 1280x720 reference view. The road is straight (no bends).
 */

/** Reference view; the canvas keeps this aspect fitted and expands the extra side ("expand"). */
export const BASE_W = 1280;
export const BASE_H = 720;

export const LANE_OPTS = [3, 5] as const;
export type LaneCount = (typeof LANE_OPTS)[number];
export const LANE_W_BY: Record<LaneCount, number> = { 3: 230, 5: 200 };

export const ROW_GAP = 500;
export const SPEED = 220;
export const MIN_SPEED = 210;
export const MAX_SPEED = 560;
export const ACCEL = 230;
export const COAST = 70;
export const BRAKE = 420;

/** Star counts that get the big cheer (banner + confetti): the steps grow as the count does… */
export const STAR_CHEERS = [25, 50, 100, 150, 200, 300, 400, 500] as const;
/** …and after the last one, every this many stars. */
export const STAR_CHEER_STEP = 250;
/** The world changes season (a quiet cross-fade, no banner) every this many stars. */
export const STARS_PER_SEASON = 50;
export const MAGNET_TIME = 6;
export const CHEER_TIME = 2.4;
/** "На рекорд" mode: hits before the race ends. One: only a shield, the grow mushroom or a ramp jump saves you. */
export const MAX_LIVES = 1;
/** Seconds of invulnerability after losing a life (the hero blinks). */
export const LIFE_CD = 1.6;
/** Seconds between the last hit and the game-over card (the car rolls to a stop). */
export const OVER_DELAY = 1.3;
/** Leaderboard length. */
export const BOARD_SIZE = 10;

/** Perspective: d = distance ahead of the hero. */
export const DEPTH = 380;
export const VIEW_DIST = 7800;
export const FOG_NEAR = 2700;
export const FOG_FAR = 7500;
/** Horizon and hero ground line as shares of the view height. */
export const HORIZON = 0.27;
export const CAR_Y = 0.79;
export const SEG = 150;
export const KERB = 20;
export const VERGE = 46;

/** Camera follows the hero sideways by this share of its lane offset (moves the vanishing point). */
export const CAM_FOLLOW = 0.22;
/** Camera pan smoothing time (s): roughly how long it takes to settle after a lane change. */
export const CAM_SMOOTH = 0.9;
/** Parallax factors of the backdrop layers. */
export const PAR_NEAR = 0.64;
export const PAR_MID = 0.82;
export const PAR_FAR = 1.0;
export const PAR_PEAKS = 1.2;
export const PAR_SKY = 1.38;

export const HERO_SC = 1.1;
export const STAR_R = 40;
export const STAR_LIFT = 46;

/** Decor lots: each road side is cut into stretches LOT long, each holding up to one near + one far scene. */
export const LOT = 470;

/** World: biome stretches, rivers, fields. ~1 min per biome at cruising speed (8800 flashed by in ~20 s). */
export const BIOME_LEN = 22000;
/** Road events (tunnel / train) get one chance per this share of a biome stretch, so they stay as frequent as before. */
export const EVENT_SLOTS = 2;
export const RHYTHM = 300;
export const RIVER_W = 190;
export const SAND = 130;
export const WALK = 160;
export const FIELD0 = 150;
export const FIELD_W = 110;
export const FIELD_N = 14;
export const TUFT_T = 3000;
export const FLY_T = 2400;
/** Full day/night cycle in seconds (~30 day, 120 sunset, 150 night, 184 dawn). */
export const DAY_LEN = 200;

/** Hero sprites: drawn size in px at scale 1 and how far below the hero centre the ground point is. */
export const SPRITE_PX = 250;
export const SPRITE_GROUND = 44;
export const RUNNER_BOOST = 1.18;

/** Obstacles. */
export const OB_VERGE = 1.05;
export const OB_WALK = 2.3;
export const OB_PAUSE = 1.2;
export const OB_HEDGE_ROLL = 0.45;

/** Max frame step (s); longer hitches are clamped so the race never teleports. */
export const MAX_DT = 0.05;

/** Outline colour of every sticker and UI element. */
export const INK = 0x3a2b4d;

/** One-touch mode: the gas is held automatically up to this share (0..1) of the speed range. */
export const ONE_TOUCH_SPEED01 = 0.65;
