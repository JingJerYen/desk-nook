// Signed distance primitives, colour-carrying smooth union, and a surface-nets mesher.
import * as THREE from 'three';
const { sqrt, min, max, abs, hypot } = Math;
const clamp = (x, a, b) => min(max(x, a), b);

export const ell = (c, r, col, o = {}) => ({ t: 'ell', c, r, col, k: 0.06, ...o });
export const cone = (a, b, ra, rb, col, o = {}) => ({ t: 'cone', a, b, ra, rb, col, k: 0.05, ...o });
export const box = (c, h, rr, col, o = {}) => ({ t: 'box', c, h, rr, col, k: 0.06, ...o });

function dist(s, x, y, z) {
  if (s.mir) x = abs(x);
  if (s.rot) { // rotate around centre: [rx, ry, rz]
    const c = s.c; let dx = x - c[0], dy = y - c[1], dz = z - c[2];
    const [rx, ry, rz] = s.rot; let q;
    if (rz) { q = Math.cos(rz) * dx + Math.sin(rz) * dy; dy = -Math.sin(rz) * dx + Math.cos(rz) * dy; dx = q; }
    if (rx) { q = Math.cos(rx) * dy + Math.sin(rx) * dz; dz = -Math.sin(rx) * dy + Math.cos(rx) * dz; dy = q; }
    if (ry) { q = Math.cos(ry) * dx - Math.sin(ry) * dz; dz = Math.sin(ry) * dx + Math.cos(ry) * dz; dx = q; }
    x = c[0] + dx; y = c[1] + dy; z = c[2] + dz;
  }
  if (s.t === 'ell') {
    const px = x - s.c[0], py = y - s.c[1], pz = z - s.c[2], [a, b, c] = s.r;
    const k0 = hypot(px / a, py / b, pz / c), k1 = hypot(px / (a * a), py / (b * b), pz / (c * c));
    return k1 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
  }
  if (s.t === 'box') {
    const qx = abs(x - s.c[0]) - s.h[0] + s.rr, qy = abs(y - s.c[1]) - s.h[1] + s.rr, qz = abs(z - s.c[2]) - s.h[2] + s.rr;
    return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - s.rr;
  }
  const { a, b, ra, rb } = s, zs = s.sz || 1; // capsule with linear radius, optional z squash
  const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / zs, px = x - a[0], py = y - a[1], pz = (z - a[2]) / zs;
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return (hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h)) * zs;
}

export function field(parts) {
  const cols = parts.map((p) => new THREE.Color(p.col));
  return (x, y, z, out) => {
    let d = 1e3, r = 0, g = 0, b = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], e = dist(p, x, y, z), k = p.k, c = cols[i];
      const h = clamp(0.5 + (0.5 * (d - e)) / k, 0, 1); // 1 = new part
      d = d * (1 - h) + e * h - k * h * (1 - h);
      if (out) { const hc = clamp(0.5 + (h - 0.5) * (p.sharp || 2.2), 0, 1); r += (c.r - r) * hc; g += (c.g - g) * hc; b += (c.b - b) * hc; }
    }
    if (out) { out[0] = r; out[1] = g; out[2] = b; }
    return d;
  };
}

// paints: [{shape, col, soft}] recolours the surface wherever it lies inside `shape`.
export function mesh(parts, paints = [], N = 110, noise = 0) {
  const f = field(parts), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of parts) {
    const R = p.t === 'cone' ? max(p.ra, p.rb) : max(...(p.r || p.h)) * 1.1;
    for (const c of p.t === 'cone' ? [p.a, p.b] : [p.c]) for (const s of p.mir ? [1, -1] : [1]) {
      const v = [c[0] * s, c[1], c[2]];
      for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], v[i] - R - 0.05); hi[i] = max(hi[i], v[i] + R + 0.05); }
    }
  }
  const h = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / N;
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n;
  const V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const vi = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], idx = [], c = [0, 0, 0];
  const pc = paints.map((p) => new THREE.Color(p.col)), e = 0.004;
  const grad = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, d) || 1; return [a / l, b / l, d / l]; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, m = 0;
    const edge = (a, b, ax, ay, az, dir) => { const va = V[a], vb = V[b]; if ((va < 0) !== (vb < 0)) { const t = va / (va - vb); sx += ax + (dir === 0 ? t : 0); sy += ay + (dir === 1 ? t : 0); sz += az + (dir === 2 ? t : 0); m++; } };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      edge(id(i, j + a, k + b), id(i + 1, j + a, k + b), 0, a, b, 0);
      edge(id(i + a, j, k + b), id(i + a, j + 1, k + b), a, 0, b, 1);
      edge(id(i + a, j + b, k), id(i + a, j + b, k + 1), a, b, 0, 2);
    }
    if (!m) continue;
    let x = lo[0] + (i + sx / m) * h, y = lo[1] + (j + sy / m) * h, z = lo[2] + (k + sz / m) * h, g = grad(x, y, z);
    for (let q = 0; q < 2; q++) { const d = f(x, y, z); x -= g[0] * d * 0.9; y -= g[1] * d * 0.9; z -= g[2] * d * 0.9; g = grad(x, y, z); }
    f(x, y, z, c);
    paints.forEach((p, q) => { const d = dist(p.shape, x, y, z), s = p.soft || 0.012, w = clamp(0.5 - d / (2 * s), 0, 1) * (p.a ?? 1); c[0] += (pc[q].r - c[0]) * w; c[1] += (pc[q].g - c[1]) * w; c[2] += (pc[q].b - c[2]) * w; });
    vi[id(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(...g); col.push(...c);
  }
  const quad = (a, b, c2, d, flip) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; flip ? idx.push(a, c2, b, a, d, c2) : idx.push(a, b, c2, a, c2, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s !== V[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !s);
    if (s !== V[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !s);
    if (s !== V[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
