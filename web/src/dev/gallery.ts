/**
 * Dev-only art gallery: `/?gallery&keys=palm,cactus&season=0&night=1&scale=1.2&tint=all`.
 * Bakes every requested sticker (all registries; obstacles as "ob:<kind>") and lays them out in a grid
 * on a mid-green ground strip with a cross at each origin, so art can be checked by screenshot.
 */

import { Application, Container, Graphics, Sprite, Text } from 'pixi.js';
import { DECOR_ART, ITEM_ART } from '../render/art/registry';
import { TextureBank } from '../render/TextureBank';

export async function runGallery(host: HTMLElement, params: URLSearchParams): Promise<void> {
  const app = new Application();
  await app.init({ resizeTo: window, antialias: true, backgroundColor: 0xbfe6ff, preference: 'webgl' });
  host.appendChild(app.canvas);
  document.getElementById('splash')?.remove();
  const reg = { ...DECOR_ART, ...ITEM_ART };
  const bank = new TextureBank(app.renderer, reg);
  bank.setSeason(Number(params.get('season') ?? 0));
  const keys = (params.get('keys') ?? Object.keys(reg).join(',')).split(',').filter(Boolean);
  const night = params.get('night') === '1';
  const scale = Number(params.get('scale') ?? 1);
  const allTints = params.get('tint') === 'all';
  const root = new Container();
  root.scale.set(scale);
  app.stage.addChild(root);
  const cells: { key: string; tint: number; frame: number; variant: number }[] = [];
  for (const key of keys) {
    const e = reg[key];
    if (!e) {
      console.error('gallery: unknown key', key);
      continue;
    }
    const nt = allTints ? e.tints ?? 1 : 1;
    const nf = e.frames ?? 1;
    const nv = e.variants ?? 1;
    for (let t = 0; t < nt; t++) for (let f = 0; f < nf; f++) for (let v = 0; v < nv; v++) cells.push({ key, tint: t, frame: f, variant: v });
  }
  const W = window.innerWidth / scale;
  const cw = Number(params.get('cell') ?? 260);
  const ch = Number(params.get('cellh') ?? cw * 1.15);
  const cols = Math.max(1, Math.floor(W / cw));
  cells.forEach((c, i) => {
    const x = (i % cols) * cw + cw / 2;
    const y = Math.floor(i / cols) * ch + ch * 0.82;
    const g = new Graphics();
    g.rect(x - cw / 2 + 2, y, cw - 4, ch * 0.18 - 2).fill(0x86d461);
    g.moveTo(x - 8, y).lineTo(x + 8, y).moveTo(x, y - 8).lineTo(x, y + 8).stroke({ width: 1, color: 0xff0000 });
    root.addChild(g);
    const b = bank.get(c.key, { tint: c.tint, frame: c.frame, variant: c.variant, night });
    if (b) {
      const s = new Sprite(b.tex);
      s.anchor.set(b.ax, b.ay);
      s.position.set(x, y);
      const fit = Math.min(1, (cw - 10) / s.width, (ch * 0.8) / s.height);
      s.scale.set(fit);
      root.addChild(s);
      const e = reg[c.key];
      if (e.parts) {
        for (const p of e.parts) {
          const pb = bank.get(p.key, { tint: c.tint, night });
          if (!pb) continue;
          const ps = new Sprite(pb.tex);
          ps.anchor.set(pb.ax, pb.ay);
          ps.position.set(x + p.x * fit, y + p.y * fit);
          ps.scale.set(fit);
          root.addChild(ps);
        }
      }
      const label = new Text({ text: `${c.key} t${c.tint} f${c.frame} v${c.variant}${fit < 1 ? ` x${fit.toFixed(2)}` : ''}`, style: { fontSize: 13, fill: 0x222222 } });
      label.position.set(x - cw / 2 + 4, y + 4);
      root.addChild(label);
    }
  });
}
