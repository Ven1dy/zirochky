import { t } from '../../i18n';
import { STICKER_BY_ID } from '../../config/stickers';
import { StickerPic } from '../stickerArt';
import type { UiState } from '../types';
import { el, replay, type Component } from './dom';

/** Card sliding in at the top-centre when a sticker is found. */
export class StickerToast implements Component {
  private root: HTMLElement;
  private slot: HTMLElement;
  private pic: StickerPic | null = null;
  private title: HTMLElement;
  private name: HTMLElement;
  private n = 0;
  private on = false;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'st-toast', parent);
    this.slot = el('div', 'st-toast-pic', this.root);
    const txt = el('div', 'st-toast-txt', this.root);
    this.title = el('div', 'st-toast-title t-ink', txt);
    this.name = el('div', 'st-toast-name', txt);
  }

  update(s: UiState): void {
    const tt = s.stickerToast;
    const on = tt !== null && s.mode === 'race';
    if (on !== this.on) {
      this.on = on;
      this.root.classList.toggle('on', on);
    }
    if (!tt || !on) return;
    if (tt.n !== this.n) {
      this.n = tt.n;
      this.slot.textContent = '';
      this.pic = new StickerPic(this.slot, tt.id);
      this.title.textContent = tt.isNew ? t('ui.newSticker') : t('ui.anotherSticker');
      this.name.textContent = STICKER_BY_ID.get(tt.id)?.name ?? '';
      this.root.classList.toggle('again', !tt.isNew);
      this.root.classList.remove('out');
      replay(this.root, 'in');
    }
    this.pic?.refresh();
    this.root.classList.toggle('out', tt.t < 0.4);
  }
}
