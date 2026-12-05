/** Roadside fences (ink pass, then colour pass) and telephone wires. */

import { Container } from 'pixi.js';
import { ShapeBatch } from '../ShapeBatch';
import { FOG_FAR, FOG_NEAR, INK, RHYTHM, VIEW_DIST } from '../../config/constants';
import { lighten, mix } from '../../core/color';
import { clamp, smoothstep } from '../../core/math';
import type { FenceSpan, Placed } from '../../world/types';
import type { FrameCtx } from '../FrameCtx';

const fogAt = (dist: number): number => smoothstep(FOG_NEAR, FOG_FAR, dist);
const PICKET_PAL = [0xfffaf0, 0xffe0e6, 0xe2f1ff, 0xfff6b8];

export class FenceLayer {
  readonly container = new Container();
  private readonly g = new ShapeBatch();
  private readonly sorted: FenceSpan[] = [];

  constructor() {
    this.container.addChild(this.g);
  }

  update(f: FrameCtx): void {
    const g = this.g;
    g.clear();
    this.sorted.length = 0;
    for (const s of f.fences) this.sorted.push(s);
    this.sorted.sort((a, b) => b.w - a.w);
    for (const s of this.sorted) this.fence(f, s);
    this.wires(f);
  }

  private fence(f: FrameCtx, d: FenceSpan): void {
    const g = this.g;
    const { view: v, world: wd } = f;
    const w = f.w;
    const x = v.sideX(d.side, d.off);
    const da = Math.max(d.w - w, -240);
    const db = Math.min(d.wb - w, VIEW_DIST);
    if (db <= da) return;
    const pax = v.projX(x, da), pay = v.projY(da);
    const pbx = v.projX(x, db), pby = v.projY(db);
    if ((pax < -40 && pbx < -40) || (pax > v.w + 40 && pbx > v.w + 40) || pby > v.h + 10) return;
    const winter = wd.winter;
    const fog = wd.fogColor();
    const fk = fogAt(d.w - w);
    const F = (c: number): number => mix(c, fog, fk);
    const ink = F(INK);
    const sa = v.scaleAt(da);
    const sb = v.scaleAt(db);
    const ia = clamp(3.2 * sa, 0.5, 3.2);
    const ib = clamp(3.2 * sb, 0.5, 3.2);

    if (d.kind === 'hedge') {
      const green = F(mix(0x3f9a4a, wd.tc('verge'), 0.3));
      const hh = 34;
      const top = winter ? F(0xfbfdff) : lighten(green, 0.18);
      g.poly([pax, pay + ia, pax, pay - hh * sa - ia, pbx, pby - hh * sb - ib, pbx, pby + ib]).fill(ink);
      g.poly([pax, pay, pax, pay - hh * sa, pbx, pby - hh * sb, pbx, pby]).fill(green);
      g.poly([pax, pay - hh * sa, pbx, pby - hh * sb, pbx, pby - hh * sb * 0.72, pax, pay - hh * sa * 0.72]).fill(top);
      return;
    }

    let col = 0xb07a4a;
    let post = 0x8a5a36;
    let hgt = 40;
    let rails: [number, number][] = [[14, 20], [28, 34]];
    let step = 100;
    let pw = 9;
    let pointed = false;
    switch (d.kind) {
      case 'picket':
        col = PICKET_PAL[((d.tint % 4) + 4) % 4];
        post = col;
        hgt = 40;
        rails = [[12, 17], [26, 31]];
        step = 30;
        pw = 10;
        pointed = true;
        break;
      case 'guard':
        col = 0xd7dde6;
        post = 0x8f98a8;
        hgt = 28;
        rails = [[16, 30]];
        step = 80;
        pw = 6;
        break;
      case 'bridge':
        col = 0xc98a4b;
        post = 0x9b6a43;
        hgt = 44;
        rails = [[18, 22], [36, 44]];
        step = 40;
        pw = 9;
        break;
    }
    const c = F(col);
    const cp = F(post);
    const red = F(0xff6a5a);
    for (const [r0, r1] of rails) {
      g.poly([pax, pay - r1 * sa - ia, pbx, pby - r1 * sb - ib, pbx, pby - r0 * sb + ib, pax, pay - r0 * sa + ia]).fill(ink);
    }
    for (const [r0, r1] of rails) {
      g.poly([pax, pay - r1 * sa, pbx, pby - r1 * sb, pbx, pby - r0 * sb, pax, pay - r0 * sa]).fill(c);
      if (d.kind === 'guard') {
        g.poly([pax, pay - (r0 + 5) * sa, pbx, pby - (r0 + 5) * sb, pbx, pby - (r0 + 8) * sb, pax, pay - (r0 + 8) * sa]).fill(red);
      }
    }
    const snow = F(0xfbfdff);
    const m0 = Math.ceil((w + da) / step);
    const m1 = Math.floor((w + db) / step);
    for (let m = m1; m >= m0; m--) {
      const dd = m * step - w;
      const s = v.scaleAt(dd);
      if (s < 0.07 || (s < 0.2 && d.kind === 'picket' && m % 2 !== 0)) continue;
      const px = v.projX(x, dd);
      const py = v.projY(dd);
      if (px < -20 || px > v.w + 20) continue;
      const hw = pw * 0.5 * s;
      const ph = hgt * s;
      const i = clamp(3.2 * s, 0.5, 3.2);
      if (pointed) {
        g.poly([px - hw - i, py + i, px + hw + i, py + i, px + hw + i, py - ph + hw, px, py - ph - hw * 0.8 - i * 1.4, px - hw - i, py - ph + hw]).fill(ink);
        g.poly([px - hw, py, px + hw, py, px + hw, py - ph + hw, px, py - ph - hw * 0.8, px - hw, py - ph + hw]).fill(cp);
      } else {
        g.rect(px - hw - i, py - ph - i, hw * 2 + i * 2, ph + i * 2).fill(ink);
        g.rect(px - hw, py - ph, hw * 2, ph).fill(cp);
      }
      if (winter) g.rect(px - hw, py - ph - 2 * s, hw * 2, 3 * s).fill(snow);
    }
  }

  private wires(f: FrameCtx): void {
    const g = this.g;
    const { view: v, world: wd } = f;
    const poles: Placed[] = [];
    for (const p of f.posts) if (p.kind === 'pole') poles.push(p);
    if (poles.length < 2) return;
    poles.sort((a, b) => a.w - b.w);
    const fog = wd.fogColor();
    const base = 0x4a4058;
    const last: Record<number, Placed | undefined> = {};
    for (const p of poles) {
      const prev = last[p.side];
      last[p.side] = p;
      if (!prev || p.w - prev.w > RHYTHM * 3) continue;
      const dist = prev.w - f.w;
      const d2 = p.w - f.w;
      // Poles behind the camera blow up in perspective: their wires would smear across the screen.
      if (d2 > VIEW_DIST || dist < -120) continue;
      const x = v.sideX(prev.side, prev.off);
      const x2 = v.sideX(p.side, p.off);
      const s = v.scaleAt(dist);
      const s2 = v.scaleAt(d2);
      const col = mix(base, fog, fogAt(dist));
      for (const cx of [-22, 22]) {
        const ax = v.projX(x, dist) + cx * s;
        const ay = v.projY(dist) - 163 * s;
        const zx = v.projX(x2, d2) + cx * s2;
        const zy = v.projY(d2) - 163 * s2;
        if ((ax < -60 && zx < -60) || (ax > v.w + 60 && zx > v.w + 60)) continue;
        const qx = (ax + zx) * 0.5;
        const qy = (ay + zy) * 0.5 + 26 * (s + s2);
        g.moveTo(ax, ay);
        for (let j = 1; j <= 6; j++) {
          const t = j / 6;
          const u = 1 - t;
          g.lineTo(ax * u * u + qx * 2 * u * t + zx * t * t, ay * u * u + qy * 2 * u * t + zy * t * t);
        }
        g.stroke({ width: Math.max(1, 1.8 * s), color: col });
      }
    }
  }
}
