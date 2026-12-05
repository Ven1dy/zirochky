/**
 * Contract of the sound module. Sounds are synthesised at startup; recorded tracks and effects from
 * public/audio/ replace the synth versions once they have loaded. If a file is missing or fails to
 * decode, the synth version keeps playing — the game never waits for audio. Music and the mp3 effects
 * were made with ElevenLabs earlier; collect.wav and swish.wav are synthesised locally and were picked
 * by ear from 50 candidates. Obstacle hit sounds are synthesised in hits/ (one per obstacle, picked on
 * the `?sfx` page). Do not use ElevenLabs for new sounds.
 */

import type { HitSfx } from './hits/types';

export type SfxName =
  // game
  | 'collect' | 'bump' | 'cheer' | 'rainbow'
  // «На рекорд» mode and UI
  | 'hurt' | 'gameover' | 'record' | 'click' | 'swish';

/** Which music plays: menu theme, race track, or the quiet game-over bed. */
export type MusicScene = 'menu' | 'race' | 'over';

/**
 * Files in public/audio/ (all optional). Effects map 1:1 to SfxName; music to MusicScene.
 * 'over' has no own file: the menu theme plays quieter.
 */
export const AUDIO_FILES = {
  music: { menu: 'music_menu.mp3', race: 'music_race.mp3' },
  sfx: {
    hurt: 'hurt.mp3', gameover: 'gameover.mp3', record: 'record.mp3',
    click: 'click.mp3', swish: 'swish.wav', cheer: 'cheer.mp3', collect: 'collect.wav',
  },
} as const satisfies { music: Partial<Record<MusicScene, string>>; sfx: Partial<Record<SfxName, string>> };

export interface GameAudio {
  /** Must be called from a user gesture (first tap / key): resumes the AudioContext and starts music if on. */
  unlock(): void;
  play(name: SfxName): void;
  /** The reaction sound of an obstacle the hero ran into (rendered lazily, cached, slight random pitch). */
  hit(name: HitSfx): void;
  /**
   * An extra feature sound from audio/extra (ids like 'honk_cow', 'power_shield'); unknown ids are
   * silent. rate = playback rate (pitch), detune = random spread (default 0.05), own = may overlap
   * itself (otherwise a new play cuts the previous one of the same id).
   */
  fx(name: string, opts?: { rate?: number; detune?: number; own?: boolean }): void;
  /**
   * Looping quiet ambience bed from audio/extra (e.g. 'weather_rain'); one at a time. Fades in/out
   * over ~1 s; id = null or gain = 0 fades it out. Cheap to call every frame with the same values.
   */
  ambience(id: string | null, gain?: number): void;
  /** A hero's voice: notes in Hz (0 = rest) spread evenly over dur seconds. Cached per id. */
  voice(id: string, notes: readonly number[], dur: number): void;
  setMusic(on: boolean): void;
  /** All sounds except the music (effects, voices, ambience) on/off. */
  setSfx(on: boolean): void;
  /** Player volume 0..1 of the music / of the other sounds (kept while switched off). */
  setMusicVolume(v: number): void;
  setSfxVolume(v: number): void;
  /** Switches the music track (short crossfade). Cheap to call every frame with the same value. */
  setScene(scene: MusicScene): void;
  /** Pause everything while the tab is hidden, resume when it is visible again. */
  setSuspended(suspended: boolean): void;
}
