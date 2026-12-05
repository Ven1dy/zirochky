/**
 * Entry screen: the game's own road, much simplified, with our car from behind catching the stars
 * that come down its lanes. Its own tiny entry (index.html loads it before the game bundle), so it is
 * up while Pixi and the sprites download. main.ts calls `window.zrSplash.ready(wait)` once the game is
 * ready: then a big ▶ pops in (or, for debug links and automation, the splash just fades out).
 */

import './splash.css';
import { CAR_Y, DEPTH, HORIZON, LANE_W_BY } from '../config/constants';
import { appSize } from '../core/Orient';

export interface SplashApi {
  /** The game is ready. `wait` = show ▶ and wait for a tap; else fade out now. `onClose` runs as it fades. */
  ready(wait: boolean, onClose?: () => void): void;
}

declare global {
  interface Window {
    zrSplash?: SplashApi;
  }
}

const LANES = 3;
const LANE_W = LANE_W_BY[3];
const SPEED = 520; // road units / s
const FAR = 2600; // stars appear this far ahead
const INK = '#3a2b4d';

function mount(root: HTMLElement): SplashApi {
  root.replaceChildren();
  root.classList.add('sp-live');
  const canvas = document.createElement('canvas');
  const title = document.createElement('div');
  title.className = 'sp-title';
  title.innerHTML = '<span class="sp-star">⭐</span> <span id="splash-title">Зірочки</span>';
  const play = document.createElement('button');
  play.className = 'sp-play';
  play.type = 'button';
  play.setAttribute('aria-label', '▶');
  play.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M36 24 L78 50 L36 76 Z"/></svg>';
  root.append(canvas, title, play);
  const ctx = canvas.getContext('2d')!;

  // Our car from behind: the same sprite frames as in the game.
  const frames = Array.from({ length: 6 }, (_, i) => {
    const img = new Image();
    img.src = `heroes/car/back_${i}.webp`;
    return img;
  });

  // Logical 1280x720 view like the game's View: k = logical → CSS px.
  let W = 0, H = 0, dpr = 1, k = 1, w = 0, h = 0;
  const resize = (): void => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    ({ w: W, h: H } = appSize());
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    k = Math.min(W / 1280, H / 720);
    w = W / k;
    h = H / k;
  };
  resize();
  addEventListener('resize', resize);
  const scaleAt = (d: number): number => 1 / Math.max(0.02, 1 + d / DEPTH);
  const projY = (d: number): number => h * HORIZON + (h * CAR_Y - h * HORIZON) * scaleAt(d);
  const projX = (x: number, d: number): number => w / 2 + x * scaleAt(d); // x = offset from the road centre
  const laneX = (i: number): number => (i - (LANES - 1) / 2) * LANE_W;

  let t = 0;
  let road = 0;
  let carLane = 1; // fractional while it glides
  let nextStar = 300;
  const stars: { lane: number; d: number }[] = [];

  const step = (dt: number): void => {
    t += dt;
    road += SPEED * dt;
    nextStar -= SPEED * dt;
    if (nextStar <= 0) {
      stars.push({ lane: Math.floor(Math.random() * LANES), d: FAR });
      nextStar = 220 + Math.random() * 360;
    }
    for (const s of stars) s.d -= SPEED * dt;
    // The car glides to the lane of the nearest star ahead and catches it.
    const next = stars.find((s) => s.d > 0);
    if (next) carLane += (next.lane - carLane) * Math.min(1, dt * 5);
    for (let i = stars.length - 1; i >= 0; i--) if (stars[i].d < 0) stars.splice(i, 1);
  };

  const draw = (): void => {
    ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const hz = h * HORIZON;
    // grass
    ctx.fillStyle = '#7fcf6a';
    ctx.fillRect(0, hz, w, h - hz);
    // road: a trapezoid from the horizon down past the bottom
    const half = (LANES * LANE_W) / 2 + 24;
    const dNear = -150;
    ctx.fillStyle = '#7b7f96';
    ctx.beginPath();
    ctx.moveTo(projX(-half, 1e5), hz);
    ctx.lineTo(projX(half, 1e5), hz);
    ctx.lineTo(projX(half, dNear), projY(dNear));
    ctx.lineTo(projX(-half, dNear), projY(dNear));
    ctx.fill();
    // lane dashes scrolling toward us
    ctx.fillStyle = '#ffffff';
    const per = 160;
    for (let l = 1; l < LANES; l++) {
      const x = laneX(l - 0.5);
      for (let d = per - (road % per) - per; d < FAR; d += per) {
        const d2 = d + per * 0.5;
        if (d2 < dNear) continue;
        const y1 = projY(Math.max(dNear, d));
        const y2 = projY(d2);
        const hw1 = 5 * scaleAt(Math.max(dNear, d));
        const hw2 = 5 * scaleAt(d2);
        ctx.beginPath();
        ctx.moveTo(projX(x, d2) - hw2, y2);
        ctx.lineTo(projX(x, d2) + hw2, y2);
        ctx.lineTo(projX(x, Math.max(dNear, d)) + hw1, y1);
        ctx.lineTo(projX(x, Math.max(dNear, d)) - hw1, y1);
        ctx.fill();
      }
    }
    // stars, far ones first
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i];
      const sc = scaleAt(s.d);
      star(projX(laneX(s.lane), s.d), projY(s.d) - 70 * sc, 34 * sc, Math.sin(t * 3 + i) * 0.25);
    }
    // the car
    const img = frames[Math.floor(t * 12) % frames.length];
    if (img.complete && img.naturalWidth) {
      const size = 300; // logical px for the 384px frame
      const ax = (192 / 384) * size;
      const ay = (290 / 384) * size;
      const bob = Math.abs(Math.sin(t * 9)) * 3;
      ctx.drawImage(img, projX(laneX(carLane), 0) - ax, h * CAR_Y - ay - bob, size, size);
    }
  };

  const star = (x: number, y: number, r: number, rot: number): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 ? r * 0.48 : r;
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * 0.28;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#ffe14a';
    ctx.fill();
    ctx.restore();
  };

  let raf = 0;
  let last = performance.now();
  const frame = (now: number): void => {
    if (!canvas.isConnected) return; // boot failed and the splash text replaced us
    step(Math.max(0, Math.min((now - last) / 1000, 0.05)));
    last = now;
    draw();
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  let closing = false;
  let closeCb: (() => void) | undefined;
  const close = (): void => {
    if (closing) return;
    closing = true;
    closeCb?.();
    root.classList.add('gone');
    setTimeout(() => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      root.remove();
    }, 600);
  };
  play.addEventListener('click', close);

  return {
    ready(wait, onClose) {
      closeCb = onClose;
      if (!wait) return close();
      root.classList.add('sp-ready');
    },
  };
}

const root = document.getElementById('splash');
if (root) window.zrSplash = mount(root);
