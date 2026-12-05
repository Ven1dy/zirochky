/**
 * Screen-space effects over the world: wind streaks at speed, knocked-away obstacle pieces,
 * debris, sparkle pops and confetti, seasonal weather, floating texts and the hero's speech bubble.
 */

import { Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import { ShapeBatch } from '../ShapeBatch';
import { INK } from '../../config/constants';
import { darken, fromRgb } from '../../core/color';
import { clamp, hash, lerp, smoothstep, TAU } from '../../core/math';
import type { Game } from '../../core/Game';
import { sparkleTexture } from '../softTextures';
import { WeatherFx } from './WeatherFx';
import type { TextureBank } from '../TextureBank';

const FONT = "'Nunito Variable', 'Nunito', system-ui, sans-serif";

const floaterStyle = new TextStyle({
  fontFamily: FONT, fontWeight: '900', fontSize: 46, fill: 0xffe03f,
  stroke: { color: INK, width: 10, join: 'round' },
  dropShadow: { color: INK, alpha: 0.35, distance: 4, blur: 0, angle: Math.PI / 2 },
});
const bubbleStyle = new TextStyle({ fontFamily: FONT, fontWeight: '900', fontSize: 34, fill: INK });

export class FxLayer {
  readonly container = new Container();
  /** Sparkles and glows (additive, bloom-friendly). */
  readonly glow = new Container();
  private readonly lines = new ShapeBatch();
  private readonly flyerLayer = new Container();
  private readonly flyers: Sprite[] = [];
  private readonly g = new ShapeBatch();
  /** Rain, splashes, fireflies. */
  private readonly wx = new WeatherFx();
  private readonly sparks: Sprite[] = [];
  private readonly texts: Text[] = [];
  private readonly bubble = new Container();
  private readonly bubbleBg = new Graphics();
  private readonly bubbleText = new Text({ text: '', style: bubbleStyle });
  private bubbleSaid = '';

  constructor(private readonly bank: TextureBank) {
    this.glow.blendMode = 'add';
    this.bubbleText.anchor.set(0.5);
    this.bubble.addChild(this.bubbleBg, this.bubbleText);
    this.container.addChild(this.lines, this.flyerLayer, this.g, this.wx.shapes, this.glow, this.wx.glow, this.bubble);
  }

  update(game: Game): void {
    this.wx.update(game);
    const fx = game.fx;
    const racing = game.racing;
    this.drawSpeedLines(game);

    // Flyers: baked obstacle pieces, partly night-graded.
    const gm = game.world.gradeMul;
    const tint = fromRgb(lerp(1, gm[0], 0.6), lerp(1, gm[1], 0.6), lerp(1, gm[2], 0.6));
    let n = 0;
    for (const f of fx.flyers) {
      const sc = f.sc * Math.min(1, f.life / 0.25);
      if (sc < 0.03) continue;
      const b = this.bank.get(f.key, { variant: f.variant });
      if (!b) continue;
      let s = this.flyers[n];
      if (!s) {
        s = new Sprite();
        this.flyers.push(s);
        this.flyerLayer.addChild(s);
      }
      n++;
      s.visible = true;
      s.texture = b.tex;
      s.anchor.set(b.ax, b.ay - f.cy / Math.max(1, b.tex.height));
      s.position.set(f.x, f.y - f.cy * sc);
      s.scale.set(sc * f.face, sc);
      s.rotation = f.rot;
      s.tint = tint;
    }
    for (let i = n; i < this.flyers.length; i++) this.flyers[i].visible = false;

    // Debris, confetti, weather (one ShapeBatch).
    const g = this.g;
    g.clear();
    for (const d of fx.debris) {
      const a = clamp(d.life / d.maxl, 0, 1);
      if (d.k === 'blob') {
        const r = d.r * (0.4 + 0.6 * a);
        g.circle(d.x, d.y, r + 2.5).fill(INK);
        g.circle(d.x, d.y, r).fill(d.col);
        g.circle(d.x - r * 0.3, d.y - r * 0.3, r * 0.35).fill({ color: 0xffffff, alpha: 0.5 });
      } else if (d.k === 'straw') {
        const ax = Math.cos(d.rot) * d.r;
        const ay = Math.sin(d.rot) * d.r;
        g.moveTo(d.x - ax, d.y - ay).lineTo(d.x + ax, d.y + ay).stroke({ width: 6, color: INK, cap: 'round' });
        g.moveTo(d.x - ax, d.y - ay).lineTo(d.x + ax, d.y + ay).stroke({ width: 3, color: d.col, cap: 'round' });
      } else leaf(g, d.x, d.y, d.r, d.rot + Math.sin(d.life * 6) * 0.4, d.col);
    }
    for (const p of fx.pops) {
      if (!p.conf) continue;
      const a = clamp((p.life / p.maxl) * 3, 0, 1);
      const ang = p.life * 7 + p.x * 0.05;
      const ax = Math.cos(ang) * p.rad;
      const ay = Math.sin(ang) * p.rad;
      const bx = -ay * 0.5;
      const by = ax * 0.5;
      g.poly([p.x + ax + bx, p.y + ay + by, p.x - ax + bx, p.y - ay + by, p.x - ax - bx, p.y - ay - by, p.x + ax - bx, p.y + ay - by]).fill({ color: p.col, alpha: a });
    }
    if (racing && game.race.events.dark < 0.5) {
      for (const w of fx.weather) {
        if (w.kind === 'snow') {
          g.circle(w.x, w.y, w.r + 2.5).fill({ color: 0xbfdbff, alpha: 0.35 });
          g.circle(w.x, w.y, w.r).fill({ color: 0xffffff, alpha: 0.95 });
        } else if (w.kind === 'leaves') {
          leaf(g, w.x, w.y, w.r * 1.6, w.rot, [0xe0561f, 0xec842b, 0xf5ad3c][Math.floor(w.r) % 3] ?? 0xec842b);
        } else if (w.kind === 'petals') {
          g.ellipse(w.x, w.y, w.r * 1.2, w.r * 0.7).fill({ color: 0xffc1d6, alpha: 0.95 });
        }
      }
    }

    // Sparkle pops (additive).
    let k = 0;
    for (const p of fx.pops) {
      if (p.conf) continue;
      const a = clamp(p.life / p.maxl, 0, 1);
      let s = this.sparks[k];
      if (!s) {
        s = new Sprite(sparkleTexture());
        s.anchor.set(0.5);
        this.sparks.push(s);
        this.glow.addChild(s);
      }
      k++;
      s.visible = true;
      s.position.set(p.x, p.y);
      s.scale.set((p.rad * 3) / 64);
      s.rotation = p.life * 4;
      s.tint = p.col;
      s.alpha = a;
    }
    for (let i = k; i < this.sparks.length; i++) this.sparks[i].visible = false;

    // Floating texts.
    let t = 0;
    for (const f of fx.floaters) {
      let txt = this.texts[t];
      if (!txt) {
        txt = new Text({ text: '', style: floaterStyle });
        txt.anchor.set(0.5);
        this.texts.push(txt);
        this.container.addChild(txt);
      }
      t++;
      if (txt.text !== f.txt) txt.text = f.txt;
      txt.visible = true;
      txt.position.set(f.x, f.y);
      const age = f.maxl - f.life;
      txt.scale.set(0.7 + 0.3 * smoothstep(0, 0.15, age));
      txt.alpha = clamp(f.life / 0.75, 0, 1);
    }
    for (let i = t; i < this.texts.length; i++) this.texts[i].visible = false;

    // Speech bubble over the hero.
    const say = racing && game.sayT > 0;
    this.bubble.visible = say;
    if (say) {
      const text = game.hero.say;
      if (text !== this.bubbleSaid) {
        this.bubbleSaid = text;
        this.bubbleText.text = text;
        const w = this.bubbleText.width + 44;
        const bg = this.bubbleBg;
        bg.clear();
        bg.roundRect(-w / 2 - 4, -66, w + 8, 64, 32).fill(INK);
        bg.poly([-19, -10, 19, -10, 0, 18]).fill(INK);
        bg.roundRect(-w / 2, -62, w, 56, 28).fill(0xffffff);
        bg.poly([-13, -10, 13, -10, 0, 12]).fill(0xffffff);
        this.bubbleText.position.set(0, -34);
      }
      const fade = clamp(game.sayT / 0.3, 0, 1);
      const pop = smoothstep(0, 0.15, 1.1 - game.sayT);
      this.bubble.alpha = fade;
      this.bubble.scale.set(0.6 + 0.4 * pop);
      this.bubble.position.set(game.race.heroX, game.race.carY - 112 + game.hop());
    }
  }

  /** Wind streaks rushing out of the vanishing point when going fast. */
  private drawSpeedLines(game: Game): void {
    const l = this.lines;
    l.clear();
    if (!game.racing) return;
    const k = Math.max(smoothstep(0.3, 1, game.race.speed01()), game.race.powers.turboK);
    if (k <= 0.01) return;
    const v = game.view;
    const vx = v.tipX;
    const vy = v.horizon + 10;
    const reach = v.w * 0.75;
    for (let i = 0; i < 22; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const ang = lerp(-0.22, 0.48, hash(i * 7 + 3));
      const dx = Math.cos(ang) * side;
      const dy = Math.sin(ang);
      const t = (game.clock * (0.9 + 1.6 * k) * (0.8 + 0.4 * hash(i + 40)) + hash(i + 90)) % 1;
      const r0 = lerp(0.3, 1.1, t * t) * reach;
      const ln = (60 + 260 * k) * (0.3 + t);
      const a = k * Math.sin(t * Math.PI) * 0.4;
      const w = 3 + 7 * t * k;
      const x0 = vx + dx * r0;
      const y0 = vy + dy * r0;
      const x1 = vx + dx * (r0 + ln);
      const y1 = vy + dy * (r0 + ln);
      l.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: w * 1.8, color: 0xffffff, alpha: a * 0.5, cap: 'round' });
      l.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: w * 0.6, color: 0xffffff, alpha: a, cap: 'round' });
    }
  }
}

/** A leaf: ellipse rx = r, ry = r / 2, turned by rot, with a darker rim. */
function leaf(g: ShapeBatch, x: number, y: number, r: number, rot: number, col: number): void {
  const pts: number[] = [];
  const pts2: number[] = [];
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12;
    const ex = Math.cos(a) * r;
    const ey = Math.sin(a) * r * 0.5;
    pts.push(x + ex * c - ey * s, y + ex * s + ey * c);
    pts2.push(x + (ex * c - ey * s) * 0.72, y + (ex * s + ey * c) * 0.72);
  }
  g.poly(pts).fill(darken(col, 0.25));
  g.poly(pts2).fill(col);
}
