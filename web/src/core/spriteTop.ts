/** Opaque bounds of a sprite image (normalised 0..1), used to put hats on heads. Cached per url. */

export interface SpriteBounds {
  top: number;
  left: number;
  right: number;
  bottom: number;
  /** Horizontal centre of the body top (where a hat goes). */
  cx: number;
}

const cache = new Map<string, Promise<SpriteBounds>>();
const FALLBACK: SpriteBounds = { top: 0.15, left: 0.15, right: 0.85, bottom: 0.9, cx: 0.5 };

export function spriteBounds(url: string): Promise<SpriteBounds> {
  let p = cache.get(url);
  if (!p) {
    p = measure(url).catch(() => {
      cache.delete(url);
      return FALLBACK;
    });
    cache.set(url, p);
  }
  return p;
}

function measure(url: string): Promise<SpriteBounds> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const S = 128;
      const w = S;
      const h = Math.max(1, Math.round((S * img.naturalHeight) / Math.max(1, img.naturalWidth)));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      if (!g) return reject(new Error('no 2d context'));
      g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data;
      const A = 40;
      let l = w, r = -1, t = h, b = -1;
      // Widest-run test only looks at the middle half of the width.
      const m0 = Math.floor(w * 0.25), m1 = Math.ceil(w * 0.75);
      const need = w * 0.12;
      let topBody = -1, cx = 0.5;
      for (let y = 0; y < h; y++) {
        let run = 0, best = 0, bestEnd = 0;
        for (let x = 0; x < w; x++) {
          const on = d[(y * w + x) * 4 + 3] > A;
          if (on) {
            if (x < l) l = x;
            if (x > r) r = x;
            if (y < t) t = y;
            b = y;
          }
          if (x >= m0 && x < m1) {
            if (on) {
              run++;
              if (run > best) { best = run; bestEnd = x; }
            } else run = 0;
          }
        }
        if (topBody < 0 && best > need) {
          topBody = y;
          cx = (bestEnd - best / 2 + 0.5) / w;
        }
      }
      if (r < 0) return resolve(FALLBACK);
      resolve({
        top: (topBody < 0 ? t : topBody) / h,
        left: l / w,
        right: (r + 1) / w,
        bottom: (b + 1) / h,
        cx,
      });
    };
    img.onerror = () => reject(new Error('sprite load failed'));
    img.src = url;
  });
}
