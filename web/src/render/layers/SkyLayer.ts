/**
 * Sky: gradient, night stars, shooting star, sun and moon (all ungraded, `back`) and the drifting
 * clouds (`clouds`, put inside the graded world container).
 */

import { Container, Sprite, Texture } from 'pixi.js';
import { ShapeBatch } from '../ShapeBatch';
import { DAY_LEN, PAR_PEAKS, PAR_SKY } from '../../config/constants';
import { css, mix } from '../../core/color';
import { TAU, fposmod, hash, lerp } from '../../core/math';
import type { TextureBank } from '../TextureBank';
import type { FrameCtx } from '../FrameCtx';

const GRAD_H = 256;
const TOP_PAD = 30;
const N_STARS = 90;
const N_CLOUDS = 5;
const RAINBOW = [0xff5d5d, 0xff9a4d, 0xffe14d, 0x7ddc6b, 0x5cc8ff, 0x6a8cff, 0xa97cf0];

export class SkyLayer {
  readonly back = new Container();
  readonly clouds = new Container();

  private readonly gradCanvas: HTMLCanvasElement;
  private readonly gradTex: Texture;
  private readonly gradSprite: Sprite;
  private gradKey = '';

  /** Everything that slides with PAR_PEAKS. */
  private readonly far = new Container();
  private readonly stars = new ShapeBatch();
  private readonly glow = new ShapeBatch();
  /** The rainbow after a shower (behind sun and clouds). */
  private readonly bow = new ShapeBatch();
  private readonly sunSpr: Sprite | null;
  private readonly moonSpr: Sprite | null;
  private readonly cloudSpr: Sprite[] = [];
  /** x, y (0..1 shares), radius, phase */
  private readonly dots: [number, number, number, number][] = [];

  constructor(private readonly bank: TextureBank) {
    this.gradCanvas = document.createElement('canvas');
    this.gradCanvas.width = 1;
    this.gradCanvas.height = GRAD_H;
    this.gradTex = Texture.from(this.gradCanvas);
    this.gradSprite = new Sprite(this.gradTex);
    this.back.addChild(this.gradSprite);

    for (let i = 0; i < N_STARS; i++) {
      this.dots.push([Math.random(), Math.pow(Math.random(), 1.4), 0.8 + Math.random() * 1.6, Math.random() * TAU]);
    }

    const mk = (key: string): Sprite | null => {
      const b = this.bank.get(key);
      if (!b) return null;
      const s = new Sprite(b.tex);
      s.anchor.set(b.ax, b.ay);
      s.visible = false;
      return s;
    };
    this.sunSpr = mk('sun');
    this.moonSpr = mk('moon');
    this.far.addChild(this.stars, this.bow, this.glow);
    if (this.sunSpr) this.far.addChild(this.sunSpr);
    if (this.moonSpr) this.far.addChild(this.moonSpr);
    this.back.addChild(this.far);

    for (let i = 0; i < N_CLOUDS; i++) {
      const s = mk('cloud');
      if (!s) break;
      s.visible = true;
      const sc = 0.55 + ((i * 53) % 4) * 0.14;
      s.scale.set(sc);
      s.y = 46 + ((i * 37) % 5) * 22;
      this.cloudSpr.push(s);
      this.clouds.addChild(s);
    }
  }

  update(f: FrameCtx): void {
    const { view, world } = f;
    const h = view.horizon;
    this.updateGradient(f, h);

    const sh = view.cam * PAR_PEAKS;
    this.far.x = sh;
    this.drawStars(f, h, sh);
    this.drawSunMoon(f, h);
    this.drawRainbow(f, h);

    const span = view.w + 360;
    // Rain clouds are greyer.
    const cloudTint = mix(0xffffff, 0xaab3c0, world.weather.rain);
    for (let i = 0; i < this.cloudSpr.length; i++) {
      this.cloudSpr[i].tint = cloudTint;
      this.cloudSpr[i].x = fposmod(i * 331 + world.clock * (8 + i * 2) + view.cam * PAR_SKY, span) - 180;
    }
  }

  private updateGradient(f: FrameCtx, h: number): void {
    const { view, world } = f;
    const totalH = h + 4 + TOP_PAD;
    const my = (h * 0.6 + TOP_PAD) / totalH;
    const key = `${world.skyTop},${world.skyMid},${world.skyBot},${my.toFixed(3)}`;
    if (key !== this.gradKey) {
      this.gradKey = key;
      const ctx = this.gradCanvas.getContext('2d');
      if (ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, GRAD_H);
        g.addColorStop(0, css(world.skyTop));
        g.addColorStop(Math.min(1, Math.max(0, my)), css(world.skyMid));
        g.addColorStop(1, css(world.skyBot));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 1, GRAD_H);
        this.gradTex.source.update();
      }
    }
    this.gradSprite.x = -TOP_PAD;
    this.gradSprite.y = -TOP_PAD;
    this.gradSprite.width = view.w + TOP_PAD * 2;
    this.gradSprite.height = totalH;
  }

  private skyPath(k: number, h: number, w: number): [number, number] {
    const kk = Math.min(1, Math.max(0, k));
    const low = h + 56;
    return [w * lerp(0.6, 0.95, kk), low - (low - 84) * Math.pow(Math.sin(Math.PI * kk), 0.45)];
  }

  private drawStars(f: FrameCtx, h: number, sh: number): void {
    const { view, world, clock } = f;
    const g = this.stars;
    g.clear();
    const night = world.night;
    if (night < 0.02) return;
    const w = view.w;
    for (let i = 0; i < this.dots.length; i++) {
      const [dx, dy, dr, ph] = this.dots[i];
      const x = fposmod(dx * w + sh, w) - sh;
      const y = 8 + dy * (h - 30);
      const tw = 0.55 + 0.45 * Math.sin(clock * (1.2 + dr) + ph);
      const a = night * tw;
      if (i % 9 === 0) sparkle(g, x, y, 4 + dr * 2.2, 0xffffd9, a);
      else g.circle(x, y, dr).fill({ color: 0xffffeb, alpha: a });
    }
    const cyc = clock % 7;
    if (cyc < 0.9 && night > 0.5) {
      const n = Math.floor(clock / 7);
      const sx = w * (0.08 + 0.45 * hash(n));
      const sy = 20 + 60 * hash(n + 9);
      const len = Math.hypot(1, 0.35);
      const dx = 1 / len;
      const dy = 0.35 / len;
      const hx = sx + dx * cyc * 420;
      const hy = sy + dy * cyc * 420;
      const a2 = night * (1 - cyc / 0.9);
      g.moveTo(hx - dx * 80, hy - dy * 80).lineTo(hx, hy).stroke({ width: 3, color: 0xffffe6, alpha: 0.5 * a2 });
      sparkle(g, hx, hy, 8, 0xffffe6, a2);
    }
  }

  /** A big soft rainbow arc (seven bands), its feet hidden behind the hills. */
  private drawRainbow(f: FrameCtx, h: number): void {
    const g = this.bow;
    g.clear();
    const k = f.world.weather.rainbow * (1 - f.world.night);
    if (k < 0.01) return;
    const w = f.view.w;
    const R = Math.max(w * 0.3, 300);
    const bw = R * 0.055;
    const cx = w * 0.46;
    const cy = h + R * 0.5;
    const breathe = 0.9 + 0.1 * Math.sin(f.clock * 0.8);
    for (let b = 0; b < RAINBOW.length; b++) {
      const r = R - b * bw;
      const steps = 36;
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI + (Math.PI * i) / steps;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r * 0.9;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke({ width: bw + 1, color: RAINBOW[b], alpha: 0.42 * k * breathe });
    }
  }

  private drawSunMoon(f: FrameCtx, h: number): void {
    const { view, world, clock } = f;
    const g = this.glow;
    g.clear();
    const ks = fposmod(world.dayNow - 184, DAY_LEN) / 142;
    if (this.sunSpr) {
      this.sunSpr.visible = ks <= 1;
      if (ks <= 1) {
        const [x, y] = this.skyPath(ks, h, view.w);
        const gl = mix(0xfff299, 0xff9e61, world.warm);
        g.circle(x, y, 92).fill({ color: gl, alpha: 0.18 });
        g.circle(x, y, 66).fill({ color: gl, alpha: 0.22 });
        this.sunSpr.position.set(x, y);
      }
    }
    const km = (world.dayNow - 124) / 70;
    if (this.moonSpr) {
      const on = km >= 0 && km <= 1;
      this.moonSpr.visible = on;
      if (on) {
        const [x, y] = this.skyPath(km, h, view.w);
        g.circle(x, y, 90).fill({ color: 0xd9e6ff, alpha: 0.1 });
        g.circle(x, y, 62).fill({ color: 0xebf0ff, alpha: 0.16 });
        this.moonSpr.position.set(x, y);
        this.moonSpr.rotation = Math.sin(clock * 0.9) * 0.08;
      }
    }
  }
}

function sparkle(g: ShapeBatch, cx: number, cy: number, r: number, color: number, alpha: number): void {
  if (r < 0.8) return;
  const t = r * 0.28;
  g.poly([cx, cy - r, cx + t, cy - t, cx + r, cy, cx + t, cy + t, cx, cy + r, cx - t, cy + t, cx - r, cy, cx - t, cy - t]).fill({ color, alpha });
}
