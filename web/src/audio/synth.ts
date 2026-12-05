import { renderExtra, EXTRA_IDS } from './extra';
import { HIT_IDS, renderHit, type HitSfx } from './hits';
import { renderVoice, VOICE_IDS } from './voices';

/**
 * Pure DSP jobs shared by the main thread (synchronous fallback) and synth.worker.ts (background
 * pre-render). Importing this module must stay free of DOM / Web Audio access.
 */

export type SynthKind = 'voice' | 'hit' | 'extra';

export interface SynthJob {
  readonly kind: SynthKind;
  readonly id: string;
}

/** Rendered takes per hero voice: the synth is a little random, so each press sounds slightly different. */
export const VOICE_TAKES = 3;

/** Renders one sound; null if the id is unknown / empty. */
export function runSynthJob(job: SynthJob): Float32Array | null {
  switch (job.kind) {
    case 'voice':
      return renderVoice(job.id);
    case 'hit':
      return renderHit(job.id as HitSfx);
    case 'extra':
      return renderExtra(job.id);
  }
}

/**
 * Everything worth rendering ahead of time, in priority order: one take of every hero voice, all
 * hits, the weather/ambience extras first then the rest, then the extra voice takes.
 */
export function warmJobs(): SynthJob[] {
  const jobs: SynthJob[] = [];
  for (const id of VOICE_IDS) jobs.push({ kind: 'voice', id });
  for (const id of HIT_IDS) jobs.push({ kind: 'hit', id });
  const ids = EXTRA_IDS();
  const weather = ids.filter((i) => i.startsWith('weather_'));
  for (const id of [...weather, ...ids.filter((i) => !i.startsWith('weather_'))]) jobs.push({ kind: 'extra', id });
  for (let n = 2; n <= VOICE_TAKES; n++) for (const id of VOICE_IDS) jobs.push({ kind: 'voice', id });
  return jobs;
}
