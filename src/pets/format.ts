// The baked pet file: one place that both writes it (bake) and reads it (game), so they cannot drift.
import type { ClothLook } from './cloth';
import type { Mesh, V3 } from './sdf';
export interface PetMeta {
  pivots: { head: V3; ear: V3; tail1: V3; tail2: V3; arm: V3; leg: V3 };
  eyes: { x: number; y: number; z: number; r: number; yaw: number; sleepy?: boolean; /** Glass eyes with a coloured ring; plain ink without. */ iris?: string };
  nose?: { y: number; z: number; r: V3; col: string; /** Narrows towards the bottom. */ wedge?: boolean };
  nostril?: number[];
  mouth: { y: number; z: number; w: number; smile: V3[][] };
  brow?: { x: number; y: number; z: number; col: string };
  whiskers?: number[][];
  /** Short, curly fleece instead of long felt. */
  fleece?: boolean;
  cloth?: ClothLook;
  buttons?: { at: V3[]; r: number };
}
const Q = 8192; // positions are stored as 1/8192 units
export interface PetBuffers { pos: Float32Array; nor: Int8Array; col: Float32Array; bone: Uint8Array; weight: Uint8Array; fur: Uint8Array; idx: Uint16Array; /** Four fabric weights per vertex, only for pets that wear clothes. */ cloth?: Uint8Array }
const pad4 = (n: number) => (n + 3) & ~3;
function layout(n: number, m: number) {
  let o = 8; const at = (bytes: number) => { const s = o; o = pad4(o + bytes); return s; };
  const r = { pos: at(n * 6), nor: at(n * 3), col: at(n * 3), bone: at(n * 4), weight: at(n * 4), fur: at(n), idx: at(m * 2) }; return { ...r, size: o };
}
/** Four bytes per vertex that always add up to 255, so skinning never shrinks a vertex. */
function quantiseWeights(w: number[]): number[] {
  const out = w.map((v) => Math.round(v * 255));
  for (let i = 0; i < out.length; i += 4) out[i] += 255 - (out[i] + out[i + 1] + out[i + 2] + out[i + 3]);
  return out;
}
export function encodePet(m: Mesh, fur: number[], cloth: number[] = []): Uint8Array {
  const n = m.pos.length / 3, L = layout(n, m.idx.length); if (n > 65535) throw new Error('too many vertices for 16-bit indices');
  const b = new ArrayBuffer(L.size + cloth.length); new Uint32Array(b, 0, 2).set([n, m.idx.length]);
  new Int16Array(b, L.pos, n * 3).set(m.pos.map((v) => Math.round(v * Q))); new Int8Array(b, L.nor, n * 3).set(m.nor.map((v) => Math.round(v * 127)));
  new Uint8Array(b, L.col, n * 3).set(m.col.map((v) => Math.round(v * 255))); new Uint8Array(b, L.bone, n * 4).set(m.bone);
  new Uint8Array(b, L.weight, n * 4).set(quantiseWeights(m.weight)); new Uint8Array(b, L.fur, n).set(fur.map((v) => Math.round(v * 255))); new Uint16Array(b, L.idx, m.idx.length).set(m.idx);
  new Uint8Array(b, L.size, cloth.length).set(cloth.map((_, i) => Math.round(Math.round(cloth[(i % n) * 4 + Math.floor(i / n)] * 24) * (255 / 24)))); // one fabric after another, in few steps, so it packs small
  return new Uint8Array(b);
}
const weave = (planes: Uint8Array, n: number): Uint8Array => planes.map((_, i) => planes[(i % 4) * n + (i >> 2)]);
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function decodePet(b: ArrayBuffer): PetBuffers {
  const [n, m] = new Uint32Array(b, 0, 2), L = layout(n, m);
  return {
    pos: Float32Array.from(new Int16Array(b, L.pos, n * 3), (v) => v / Q), nor: new Int8Array(b, L.nor, n * 3), col: Float32Array.from(new Uint8Array(b, L.col, n * 3), (v) => toLinear(v / 255)),
    bone: new Uint8Array(b, L.bone, n * 4), weight: new Uint8Array(b, L.weight, n * 4), fur: new Uint8Array(b, L.fur, n), idx: new Uint16Array(b, L.idx, m),
    cloth: b.byteLength > L.size ? weave(new Uint8Array(b, L.size, n * 4), n) : undefined,
  };
}
