/**
 * Phones: the game is landscape only. While a phone shows the page upright (auto-rotate locked, or just
 * held that way), the whole page (canvas, UI, entry screen) is drawn turned by 90°: hold the phone sideways
 * (its top to the left) and the game is the right way up at once, without unlocking rotation. When the
 * browser turns to landscape for real, the turn simply drops. Fullscreen also locks landscape where it can
 * (see Fullscreen.ts).
 *
 * Everything that reads screen positions must go through here while turned: `appSize()` instead of
 * innerWidth/innerHeight, `toApp()` for pointer coordinates, `appRect()` for getBoundingClientRect().
 * `html.phone` marks a phone (the HUD has its own phone layout), `html.rot` the turned page.
 * Debug: `?phone` makes any screen a phone, `?rot` turns any portrait window.
 */

import './orient.css';

const params = new URLSearchParams(location.search);
const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** A phone (not a tablet): a touch screen whose short side is small. */
export const isPhone = params.has('phone') || (coarse && Math.min(screen.width, screen.height) <= 540);

let rotated = false;
const listeners: (() => void)[] = [];

/** The page is drawn turned by 90° clockwise right now. */
export function isRotated(): boolean {
  return rotated;
}

/** Called after the page turns or turns back. */
export function onRotate(fn: () => void): void {
  listeners.push(fn);
}

/** The game's own width and height in CSS px (swapped while turned). */
export function appSize(): { w: number; h: number } {
  return rotated ? { w: innerHeight, h: innerWidth } : { w: innerWidth, h: innerHeight };
}

/** Viewport (clientX, clientY) -> the game's own coordinates. */
export function toApp(x: number, y: number): { x: number; y: number } {
  return rotated ? { x: y, y: innerWidth - x } : { x, y };
}

/** A getBoundingClientRect() in the game's own coordinates. */
export function appRect(r: DOMRect): { left: number; top: number; right: number; bottom: number; width: number; height: number } {
  if (!rotated) return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  const top = innerWidth - r.right;
  return { left: r.top, top, right: r.bottom, bottom: top + r.width, width: r.height, height: r.width };
}

/**
 * The screen's turn (0/90/180/270) as the game sees it: the browser's own angle, plus 90 while the page is
 * drawn turned (the phone is then held like a landscape screen at 90°). Tilt steering reads it.
 */
export function viewAngle(): number {
  const so = typeof screen !== 'undefined' ? screen.orientation : undefined;
  const a = (so ? so.angle : ((window as unknown as { orientation?: number }).orientation ?? 0)) + (rotated ? 90 : 0);
  return ((a % 360) + 360) % 360;
}

function apply(): void {
  const root = document.documentElement;
  const W = innerWidth;
  const H = innerHeight;
  const rot = (isPhone || params.has('rot')) && H > W;
  root.style.setProperty('--app-w', `${rot ? H : W}px`);
  root.style.setProperty('--app-h', `${rot ? W : H}px`);
  if (rot === rotated) return;
  rotated = rot;
  root.classList.toggle('rot', rot);
  for (const fn of listeners) fn();
}

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('phone', isPhone);
  apply();
  // Registered before Pixi's own resize (which waits a frame and then reads #stage), so it sees the new size.
  addEventListener('resize', apply);
  addEventListener('orientationchange', apply);
}
