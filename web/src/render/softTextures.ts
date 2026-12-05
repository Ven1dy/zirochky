/** Procedural soft textures shared by the layers (made once from canvas gradients). */

import { Texture } from 'pixi.js';

let disc: Texture | null = null;
let glow: Texture | null = null;
let vignette: Texture | null = null;

function canvasTex(size: number, paint: (g: CanvasRenderingContext2D, s: number) => void): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  paint(g, size);
  return Texture.from(c);
}

/** Solid white disc with a 1-2 px soft edge (shadows, round dots). Size 128, anchor at centre. */
export function discTexture(): Texture {
  return (disc ??= canvasTex(128, (g, s) => {
    const r = s / 2;
    const gr = g.createRadialGradient(r, r, r * 0.86, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
  }));
}

/** White radial glow fading to transparent (halos, light pools). */
export function glowTexture(): Texture {
  return (glow ??= canvasTex(128, (g, s) => {
    const r = s / 2;
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
  }));
}

let sparkle: Texture | null = null;

/** Four-pointed twinkle star (white), anchor at centre; radius = half the size. */
export function sparkleTexture(): Texture {
  return (sparkle ??= canvasTex(64, (g, s) => {
    const c = s / 2;
    const r = s / 2 - 1;
    const k = r * 0.28;
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(c, c - r);
    g.quadraticCurveTo(c + k * 0.35, c - k * 0.35, c + r, c);
    g.quadraticCurveTo(c + k * 0.35, c + k * 0.35, c, c + r);
    g.quadraticCurveTo(c - k * 0.35, c + k * 0.35, c - r, c);
    g.quadraticCurveTo(c - k * 0.35, c - k * 0.35, c, c - r);
    g.fill();
  }));
}

/** Soft dark frame around the screen edges (stretched over the whole view). */
export function vignetteTexture(): Texture {
  return (vignette ??= canvasTex(256, (g, s) => {
    const r = s / 2;
    const gr = g.createRadialGradient(r, r * 0.9, r * 0.55, r, r, r * 1.25);
    gr.addColorStop(0, 'rgba(20,10,40,0)');
    gr.addColorStop(1, 'rgba(20,10,40,0.42)');
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
  }));
}
