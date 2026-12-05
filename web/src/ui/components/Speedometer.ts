import { el, type Component } from './dom';
import type { UiState } from '../types';

const INK = '#3a2b4d';
const ARC = 'M16 60A44 44 0 0 1 104 60';

const SVG = `<svg viewBox="0 0 120 76" aria-hidden="true">
<defs><linearGradient id="spd-grad" gradientUnits="userSpaceOnUse" x1="16" y1="0" x2="104" y2="0">
<stop offset="0" stop-color="#4fd35f"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff4d5a"/></linearGradient></defs>
<path d="${ARC}" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/>
<path d="${ARC}" fill="none" stroke="url(#spd-grad)" stroke-width="11" stroke-linecap="round"/>
<path d="M22 50A38 38 0 0 1 60 22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>
<g class="needle"><path d="M56.5 60L60 20l3.5 40z" fill="#fff6e6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>
<circle cx="60" cy="60" r="12" fill="#ffe14a" stroke="${INK}" stroke-width="3.2"/>
<circle cx="56" cy="57" r="1.7" fill="${INK}"/><circle cx="64" cy="57" r="1.7" fill="${INK}"/>
<path class="mouth" d="M55 62Q60 64 65 62" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
</svg>
<svg class="spark" viewBox="91 2 22 22" aria-hidden="true"><path d="M102 4l2.2 6.2 6.2 2.2-6.2 2.2L102 21l-2.2-6.4-6.2-2.2 6.2-2.2z" fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

/** Bottom-right gauge: smooth needle, smiling face, sparkle at top speed. */
export class Speedometer implements Component {
  private root: HTMLElement;
  private needle: SVGElement;
  private mouth: SVGElement;
  private disp = 0;
  private angle = NaN;
  private smile = -1;
  private spark = false;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'speedo', parent, SVG);
    this.needle = this.root.querySelector('.needle') as SVGElement;
    this.mouth = this.root.querySelector('.mouth') as SVGElement;
  }

  update(s: UiState, dt: number): void {
    const target = Math.min(1, Math.max(0, s.speed01));
    this.disp += (target - this.disp) * Math.min(1, dt * 8);
    const a = Math.round((-78 + 156 * this.disp) * 10) / 10;
    if (a !== this.angle) {
      this.angle = a;
      this.needle.setAttribute('transform', `rotate(${a} 60 60)`);
    }
    const sm = Math.round(this.disp * 20) / 20;
    if (sm !== this.smile) {
      this.smile = sm;
      const q = 62 + (-1 + 11 * sm);
      this.mouth.setAttribute('d', `M${55 - sm} 62Q60 ${q} ${65 + sm} 62`);
    }
    const sp = s.speed01 > 0.85;
    if (sp !== this.spark) {
      this.spark = sp;
      this.root.classList.toggle('sparkle', sp);
    }
  }
}
