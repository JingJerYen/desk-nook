// Signed-distance shapes, colour-blending union, and a surface-nets mesher.
// Runs only in the bake script, never on the phone.
export type V3 = [number, number, number];
export type BoneTag = 'body' | 'head' | 'ear' | 'tail1' | 'tail2' | 'arm' | 'leg';
interface Base { col: string; k: number; mir?: boolean; sharp?: number; bone: BoneTag }
export type Shape = Base & (
  | { t: 'ell'; c: V3; r: V3 }
  | { t: 'box'; c: V3; h: V3; rr: number }
  | { t: 'cone'; a: V3; b: V3; ra: number; rb: number; sz?: number });
export interface Paint { shape: Shape; col: string; soft?: number; a?: number }
export interface Mesh { pos: number[]; nor: number[]; col: number[]; bone: number[]; weight: number[]; idx: number[] }

type Opt = Partial<Base>;
export const ell = (c: V3, r: V3, col = '#000', o: Opt = {}): Shape => ({ t: 'ell', c, r, col, k: 0.06, bone: 'body', ...o });
export const box = (c: V3, h: V3, rr: number, col = '#000', o: Opt = {}): Shape => ({ t: 'box', c, h, rr, col, k: 0.06, bone: 'body', ...o });
export const cone = (a: V3, b: V3, ra: number, rb: number, col = '#000', o: Opt & { sz?: number } = {}): Shape => ({ t: 'cone', a, b, ra, rb, col, k: 0.05, bone: 'body', ...o });

export const BONES = ['body', 'head', 'earL', 'earR', 'tail1', 'tail2', 'armL', 'armR', 'legL', 'legR'] as const;
const { min, max, abs, hypot } = Math;
const clamp = (x: number, a: number, b: number) => min(max(x, a), b);
export const rgb = (hex: string): V3 => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

export function dist(s: Shape, x: number, y: number, z: number): number {
  if (s.mir) x = abs(x);
  if (s.t === 'ell') {
    const px = x - s.c[0], py = y - s.c[1], pz = z - s.c[2], [a, b, c] = s.r;
    const k0 = hypot(px / a, py / b, pz / c), k1 = hypot(px / (a * a), py / (b * b), pz / (c * c));
    return k1 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
  }
  if (s.t === 'box') {
    const qx = abs(x - s.c[0]) - s.h[0] + s.rr, qy = abs(y - s.c[1]) - s.h[1] + s.rr, qz = abs(z - s.c[2]) - s.h[2] + s.rr;
    return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - s.rr;
  }
  const { a, b, ra, rb } = s, zs = s.sz ?? 1;
  const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / zs, px = x - a[0], py = y - a[1], pz = (z - a[2]) / zs;
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return (hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h)) * zs;
}

export type Field = (x: number, y: number, z: number, out?: number[]) => number;
export function field(parts: Shape[]): Field {
  const cols = parts.map((p) => rgb(p.col));
  return (x, y, z, out) => {
    let d = 1e3, r = 0, g = 0, b = 0;
    parts.forEach((p, i) => {
      const e = dist(p, x, y, z), c = cols[i], h = clamp(0.5 + (0.5 * (d - e)) / p.k, 0, 1);
      d = d * (1 - h) + e * h - p.k * h * (1 - h);
      if (out) { const q = clamp(0.5 + (h - 0.5) * (p.sharp ?? 2.2), 0, 1); r += (c[0] - r) * q; g += (c[1] - g) * q; b += (c[2] - b) * q; }
    });
    if (out) { out[0] = r; out[1] = g; out[2] = b; }
    return d;
  };
}

/** March from the front (+z) towards the surface at a given x, y. */
export function surfaceZ(f: Field, x: number, y: number): number {
  let z = 0.9;
  for (let i = 0; i < 90; i++) { const e = f(x, y, z); if (e < 0.0008) break; z -= e * 0.8; }
  return z;
}

function boneIndex(tag: BoneTag, x: number): number {
  const side = tag === 'ear' || tag === 'arm' || tag === 'leg' ? tag + (x >= 0 ? 'L' : 'R') : tag;
  return BONES.indexOf(side as (typeof BONES)[number]);
}
/** Skin weights fall off with the distance to each bone's own shapes, so joints bend softly. */
function skin(parts: Shape[], x: number, y: number, z: number): [number[], number[]] {
  const w = new Array(BONES.length).fill(0);
  for (const p of parts) { const b = boneIndex(p.bone, x); w[b] = max(w[b], Math.exp(-max(dist(p, x, y, z), 0) / 0.03)); }
  const top = w.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = top.reduce((s, t) => s + t[0], 0) || 1;
  return [top.map((t) => t[1]), top.map((t) => t[0] / sum)];
}

export function polygonise(parts: Shape[], paints: Paint[], N: number): Mesh {
  const f = field(parts), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of parts) {
    const R = p.t === 'cone' ? max(p.ra, p.rb) : p.t === 'box' ? max(...p.h) : max(...p.r), ends = p.t === 'cone' ? [p.a, p.b] : [p.c];
    for (const c of ends) for (const s of p.mir ? [1, -1] : [1]) [c[0] * s, c[1], c[2]].forEach((v, i) => { lo[i] = min(lo[i], v - R - 0.05); hi[i] = max(hi[i], v + R + 0.05); });
  }
  const h = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / N, [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k), V = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const vi = new Int32Array(V.length).fill(-1), m: Mesh = { pos: [], nor: [], col: [], bone: [], weight: [], idx: [] }, e = 0.004, c = [0, 0, 0], pc = paints.map((p) => rgb(p.col));
  const grad = (x: number, y: number, z: number): V3 => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, d) || 1; return [a / l, b / l, d / l]; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0;
    const edge = (a: number, b: number, ax: number, ay: number, az: number, dir: number) => {
      const va = V[a], vb = V[b]; if (va < 0 === vb < 0) return;
      const t = va / (va - vb); sx += ax + (dir === 0 ? t : 0); sy += ay + (dir === 1 ? t : 0); sz += az + (dir === 2 ? t : 0); n++;
    };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      edge(id(i, j + a, k + b), id(i + 1, j + a, k + b), 0, a, b, 0); edge(id(i + a, j, k + b), id(i + a, j + 1, k + b), a, 0, b, 1); edge(id(i + a, j + b, k), id(i + a, j + b, k + 1), a, b, 0, 2);
    }
    if (!n) continue;
    let x = lo[0] + (i + sx / n) * h, y = lo[1] + (j + sy / n) * h, z = lo[2] + (k + sz / n) * h, g = grad(x, y, z);
    for (let q = 0; q < 2; q++) { const d = f(x, y, z); x -= g[0] * d * 0.9; y -= g[1] * d * 0.9; z -= g[2] * d * 0.9; g = grad(x, y, z); }
    f(x, y, z, c);
    paints.forEach((p, q) => { const w = clamp(0.5 - dist(p.shape, x, y, z) / (2 * (p.soft ?? 0.012)), 0, 1) * (p.a ?? 1); for (let t = 0; t < 3; t++) c[t] += (pc[q][t] - c[t]) * w; });
    const [b, w] = skin(parts, x, y, z);
    vi[id(i, j, k)] = m.pos.length / 3; m.pos.push(x, y, z); m.nor.push(...g); m.col.push(...c); m.bone.push(...b); m.weight.push(...w);
  }
  const quad = (a: number, b: number, c2: number, d: number, flip: boolean) => { if (min(a, b, c2, d) >= 0) m.idx.push(...(flip ? [a, c2, b, a, d, c2] : [a, b, c2, a, c2, d])); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s !== V[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !s);
    if (s !== V[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !s);
    if (s !== V[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !s);
  }
  return m;
}
