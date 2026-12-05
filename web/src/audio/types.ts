/**
 * Contract of the sound module. Sounds are synthesised at startup; recorded tracks and effects from
 * public/audio/ (made with ElevenLabs) replace the synth versions once they have loaded. If a file
 * is missing or fails to decode, the synth version keeps playing — the game never waits for audio.
 */

export type SfxName =
  // game
  | 'collect' | 'bump' | 'cheer' | 'rainbow'
  // obstacle reactions
  | 'splash' | 'boing' | 'quack' | 'honk' | 'baa' | 'meh' | 'oink' | 'pop' | 'rustle' | 'puff'
  // «На рекорд» mode and UI
  | 'hurt' | 'gameover' | 'record' | 'go' | 'click' | 'swish';

/** Which music plays: menu theme, race track, or the quiet game-over bed. */
export type MusicScene = 'menu' | 'race' | 'over';

/**
 * Files in public/audio/ (all optional). Effects map 1:1 to SfxName; music to MusicScene.
 * 'over' has no own file: the menu theme plays quieter.
 */
export const AUDIO_FILES = {
  music: { menu: 'music_menu.mp3', race: 'music_race.mp3' },
  sfx: {
    hurt: 'hurt.mp3', gameover: 'gameover.mp3', record: 'record.mp3', go: 'go.mp3',
    click: 'click.mp3', swish: 'swish.mp3', cheer: 'cheer.mp3',
  },
} as const satisfies { music: Partial<Record<MusicScene, string>>; sfx: Partial<Record<SfxName, string>> };

export interface GameAudio {
  /** Must be called from a user gesture (first tap / key): resumes the AudioContext and starts music if on. */
  unlock(): void;
  play(name: SfxName): void;
  /** A hero's voice: notes in Hz (0 = rest) spread evenly over dur seconds. Cached per id. */
  voice(id: string, notes: readonly number[], dur: number): void;
  setMusic(on: boolean): void;
  /** Switches the music track (short crossfade). Cheap to call every frame with the same value. */
  setScene(scene: MusicScene): void;
  /** Pause everything while the tab is hidden, resume when it is visible again. */
  setSuspended(suspended: boolean): void;
}
