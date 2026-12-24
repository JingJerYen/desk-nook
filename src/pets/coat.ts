// Re-dyes a baked pet, so a new coat costs no extra download. Each vertex keeps its mix of the original wools.
export interface Coat { from: string[]; to: string[]; size: number }
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), srgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
/** `col` is linear, as the shader wants it; palettes are ordinary hex colours. */
export function dye(col: Float32Array, coat: Coat): Float32Array {
  const from = coat.from.map(rgb), to = coat.to.map(rgb), out = new Float32Array(col.length), w = from.map(() => 0);
  for (let i = 0; i < col.length; i += 3) {
    const c = [srgb(col[i]), srgb(col[i + 1]), srgb(col[i + 2])]; let sum = 0; from.forEach((f, k) => { const d = (f[0] - c[0]) ** 2 + (f[1] - c[1]) ** 2 + (f[2] - c[2]) ** 2; sum += w[k] = k === SKIN && d > 0.003 ? 0 : 1 / (d * d + 1e-6); });
    for (let j = 0; j < 3; j++) { let v = 0; to.forEach((t, k) => { v += (t[j] * w[k]) / sum; }); out[i + j] = lin(v); }
  }
  return out;
}
/** Bare pink paws. Only a near-exact match counts: halfway between cream and brown looks pink too. */
const SKIN = 3;
const GUINEA = ['#fff7ea', '#e19a4e', '#4a3a36', '#eeb0a4'];
/** Peanut's two friends. */
export const SESAME: Coat = { from: GUINEA, to: ['#6e625f', '#8a7a72', '#4d4443', '#eeb0a4'], size: 0.92 };
export const RICE: Coat = { from: GUINEA, to: ['#fffaf0', '#f2d6a8', '#e6bd84', '#eeb0a4'], size: 0.8 };
