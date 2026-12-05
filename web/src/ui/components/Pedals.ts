import { t } from '../../i18n';
import { button, el, type Component } from './dom';
import { brakeIcon, gasIcon } from './icons';
import type { UiActions, UiState } from '../types';

/** Gas (above) and brake (below), held with pointer events. */
export class Pedals implements Component {
  private gasBtn: HTMLButtonElement;
  private brakeBtn: HTMLButtonElement;
  private gas: number = 2;
  /** Pedals currently held (gas and brake can be pressed by two fingers at once). */
  private held = new Set<1 | -1>();

  constructor(parent: HTMLElement, private actions: UiActions) {
    const col = el('div', 'pedals', parent);
    this.gasBtn = button('pedal pedal-gas ui-hit', col, gasIcon, t('ui.gas'));
    this.brakeBtn = button('pedal pedal-brake ui-hit', col, brakeIcon, t('ui.brake'));
    this.bind(this.gasBtn, 1);
    this.bind(this.brakeBtn, -1);
  }

  private bind(b: HTMLButtonElement, dir: 1 | -1): void {
    const release = (): void => {
      if (!this.held.delete(dir)) return;
      // The other pedal may still be under a finger.
      this.actions.setPedal(this.held.has(-dir as 1 | -1) ? (-dir as 1 | -1) : 0);
    };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      this.held.add(dir);
      this.actions.setPedal(dir);
    });
    b.addEventListener('pointerup', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('lostpointercapture', release);
  }

  update(s: UiState): void {
    if (s.gas === this.gas) return;
    this.gas = s.gas;
    this.gasBtn.classList.toggle('pressed', s.gas === 1);
    this.brakeBtn.classList.toggle('pressed', s.gas === -1);
  }
}
