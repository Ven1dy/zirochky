import { button, el, type Component } from './dom';
import { fpsIcon, gearIcon, globeIcon, handIcon, noteIcon, resetIcon, speakerIcon, tiltIcon, vibeIcon } from './icons';
import { lang, langName, stepLang, t } from '../../i18n';
import { sandboxIcon } from './locks';
import type { UiActions, UiState } from '../types';
import { appSize } from '../../core/Orient';

interface Row {
  /** The row (a <button>; a <div> for volume rows, which hold a slider). */
  btn: HTMLElement;
  /** Hidden when the device can't do it. */
  can: (s: UiState) => boolean;
  /** Switch rows: on/off. */
  on?: (s: UiState) => boolean;
  /** Value rows (FPS): the text in the pill instead of a switch. */
  val?: (s: UiState) => string;
  valEl?: HTMLElement;
  /** Volume rows: the slider in place of the hint. */
  vol?: (s: UiState) => number;
  slider?: HTMLInputElement;
  /** What hides when the device can't do it. */
  box: HTMLElement;
  last: string;
}

interface Def {
  icon: string;
  title: string;
  hint: string;
  act: () => void;
  can?: (s: UiState) => boolean;
  on?: (s: UiState) => boolean;
  val?: (s: UiState) => string;
  vol?: (s: UiState) => number;
  setVol?: (v: number) => void;
  /** Block: 0 = «Звук і вібрація», 1 = «Гра і керування» (default). */
  sec?: 0 | 1;
}

/** Seconds to hold «Так, обнулити». */
const HOLD_S = 1.6;
/** The soft white flash of the wipe; index.html builds the same one after the reload. */
const FLASH_CSS =
  'position:fixed;inset:0;z-index:1000;pointer-events:auto;' +
  'background:radial-gradient(circle at 50% 45%,#fff 0%,#fffdf6 45%,#fff1cf 100%);';

/** Modal «Налаштування» with big toggles, opened from the gear button in the menu. */
export class SettingsPanel implements Component {
  readonly button: HTMLButtonElement;
  private modal: HTMLElement;
  private rows: Row[] = [];
  private isOpen = false;
  private last: UiState | null = null;
  private list: HTMLElement;
  private card: HTMLElement;
  /** «Ви впевнені?» over the list before the progress is wiped. */
  private ask: HTMLElement;
  /** Press-and-hold of «Так, обнулити»: fill 0..1 and its frame loop. */
  private holdP = 0;
  private holdRaf = 0;
  private holdBtnEl: HTMLElement | null = null;
  private holdStop: () => void = () => {};
  private wiping = false;

  constructor(menuRoot: HTMLElement, col: HTMLElement, private actions: UiActions) {
    this.button = button('round-btn ui-hit', col, gearIcon, t('settings.title'));
    this.button.addEventListener('click', () => {
      actions.uiClick();
      this.setOpen(true);
    });

    this.modal = el('div', 'lb-modal ui-hit', menuRoot);
    this.modal.hidden = true;
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });
    this.modal.classList.add('set-modal');
    const card = (this.card = el('div', 'lb-card glass set-card', this.modal));
    el('div', 'lb-title t-ink', card, t('settings.title'));
    button('lb-x ui-hit', card, '×', t('settings.close')).addEventListener('click', () => this.close());
    // Landscape: «Звук і вібрація» | «Гра і керування», then «Мова» | «Почати спочатку» under them
    // (portrait: all stacked). Every hint is one line; fit() scales the card to the screen.
    const list = (this.list = el('div', 'set-list', card));
    const secs = [t('settings.secSound'), t('settings.secGame')].map((title) => {
      const sec = el('div', 'set-sec', list);
      el('div', 'set-sec-t', sec, title);
      return sec;
    });
    const defs: Def[] = [
      {
        icon: noteIcon, title: t('settings.music'), hint: t('settings.musicHint'), act: () => actions.toggleMusic(),
        sec: 0, on: (s) => s.musicOn, vol: (s) => s.musicVol, setVol: (v) => actions.setMusicVolume(v),
      },
      {
        icon: speakerIcon, title: t('settings.sfx'), hint: t('settings.sfxHint'), act: () => actions.toggleSfx(),
        sec: 0, on: (s) => s.sfxOn, vol: (s) => s.sfxVol, setVol: (v) => actions.setSfxVolume(v),
      },
      {
        // On: «Пісочниця» (everything open). Off: «Проходження» (unlock with stars), see config/shop.ts.
        icon: sandboxIcon, title: t('settings.sandbox'), hint: t('settings.sandboxHint'),
        act: () => actions.setPlay(this.last?.play === 'sandbox' ? 'story' : 'sandbox'), on: (s) => s.play === 'sandbox',
      },
      {
        icon: handIcon, title: t('settings.oneTouch'), hint: t('settings.oneTouchHint'),
        act: () => actions.toggleSetting('oneTouch'), on: (s) => s.settings.oneTouch,
      },
      {
        icon: tiltIcon, title: t('settings.tilt'), hint: t('settings.tiltHint'), act: () => actions.toggleSetting('tilt'),
        on: (s) => s.settings.tilt, can: (s) => s.settings.canTilt || import.meta.env.DEV,
      },
      {
        icon: vibeIcon, title: t('settings.haptics'), hint: t('settings.hapticsHint'), act: () => actions.toggleSetting('haptics'), sec: 0,
        on: (s) => s.settings.haptics, can: (s) => s.settings.canVibrate,
      },
      { icon: fpsIcon, title: t('settings.fps'), hint: t('settings.fpsHint'), act: () => actions.cycleFps(), val: (s) => `${s.fpsCap}` },
    ];
    for (const d of defs) {
      const sec = secs[d.sec ?? 1];
      // Music / sounds: the volume slider sits under the title instead of a hint. A slider can't live
      // inside a <button>, so that row is a <div> and ignores clicks that come from the slider.
      const btn = d.setVol ? el('div', 'set-row set-volrow ui-hit', sec) : button('set-row ui-hit', sec, '', d.title);
      el('span', 'set-ico', btn, d.icon);
      const txt = el('span', 'set-txt', btn);
      el('b', '', txt, d.title);
      const slider = d.setVol ? this.slider(txt, d.title, d.setVol) : undefined;
      if (!d.setVol) el('i', '', txt, d.hint);
      let valEl: HTMLElement | undefined;
      if (d.val) {
        const pill = el('span', 'set-val', btn);
        el('small', '', pill, 'FPS');
        valEl = el('span', '', pill);
      } else {
        el('span', 'set-sw', btn).append(el('span', 'set-knob'));
      }
      if (d.setVol) {
        btn.setAttribute('role', 'button');
        btn.setAttribute('aria-label', d.title);
      }
      btn.addEventListener('click', (e) => {
        if ((e.target as Element).closest('.set-vol')) return;
        actions.uiClick();
        d.act();
      });
      this.rows.push({
        btn, can: d.can ?? (() => true), on: d.on, val: d.val, valEl, vol: d.vol, slider, box: btn, last: '',
      });
    }
    this.langRow(list);
    this.ask = this.resetRow(card, list);
    window.addEventListener('resize', () => this.fit());
    void document.fonts?.ready.then(() => this.fit());
  }

  /**
   * Scale the card (its --fit, which multiplies --u) so the whole panel fits the screen with every
   * hint on one line: down to the width always, and to the height in landscape (portrait scrolls).
   */
  private fit(): void {
    if (!this.isOpen || this.list.hidden) return;
    const card = this.card;
    const ms = getComputedStyle(this.modal);
    const availW = this.modal.clientWidth - parseFloat(ms.paddingLeft) - parseFloat(ms.paddingRight);
    const availH = this.modal.clientHeight - parseFloat(ms.paddingTop) - parseFloat(ms.paddingBottom);
    const { w: vw, h: vh } = appSize();
    const landscape = vw >= vh;
    let fit = 1;
    // Two passes: a few things (borders, the 44px close button) don't scale with --u.
    for (let i = 0; i < 2; i++) {
      card.style.setProperty('--fit', fit.toFixed(4));
      const w = card.offsetWidth;
      const h = card.offsetHeight - this.list.clientHeight + this.list.scrollHeight;
      const k = Math.min(availW / w, landscape ? availH / h : Infinity);
      if (k >= 1 && i > 0) break;
      fit = Math.min(1, fit * k * 0.995);
    }
    card.style.setProperty('--fit', fit.toFixed(4));
  }

  /**
   * «Мова»: ‹ name › — the arrows step through the languages (a tap on the row = next). The switch
   * rebuilds the whole UI at once (DomUi listens to the i18n module) and reopens this panel.
   */
  private langRow(sec: HTMLElement): void {
    const row = el('div', 'set-row set-lang ui-hit', sec);
    el('span', 'set-ico', row, globeIcon);
    const txt = el('span', 'set-txt', row);
    el('b', '', txt, t('settings.lang'));
    if (lang() !== 'en') el('i', '', txt, 'Language'); // findable by someone who can't read the current one
    const pick = el('span', 'set-lang-pick', row);
    const step = (dir: 1 | -1) => (e: Event): void => {
      e.stopPropagation();
      this.actions.uiClick();
      void stepLang(dir);
    };
    button('set-lang-arr ui-hit', pick, '‹', t('settings.langPrev')).addEventListener('click', step(-1));
    el('span', 'set-lang-name', pick, langName());
    button('set-lang-arr ui-hit', pick, '›', t('settings.langNext')).addEventListener('click', step(1));
    row.addEventListener('click', step(1));
  }

  /** «Почати спочатку» at the end of «Гра і керування», and its «Ви впевнені?» question. */
  private resetRow(card: HTMLElement, sec: HTMLElement): HTMLElement {
    const btn = button('set-row set-reset ui-hit', sec, '', t('settings.reset'));
    el('span', 'set-ico', btn, resetIcon);
    const txt = el('span', 'set-txt', btn);
    el('b', '', txt, t('settings.reset'));
    el('i', '', txt, t('settings.resetHint'));
    btn.addEventListener('click', () => {
      this.actions.uiClick();
      this.setAsk(true);
    });

    const ask = el('div', 'set-ask', card);
    ask.hidden = true;
    el('span', 'set-ask-ico', ask, resetIcon);
    el('div', 'set-ask-q t-ink', ask, t('settings.askQ'));
    el('div', 'set-ask-t', ask, t('settings.askText'));
    const btns = el('div', 'set-ask-btns', ask);
    button('set-ask-no ui-hit', btns, t('settings.askNo'), t('settings.askNoLabel')).addEventListener('click', () => {
      this.actions.uiClick();
      this.setAsk(false);
    });
    this.holdBtn(btns);
    return ask;
  }

  /**
   * «Так, обнулити» works only when held: it fills up left to right (drains back when let go too early),
   * then a soft white flash covers the screen and the progress is wiped. The flash carries over the
   * reload (index.html) and fades out over the fresh game (main.ts).
   */
  private holdBtn(parent: HTMLElement): void {
    const b = button('set-ask-yes set-hold ui-hit', parent, '', t('settings.holdLabel'));
    el('span', 'hold-fill', b);
    const txt = el('span', 'hold-txt t-ink', b, t('settings.holdYes'));
    el('small', '', txt, t('settings.holdSub'));
    this.holdBtnEl = b;
    let held = false;
    let last = 0;
    const tick = (t: number): void => {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      this.holdP = Math.max(0, Math.min(1, this.holdP + (held ? dt / HOLD_S : (-dt * 3) / HOLD_S)));
      b.style.setProperty('--p', this.holdP.toFixed(3));
      if (this.holdP >= 1) {
        held = false;
        this.holdRaf = 0;
        this.wipe();
        return;
      }
      this.holdRaf = this.holdP > 0 || held ? requestAnimationFrame(tick) : 0;
    };
    const down = (e: PointerEvent): void => {
      if (this.wiping) return;
      b.setPointerCapture?.(e.pointerId);
      if (!held) this.actions.uiClick();
      held = true;
      b.classList.add('held');
      if (!this.holdRaf) {
        last = performance.now();
        this.holdRaf = requestAnimationFrame(tick);
      }
    };
    const up = (): void => {
      held = false;
      b.classList.remove('held');
    };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    this.holdStop = up;
  }

  private wipe(): void {
    this.wiping = true;
    this.holdBtnEl?.classList.add('done');
    const f = el('div', '');
    f.id = 'reset-flash';
    f.style.cssText = FLASH_CSS + 'opacity:0;transition:opacity 0.7s ease-in;';
    document.body.appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => (f.style.opacity = '1')));
    try {
      sessionStorage.setItem('zr-flash', '1');
    } catch {
      /* no session storage: the new page just starts without the fade-out */
    }
    setTimeout(() => this.actions.resetGame(), 800);
  }

  private setAsk(v: boolean): void {
    this.ask.hidden = !v;
    this.list.hidden = v;
    this.holdStop();
    if (this.holdRaf) cancelAnimationFrame(this.holdRaf);
    this.holdRaf = 0;
    this.holdP = 0;
    this.holdBtnEl?.style.setProperty('--p', '0');
  }

  /** Volume slider 0..100 under a switch row; a click sounds at the new level when released. */
  private slider(box: HTMLElement, title: string, set: (v: number) => void): HTMLInputElement {
    const wrap = el('label', 'set-vol', box);
    el('span', 'set-vol-ico', wrap, '🔈');
    const input = el('input', 'set-range ui-hit', wrap);
    input.type = 'range';
    input.min = '0';
    input.max = '100';
    input.step = '1';
    input.tabIndex = -1;
    input.setAttribute('aria-label', t('settings.volume', { title }));
    el('span', 'set-vol-ico', wrap, '🔊');
    input.addEventListener('input', () => {
      input.style.setProperty('--p', `${input.value}%`);
      set(Number(input.value) / 100);
    });
    input.addEventListener('change', () => {
      this.actions.uiClick();
      input.blur(); // the game owns the arrow keys
    });
    return input;
  }

  private close(): void {
    this.actions.uiClick();
    this.setOpen(false);
  }

  /** Close silently (mode change). */
  reset(): void {
    this.setOpen(false);
  }

  /** Open silently (the UI was rebuilt in a new language while the panel was up). */
  open(): void {
    this.setOpen(true);
  }

  get opened(): boolean {
    return this.isOpen;
  }

  private setOpen(v: boolean): void {
    this.isOpen = v;
    this.setAsk(false);
    this.modal.hidden = !v;
    if (v && this.last) this.update(this.last);
    this.fit();
  }

  update(s: UiState): void {
    this.last = s;
    if (!this.isOpen) return;
    let shown = false;
    for (const r of this.rows) {
      const can = r.can(s);
      const on = r.on ? r.on(s) : false;
      const val = r.val ? r.val(s) : '';
      const vol = r.vol ? Math.round(r.vol(s) * 100) : 0;
      const key = `${can}|${on}|${val}|${vol}`;
      if (key === r.last) continue;
      r.last = key;
      if (r.box.hidden !== !can) shown = true;
      r.box.hidden = !can;
      if (r.slider) {
        r.slider.value = String(vol);
        r.slider.style.setProperty('--p', `${vol}%`);
        r.box.classList.toggle('off', !on);
      }
      if (r.on) {
        r.btn.classList.toggle('on', on);
        r.btn.setAttribute('aria-pressed', String(on));
      }
      if (r.valEl) r.valEl.textContent = val;
    }
    if (shown) this.fit();
  }
}
