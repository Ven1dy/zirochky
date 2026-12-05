/**
 * A cheap stand-in for Pixi's Graphics for shapes that are redrawn from scratch every frame.
 *
 * Graphics keeps a list of drawing instructions and turns it into triangles on the next render
 * (earcut for every polygon, a fresh batch build, lots of small objects). For a layer that is
 * cleared and redrawn each frame that work dominated the frame. ShapeBatch speaks the same subset
 * of the Graphics API the layers use (poly / rect / roundRect / circle / ellipse / moveTo / lineTo /
 * quadraticCurveTo / arc, then fill or stroke) but writes triangles with per-vertex colour straight
 * into one reusable vertex buffer, drawn as a single mesh with a tiny shader:
 *  - convex outlines (ground quads, discs, ovals) are fanned, anything else goes through earcut;
 *  - strokes are mitred strips with optional round caps (no overlaps, so translucent lines stay even).
 * It is a Mesh, so container transform, alpha, tint, blend mode and filters all apply as usual.
 */

import { Bounds, earcut, Geometry, GlProgram, GpuProgram, Mesh, Shader, type ColorSource } from 'pixi.js';

const VERT = /* glsl */ `
in vec2 aPosition;
in vec4 aColor;
out vec4 vColor;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform mat3 uTransformMatrix;
uniform vec4 uColor;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vColor = aColor * uColor * uWorldColorAlpha;
}`;

const FRAG = /* glsl */ `
in vec4 vColor;
out vec4 finalColor;
void main() { finalColor = vColor; }`;

const WGSL = /* wgsl */ `
struct GlobalUniforms {
  uProjectionMatrix: mat3x3<f32>,
  uWorldTransformMatrix: mat3x3<f32>,
  uWorldColorAlpha: vec4<f32>,
  uResolution: vec2<f32>,
}
struct LocalUniforms {
  uTransformMatrix: mat3x3<f32>,
  uColor: vec4<f32>,
  uRound: f32,
}
@group(0) @binding(0) var<uniform> globalUniforms: GlobalUniforms;
@group(1) @binding(0) var<uniform> localUniforms: LocalUniforms;
struct VOut { @builtin(position) pos: vec4<f32>, @location(0) color: vec4<f32> }
@vertex fn mainVert(@location(0) aPosition: vec2<f32>, @location(1) aColor: vec4<f32>) -> VOut {
  let mvp = globalUniforms.uProjectionMatrix * globalUniforms.uWorldTransformMatrix * localUniforms.uTransformMatrix;
  var o: VOut;
  o.pos = vec4<f32>((mvp * vec3<f32>(aPosition, 1.0)).xy, 0.0, 1.0);
  o.color = aColor * localUniforms.uColor * globalUniforms.uWorldColorAlpha;
  return o;
}
@fragment fn mainFrag(@location(0) color: vec4<f32>) -> @location(0) vec4<f32> { return color; }`;

let sharedShader: Shader | null = null;
function shapeShader(): Shader {
  return (sharedShader ??= new Shader({
    glProgram: GlProgram.from({ vertex: VERT, fragment: FRAG, name: 'shape-batch' }),
    gpuProgram: GpuProgram.from({
      vertex: { source: WGSL, entryPoint: 'mainVert' },
      fragment: { source: WGSL, entryPoint: 'mainFrag' },
    }),
    resources: {},
  }));
}

export interface FillStyle {
  color?: ColorSource;
  alpha?: number;
}
export interface StrokeStyle extends FillStyle {
  width?: number;
  cap?: 'butt' | 'round' | 'square';
  /** Joins are always mitred (with a limit); accepted for Graphics compatibility. */
  join?: string;
}

/** Bytes per vertex: x, y (f32) + RGBA (u8 x 4). */
const STRIDE = 12;
const TAU = Math.PI * 2;

/** Geometry whose bounds come from the writer (the buffer tail holds stale vertices). */
class ShapeGeometry extends Geometry {
  readonly box = new Bounds();
  override get bounds(): Bounds {
    return this.box;
  }
}

export class ShapeBatch extends Mesh<ShapeGeometry, Shader> {
  // vertex + index storage (grows, never shrinks)
  private vf = new Float32Array(4096 * 3);
  private vu = new Uint32Array(this.vf.buffer);
  private ix = new Uint32Array(8192);
  private vn = 0;
  private iN = 0;
  private dirty = true;

  // current path: points + sub-path starts
  private P = new Float64Array(512);
  private pn = 0;
  private subs: number[] = [];
  private closed: boolean[] = [];
  /** Sub-path known to be convex (rect, oval...): fanned without checking. */
  private convexKnown: boolean[] = [];
  /** The path was just filled / stroked: the next shape starts a new one; a stroke right after a fill reuses it. */
  private consumed = false;
  private lastOp: 'fill' | 'stroke' | '' = '';
  private lastX = 0;
  private lastY = 0;

  private minX = Infinity;
  private minY = Infinity;
  private maxX = -Infinity;
  private maxY = -Infinity;

  constructor() {
    const geometry = new ShapeGeometry({ topology: 'triangle-list' });
    super({ geometry, shader: shapeShader() });
    this.uploadSetup();
    this.onRender = () => this.commit();
  }

  private uploadSetup(): void {
    const g = this.geometry;
    g.addAttribute('aPosition', { buffer: this.vf, format: 'float32x2', stride: STRIDE, offset: 0 });
    g.addAttribute('aColor', { buffer: g.buffers[0], format: 'unorm8x4', stride: STRIDE, offset: 8 });
    g.addIndex(this.ix);
  }

  // --- frame ------------------------------------------------------------------------

  clear(): this {
    this.vn = 0;
    this.iN = 0;
    this.pn = 0;
    this.subs.length = 0;
    this.closed.length = 0;
    this.convexKnown.length = 0;
    this.consumed = false;
    this.lastOp = '';
    this.lastX = this.lastY = 0;
    this.minX = this.minY = Infinity;
    this.maxX = this.maxY = -Infinity;
    this.dirty = true;
    return this;
  }

  /** Uploads what was drawn since the last clear (runs automatically before each render). */
  commit(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const g = this.geometry;
    if (this.iN === 0) {
      // Nothing drawn: one degenerate triangle (indexCount 0 would mean "the whole buffer").
      this.vu[2] = 0;
      this.ix[0] = this.ix[1] = this.ix[2] = 0;
      g.buffers[0].setDataWithSize(this.vf, 3, true);
      g.indexBuffer.setDataWithSize(this.ix, 3, true);
      g.indexCount = 3;
      g.box.set(0, 0, 0, 0);
      return;
    }
    g.buffers[0].setDataWithSize(this.vf, this.vn * 3, true);
    g.indexBuffer.setDataWithSize(this.ix, this.iN, true);
    g.indexCount = this.iN;
    g.box.set(this.minX, this.minY, this.maxX, this.maxY);
  }

  // --- path building ----------------------------------------------------------------

  private freshPath(): void {
    if (!this.consumed) return;
    this.consumed = false;
    this.pn = 0;
    this.subs.length = 0;
    this.closed.length = 0;
    this.convexKnown.length = 0;
  }

  private pt(x: number, y: number): void {
    if (this.pn * 2 + 2 > this.P.length) {
      const n = new Float64Array(this.P.length * 2);
      n.set(this.P);
      this.P = n;
    }
    this.P[this.pn * 2] = x;
    this.P[this.pn * 2 + 1] = y;
    this.pn++;
    this.lastX = x;
    this.lastY = y;
  }

  private beginSub(closed: boolean, convex = false): void {
    this.subs.push(this.pn);
    this.closed.push(closed);
    this.convexKnown.push(convex);
  }

  /** The open sub-path lineTo/arc extend (starts one at the last point if needed). */
  private openSub(): void {
    this.freshPath();
    const n = this.subs.length;
    if (n === 0 || this.closed[n - 1]) {
      this.beginSub(false);
      this.pt(this.lastX, this.lastY);
    }
  }

  moveTo(x: number, y: number): this {
    this.freshPath();
    // A lone moveTo point is dropped when the next sub-path starts.
    const n = this.subs.length;
    if (n > 0 && !this.closed[n - 1] && this.pn - this.subs[n - 1] === 1) {
      this.pn--;
      this.subs.pop();
      this.closed.pop();
      this.convexKnown.pop();
    }
    this.beginSub(false);
    this.pt(x, y);
    return this;
  }

  lineTo(x: number, y: number): this {
    this.openSub();
    this.pt(x, y);
    return this;
  }

  quadraticCurveTo(cx: number, cy: number, x: number, y: number): this {
    this.openSub();
    const x0 = this.lastX;
    const y0 = this.lastY;
    const len = Math.hypot(cx - x0, cy - y0) + Math.hypot(x - cx, y - cy);
    const n = Math.max(4, Math.min(24, Math.ceil(len / 6)));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      this.pt(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y);
    }
    return this;
  }

  arc(cx: number, cy: number, r: number, a0: number, a1: number, ccw = false): this {
    this.openSub();
    let da = a1 - a0;
    if (!ccw && da < 0) da += TAU * Math.ceil(-da / TAU);
    if (ccw && da > 0) da -= TAU * Math.ceil(da / TAU);
    const n = Math.max(2, Math.ceil((segsFor(r) * Math.abs(da)) / TAU));
    const sub = this.subs[this.subs.length - 1];
    const sx = cx + Math.cos(a0) * r;
    const sy = cy + Math.sin(a0) * r;
    // Skip the arc's first point when the path already sits there (moveTo(start).arc(...)).
    const i0 = this.pn > sub && Math.abs(this.lastX - sx) < 0.01 && Math.abs(this.lastY - sy) < 0.01 ? 1 : 0;
    for (let i = i0; i <= n; i++) {
      const a = a0 + (da * i) / n;
      this.pt(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    return this;
  }

  /** Flat [x, y, x, y, ...] outline; closed unless close === false. */
  poly(points: ArrayLike<number>, close = true): this {
    this.freshPath();
    if (points.length < 4) return this;
    this.beginSub(close);
    for (let i = 0; i + 1 < points.length; i += 2) this.pt(points[i], points[i + 1]);
    return this;
  }

  rect(x: number, y: number, w: number, h: number): this {
    this.freshPath();
    this.beginSub(true, true);
    this.pt(x, y);
    this.pt(x + w, y);
    this.pt(x + w, y + h);
    this.pt(x, y + h);
    return this;
  }

  roundRect(x: number, y: number, w: number, h: number, radius = 5): this {
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    if (r < 0.5) return this.rect(x, y, w, h);
    this.freshPath();
    this.beginSub(true, true);
    const n = Math.max(2, Math.ceil(segsFor(r) / 4));
    const corner = (cx: number, cy: number, a0: number) => {
      for (let i = 0; i <= n; i++) {
        const a = a0 + (Math.PI / 2) * (i / n);
        this.pt(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
    };
    corner(x + w - r, y + r, -Math.PI / 2);
    corner(x + w - r, y + h - r, 0);
    corner(x + r, y + h - r, Math.PI / 2);
    corner(x + r, y + r, Math.PI);
    return this;
  }

  ellipse(x: number, y: number, rx: number, ry: number): this {
    this.freshPath();
    if (rx <= 0 || ry <= 0) return this;
    this.beginSub(true, true);
    const t = unitCircle(segsFor((rx + ry) * 0.5));
    for (let i = 0; i < t.length; i += 2) this.pt(x + t[i] * rx, y + t[i + 1] * ry);
    return this;
  }

  circle(x: number, y: number, r: number): this {
    return this.ellipse(x, y, r, r);
  }

  /**
   * Fills the area between a left-to-right polyline [x, y, x, y, ...] and the line y = bottom
   * (hill and treeline silhouettes) as one strip: no triangulation needed. Not part of the path.
   */
  fillUnder(top: ArrayLike<number>, bottom: number, style: ColorSource | FillStyle): this {
    const n = top.length >> 1;
    const col = rgba(style);
    if (n < 2 || col === 0) return this;
    const v0 = this.vn;
    this.reserve(n * 2, (n - 1) * 6);
    for (let i = 0; i < n; i++) {
      const x = top[i * 2];
      this.vert(x, top[i * 2 + 1], col);
      this.vert(x, bottom, col);
    }
    for (let i = 0; i < n - 1; i++) {
      const p = v0 + i * 2;
      this.tri(p, p + 1, p + 3);
      this.tri(p, p + 3, p + 2);
    }
    return this;
  }

  // --- fill & stroke ------------------------------------------------------------------

  fill(style?: ColorSource | FillStyle): this {
    return this.fillCol(rgba(style));
  }

  /** fill() with an already packed colour (see rgba / rgbaCA). */
  private fillCol(col: number): this {
    // Like Graphics: a fill right after a stroke reuses that path, a second fill has nothing left.
    if (col !== 0 && !(this.consumed && this.lastOp === 'fill')) {
      const subs = this.subs;
      for (let s = 0; s < subs.length; s++) {
        const a = subs[s];
        let b = s + 1 < subs.length ? subs[s + 1] : this.pn;
        // A repeated closing point adds nothing.
        if (b - a > 3 && this.P[a * 2] === this.P[(b - 1) * 2] && this.P[a * 2 + 1] === this.P[(b - 1) * 2 + 1]) b--;
        if (b - a >= 3) this.fillSub(a, b, col, this.convexKnown[s]);
      }
    }
    this.consumed = true;
    this.lastOp = 'fill';
    return this;
  }

  /** poly([x0, y0, ... x3, y3]).fill({ color, alpha }) without the temporary array and style object. */
  quad4(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, color: number, alpha = 1): this {
    this.freshPath();
    this.beginSub(true);
    this.pt(x0, y0);
    this.pt(x1, y1);
    this.pt(x2, y2);
    this.pt(x3, y3);
    return this.fillCol(rgbaCA(color, alpha));
  }

  /**
   * One filled triangle written straight out (what poly([6 numbers]) + fill(color) produces for a
   * lone triangle). Not part of the path: call it between shapes, never inside a half-built one.
   */
  tri3(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, color: number): this {
    const col = rgbaCA(color, 1);
    if (col === 0) return this;
    const v0 = this.vn;
    this.reserve(3, 3);
    this.vert(x0, y0, col);
    this.vert(x1, y1, col);
    this.vert(x2, y2, col);
    this.tri(v0, v0 + 1, v0 + 2);
    return this;
  }

  stroke(style: StrokeStyle = {}): this {
    const col = rgba(style);
    const w = style.width ?? 1;
    if (col !== 0 && w > 0 && !(this.consumed && this.lastOp === 'stroke')) {
      const subs = this.subs;
      for (let s = 0; s < subs.length; s++) {
        const a = subs[s];
        const b = s + 1 < subs.length ? subs[s + 1] : this.pn;
        this.strokeSub(a, b, this.closed[s], w * 0.5, col, style.cap ?? 'butt');
      }
    }
    this.consumed = true;
    this.lastOp = 'stroke';
    return this;
  }

  private fillSub(a: number, b: number, col: number, convex: boolean): void {
    const P = this.P;
    const n = b - a;
    const v0 = this.vn;
    this.reserve(n, (n - 2) * 3);
    for (let i = a; i < b; i++) this.vert(P[i * 2], P[i * 2 + 1], col);
    if (n <= 3 || convex || this.convex(a, b)) {
      for (let i = 1; i < n - 1; i++) this.tri(v0, v0 + i, v0 + i + 1);
      return;
    }
    const flat = P.subarray(a * 2, b * 2);
    const tris = earcut(Array.from(flat));
    this.reserve(0, tris.length);
    for (let i = 0; i < tris.length; i += 3) this.tri(v0 + tris[i], v0 + tris[i + 1], v0 + tris[i + 2]);
  }

  /** All turns the same way (a fan then covers the shape exactly). */
  private convex(a: number, b: number): boolean {
    const P = this.P;
    const n = b - a;
    let sign = 0;
    for (let i = 0; i < n; i++) {
      const i0 = a + i;
      const i1 = a + ((i + 1) % n);
      const i2 = a + ((i + 2) % n);
      const cr = (P[i1 * 2] - P[i0 * 2]) * (P[i2 * 2 + 1] - P[i1 * 2 + 1]) - (P[i1 * 2 + 1] - P[i0 * 2 + 1]) * (P[i2 * 2] - P[i1 * 2]);
      if (Math.abs(cr) < 1e-9) continue;
      const sg = cr > 0 ? 1 : -1;
      if (sign === 0) sign = sg;
      else if (sg !== sign) return false;
    }
    return true;
  }

  // strokeSub scratch (grown on demand, never shrunk)
  private sx = new Float64Array(256);
  private sy = new Float64Array(256);
  private snx = new Float64Array(256);
  private sny = new Float64Array(256);

  private strokeSub(a: number, b: number, closed: boolean, hw: number, col: number, cap: string): void {
    const P = this.P;
    if (b - a > this.sx.length) {
      const len = Math.max(b - a, this.sx.length * 2);
      this.sx = new Float64Array(len);
      this.sy = new Float64Array(len);
      this.snx = new Float64Array(len);
      this.sny = new Float64Array(len);
    }
    const xs = this.sx;
    const ys = this.sy;
    const nx = this.snx;
    const ny = this.sny;
    // Drop repeated points (zero-length segments have no direction).
    let n = 0;
    for (let i = a; i < b; i++) {
      const x = P[i * 2];
      const y = P[i * 2 + 1];
      if (n > 0 && Math.abs(xs[n - 1] - x) < 1e-6 && Math.abs(ys[n - 1] - y) < 1e-6) continue;
      xs[n] = x;
      ys[n] = y;
      n++;
    }
    if (closed && n > 2 && Math.abs(xs[0] - xs[n - 1]) < 1e-6 && Math.abs(ys[0] - ys[n - 1]) < 1e-6) n--;
    if (n < 2) return;
    const loop = closed && n > 2;
    const segs = loop ? n : n - 1;
    // Unit normals per segment.
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % n;
      const dx = xs[j] - xs[i];
      const dy = ys[j] - ys[i];
      const l = Math.hypot(dx, dy) || 1;
      nx[i] = -dy / l;
      ny[i] = dx / l;
    }
    const v0 = this.vn;
    this.reserve(n * 2, segs * 6);
    for (let i = 0; i < n; i++) {
      let mx: number;
      let my: number;
      if (!loop && (i === 0 || i === n - 1)) {
        const s = i === 0 ? 0 : segs - 1;
        mx = nx[s] * hw;
        my = ny[s] * hw;
      } else {
        const s0 = (i - 1 + segs) % segs;
        const s1 = i % segs;
        let ax = nx[s0] + nx[s1];
        let ay = ny[s0] + ny[s1];
        const al = Math.hypot(ax, ay);
        if (al < 1e-6) {
          ax = nx[s1];
          ay = ny[s1];
        } else {
          ax /= al;
          ay /= al;
        }
        // Miter length, limited so sharp turns don't spike.
        const d = Math.max(0.35, ax * nx[s1] + ay * ny[s1]);
        mx = (ax * hw) / d;
        my = (ay * hw) / d;
      }
      let x = xs[i];
      let y = ys[i];
      if (cap === 'square' && !loop && (i === 0 || i === n - 1)) {
        // extend along the line by hw
        const dirx = i === 0 ? -ny[0] : ny[segs - 1];
        const diry = i === 0 ? nx[0] : -nx[segs - 1];
        x -= dirx * hw;
        y -= diry * hw;
      }
      this.vert(x + mx, y + my, col);
      this.vert(x - mx, y - my, col);
    }
    for (let i = 0; i < segs; i++) {
      const p = v0 + i * 2;
      const q = v0 + ((i + 1) % n) * 2;
      this.tri(p, p + 1, q + 1);
      this.tri(p, q + 1, q);
    }
    if (cap === 'round' && !loop) {
      this.halfDisc(xs[0], ys[0], nx[0], ny[0], hw, col);
      this.halfDisc(xs[n - 1], ys[n - 1], -nx[segs - 1], -ny[segs - 1], hw, col);
    }
  }

  /** Half disc on the outside of a line end; (nx, ny) is the line's normal there. */
  private halfDisc(x: number, y: number, nx: number, ny: number, r: number, col: number): void {
    const m = Math.max(3, Math.ceil(segsFor(r) / 2));
    const a0 = Math.atan2(ny, nx);
    const c = this.vn;
    this.reserve(m + 2, m * 3);
    this.vert(x, y, col);
    for (let i = 0; i <= m; i++) {
      const a = a0 + (Math.PI * i) / m;
      this.vert(x + Math.cos(a) * r, y + Math.sin(a) * r, col);
    }
    for (let i = 0; i < m; i++) this.tri(c, c + 1 + i, c + 2 + i);
  }

  // --- raw output ---------------------------------------------------------------------

  private reserve(verts: number, idx: number): void {
    const needV = (this.vn + verts) * 3;
    if (needV > this.vf.length) {
      let len = this.vf.length;
      while (len < needV) len *= 2;
      const nf = new Float32Array(len);
      nf.set(this.vf.subarray(0, this.vn * 3));
      this.vf = nf;
      this.vu = new Uint32Array(nf.buffer);
      this.geometry.buffers[0].data = nf;
    }
    const needI = this.iN + idx;
    if (needI > this.ix.length) {
      let len = this.ix.length;
      while (len < needI) len *= 2;
      const ni = new Uint32Array(len);
      ni.set(this.ix.subarray(0, this.iN));
      this.ix = ni;
      this.geometry.indexBuffer.data = ni;
    }
    this.dirty = true;
  }

  private vert(x: number, y: number, col: number): void {
    const o = this.vn * 3;
    this.vf[o] = x;
    this.vf[o + 1] = y;
    this.vu[o + 2] = col;
    this.vn++;
    if (x < this.minX) this.minX = x;
    if (x > this.maxX) this.maxX = x;
    if (y < this.minY) this.minY = y;
    if (y > this.maxY) this.maxY = y;
  }

  private tri(a: number, b: number, c: number): void {
    const i = this.iN;
    this.ix[i] = a;
    this.ix[i + 1] = b;
    this.ix[i + 2] = c;
    this.iN = i + 3;
  }
}

const circles = new Map<number, Float64Array>();
/** Unit circle outline [cos, sin, ...] with n points (cached). */
function unitCircle(n: number): Float64Array {
  let t = circles.get(n);
  if (!t) {
    t = new Float64Array(n * 2);
    for (let i = 0; i < n; i++) {
      t[i * 2] = Math.cos((TAU * i) / n);
      t[i * 2 + 1] = Math.sin((TAU * i) / n);
    }
    circles.set(n, t);
  }
  return t;
}

/** Outline points for a full circle of radius r. */
function segsFor(r: number): number {
  return Math.max(10, Math.min(96, Math.round(Math.sqrt(Math.abs(r)) * 6)));
}

/** Premultiplied RGBA packed for a little-endian unorm8x4 attribute (0 = fully transparent). */
function rgba(style: ColorSource | FillStyle | undefined): number {
  let color: ColorSource = 0;
  let alpha = 1;
  if (typeof style === 'number') color = style;
  else if (style && typeof style === 'object' && ('color' in style || 'alpha' in style) && !Array.isArray(style)) {
    const s = style as FillStyle;
    color = s.color ?? 0;
    alpha = s.alpha ?? 1;
  } else if (style != null) throw new Error('ShapeBatch: only numeric colours are supported');
  if (typeof color !== 'number') throw new Error('ShapeBatch: only numeric colours are supported');
  return rgbaCA(color, alpha);
}

/** Packed premultiplied RGBA of a numeric colour and an alpha. */
function rgbaCA(color: number, alpha: number): number {
  if (!(alpha > 0)) return 0;
  const a = Math.min(1, alpha);
  const r = Math.round(((color >> 16) & 255) * a);
  const g = Math.round(((color >> 8) & 255) * a);
  const b = Math.round((color & 255) * a);
  const A = Math.round(a * 255);
  return ((A << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
