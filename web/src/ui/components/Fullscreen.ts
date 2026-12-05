import { t } from '../../i18n';
import { button } from './dom';
import { fullscreenExitIcon, fullscreenIcon } from './icons';
import type { UiActions } from '../types';

/** Fullscreen API with the old WebKit names (iPad Safari < 16.4). */
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

const doc = document as FsDoc;
const isFull = (): boolean => !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
const supported = (): boolean => {
  const de = document.documentElement as FsEl;
  return !!(document.fullscreenEnabled || de.webkitRequestFullscreen);
};

function toggle(): void {
  try {
    if (isFull()) {
      void (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.())?.catch?.(() => {});
    } else {
      const de = document.documentElement as FsEl;
      const p = de.requestFullscreen ? de.requestFullscreen({ navigationUI: 'hide' }) : de.webkitRequestFullscreen?.();
      // Phones (Android): in fullscreen the screen may be locked to landscape, auto-rotate or not; where
      // it can't, a phone held upright keeps the page drawn turned (core/Orient.ts).
      void Promise.resolve(p)
        .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape'))
        .catch(() => {});
    }
  } catch {
    /* the browser said no (iframe without allowfullscreen, etc.) */
  }
}

/**
 * «На весь екран»: a round corner button that toggles browser fullscreen for the whole page.
 * Hidden where the browser can't (iPhone Safari, already an installed app in standalone mode).
 */
export class FullscreenButton {
  readonly button: HTMLButtonElement;

  constructor(col: HTMLElement, actions: UiActions) {
    this.button = button('round-btn fs-btn ui-hit', col, fullscreenIcon, t('ui.fullscreen'));
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches;
    this.button.hidden = !supported() || !!standalone;
    this.button.addEventListener('click', () => {
      actions.uiClick();
      toggle();
    });
    const paint = (): void => {
      const full = isFull();
      this.button.innerHTML = full ? fullscreenExitIcon : fullscreenIcon;
      this.button.setAttribute('aria-label', t(full ? 'ui.fullscreenExit' : 'ui.fullscreen'));
    };
    // the UI is rebuilt on a language switch: a dropped button unhooks itself on the next change
    const sync = (): void => {
      if (this.button.isConnected) return paint();
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    paint();
  }
}
