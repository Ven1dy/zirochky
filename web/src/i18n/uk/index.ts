/**
 * The Ukrainian source dictionary: every message key of the game. Each namespace file is a flat
 * object; its keys are reached as '<namespace>.<key>'. Add new strings to the matching file.
 */
import { app, settings } from './common';
import gameplay from './gameplay';
import heroes from './heroes';
import shop from './shop';
import stickers from './stickers';
import ui from './ui';
import world from './world';

type Pre<P extends string, T> = { [K in keyof T & string as `${P}.${K}`]: T[K] };

function pre<P extends string, T extends object>(p: P, o: T): Pre<P, T> {
  const r: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) r[`${p}.${k}`] = v;
  return r as Pre<P, T>;
}

export const UK = {
  ...pre('app', app),
  ...pre('settings', settings),
  ...pre('ui', ui),
  ...pre('shop', shop),
  ...pre('stickers', stickers),
  ...pre('heroes', heroes),
  ...pre('world', world),
  ...pre('gameplay', gameplay),
};

export type UkKey = keyof typeof UK;
