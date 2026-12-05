import { GROW_TIME, SHIELD_TIME, TURBO_TIME } from '../../gameplay/Powers';
import type { UiState } from '../types';
import { el, type Component } from './dom';

const INK = '#3a2b4d';
const R = 17;
const LEN = 2 * Math.PI * R;

interface Def {
  key: 'shield' | 'grow' | 'turbo';
  total: number;
  color: string;
  icon: string;
}

const DEFS: readonly Def[] = [
  {
    key: 'shield', total: SHIELD_TIME, color: '#6fd3ff',
    icon: `<circle cx="20" cy="20" r="9" fill="#d9f3ff" stroke="${INK}" stroke-width="2.4"/><path d="M20 14l1.9 4 4.3.5-3.2 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.2-3 4.3-.5z" fill="#ffd84a" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`,
  },
  {
    key: 'grow', total: GROW_TIME, color: '#ff6a6a',
    icon: `<rect x="16" y="20" width="8" height="9" rx="3" fill="#fff1da" stroke="${INK}" stroke-width="2"/><path d="M9 21a11 9 0 0 1 22 0z" fill="#f24a4a" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="16" cy="16" r="2" fill="#fff"/><circle cx="24" cy="17" r="1.8" fill="#fff"/>`,
  },
  {
    key: 'turbo', total: TURBO_TIME, color: '#ffb02e',
    icon: `<path d="M10 22l10-9 10 9v4L20 17 10 26z" fill="#ffe14a" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  },
];

/** Round icons with a draining ring for each active power-up (shield / giant / turbo), next to the score badge. */
export class PowerBar implements Component {
  private readonly root: HTMLElement;
  private readonly items: { node: HTMLElement; ring: SVGElement; shown: boolean; frac: number }[] = [];

  constructor(parent: HTMLElement) {
    this.root = el('div', 'powerbar', parent);
    for (const d of DEFS) {
      const node = el(
        'div', `power-ic power-${d.key}`, this.root,
        `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#fff8e8"/>${d.icon}` +
          `<circle class="ring" cx="20" cy="20" r="${R + 1.5}" fill="none" stroke="${d.color}" stroke-width="4" stroke-linecap="round" ` +
          `stroke-dasharray="${LEN}" transform="rotate(-90 20 20)"/></svg>`,
      );
      node.hidden = true;
      this.items.push({ node, ring: node.querySelector('.ring') as SVGElement, shown: false, frac: -1 });
    }
  }

  update(s: UiState): void {
    DEFS.forEach((d, i) => {
      const it = this.items[i];
      const left = s.powers[d.key];
      const on = left > 0;
      if (on !== it.shown) {
        it.shown = on;
        it.node.hidden = !on;
      }
      if (!on) return;
      const frac = Math.round(Math.min(1, left / d.total) * 100) / 100;
      if (frac !== it.frac) {
        it.frac = frac;
        it.ring.setAttribute('stroke-dashoffset', String(LEN * (1 - frac)));
      }
      it.node.classList.toggle('low', left < 2);
    });
  }
}
