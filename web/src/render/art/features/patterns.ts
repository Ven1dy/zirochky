/** Star patterns / star rain extras (e.g. the cloud that drops stars). Prefix keys with 'pt:'. Drawn with Pen, origin = ground point, Y down. */

import type { Pen } from '../Pen';
import type { ArtRegistry } from '../types';

/** A fluffy happy cloud; origin = its centre-bottom. */
function cloud(p: Pen): void {
  p.ell(0, -8, 80, 22, 0xdfeeff, 0.9);
  p.c(-48, -30, 30, 0xffffff);
  p.c(-8, -48, 40, 0xffffff);
  p.c(40, -32, 32, 0xffffff);
  p.rrect(-80, -34, 160, 34, 17, 0xffffff);
  if (p.inkPass) return;
  p.c(-16, -60, 12, 0xffffff, 0.8);
  p.eyes(-26, 22, 4.5);
  p.smile(0, -20, 9, 3);
  p.blush(-18, 40, 7);
}

export const PATTERNS_ART: ArtRegistry = {
  'pt:cloud': { ink: 3.4, draw: (p) => cloud(p) },
};
