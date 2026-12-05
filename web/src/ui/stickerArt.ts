/** Lazy sticker pictures for the DOM: the renderer bakes them, the UI asks by id (null = not ready yet). */

import { el } from './components/dom';

export type StickerArtFn = (id: string) => string | null;

let provider: StickerArtFn = () => null;

export function setStickerArt(fn: StickerArtFn): void {
  provider = fn;
}

const PER_FRAME = 2;
const queue: StickerPic[] = [];
let pumping = false;

function pump(): void {
  for (let n = 0; n < PER_FRAME && queue.length; n++) queue.shift()!.refresh();
  if (queue.length) requestAnimationFrame(pump);
  else pumping = false;
}

/** A square picture slot: the sticker image once its art is available, a soft circle until then. */
export class StickerPic {
  readonly root: HTMLElement;
  private img: HTMLImageElement | null = null;

  private wanted: boolean;

  /** `lazy`: bake nothing until `want()` is called (the album: ~170 pics, baked a few per frame as pages show). */
  constructor(parent: HTMLElement, private id: string, cls = '', lazy = false) {
    this.root = el('div', `st-pic ${cls}`, parent);
    el('div', 'st-ph', this.root);
    this.wanted = !lazy;
    this.refresh();
  }

  /** Ask for the picture: it is baked soon, a couple of pics per frame. */
  want(): void {
    if (this.wanted) return;
    this.wanted = true;
    queue.push(this);
    if (!pumping) {
      pumping = true;
      requestAnimationFrame(pump);
    }
  }

  /** Swap the placeholder for the picture as soon as it exists. Cheap to call every frame. */
  refresh(): void {
    if (this.img || !this.wanted) return;
    const url = provider(this.id);
    if (!url) return;
    const img = el('img', '', this.root);
    img.src = url;
    img.alt = '';
    img.draggable = false;
    this.img = img;
    this.root.classList.add('ready');
  }
}
