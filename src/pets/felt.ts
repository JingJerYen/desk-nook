// Felt sculpting kit for wearables: joins simple shapes, colours them point by point, and grows short wool on top.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T } from '../tuning';
import { furMaterial, furUniforms, instanced, skinMaterial } from './fur';
type V3 = [number, number, number];
/** A plain colour, or one worked out from where the point lies on the shape before it was moved. */
export type Dye = string | ((x: number, y: number, z: number) => string);
export interface Part { geo: THREE.BufferGeometry; dye: Dye; fur?: number }
export const WHITE = '#FFF6E8', INK = '#3A2A2E';

export const ball = (rx: number, ry = rx, rz = rx, fine = 20): THREE.BufferGeometry => new THREE.SphereGeometry(1, fine, Math.round(fine * 0.7)).scale(rx, ry, rz);
/** A ring lying flat, front towards +z. */
export const hoop = (r: number, tube: number, arc = Math.PI * 2): THREE.BufferGeometry => new THREE.TorusGeometry(r, tube, 9, 44, arc).rotateX(Math.PI / 2);
export const spin = (points: [number, number][], fine = 36, steps = 26): THREE.BufferGeometry => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(steps).map((p) => new THREE.Vector2(Math.max(0.0001, p.x), p.y)), fine);
export const rope = (points: V3[], tube: number, flat = 1, steps = 20, sides = 9): THREE.BufferGeometry => { const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, steps, tube, sides); return flat === 1 ? g : g.scale(1, 1, flat); };
/** Turn, then move. */
export function put(g: THREE.BufferGeometry, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]): THREE.BufferGeometry { return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1))); }
/** A ring-shaped sheet, for a second layer that lies on another shape: `u` goes once round, `v` from one edge to the other. Its own edge can follow any wave, which painting could only do with far more points. */
export function wrap(around: number, across: number, at: (u: number, v: number) => V3): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, around, across), p = g.attributes.position, row = around + 1; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at((i % row) / around, Math.floor(i / row) / across)); g.computeVertexNormals();
  const n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < p.count; i += row) { a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, i + around)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(i + around, a.x, a.y, a.z); } return g; // the two ends of a row are the same place
}
/** Lets a flat thing sag over a round head: points sink with their distance from the middle. */
export function drape(g: THREE.BufferGeometry, bend = 1.5): THREE.BufferGeometry { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - bend * (p.getX(i) ** 2 + p.getZ(i) ** 2)); g.computeVertexNormals(); return g; }

const tint = new THREE.Color();
/** Paints a shape where it stands now, so stripes and dots follow the shape when it is moved later. `fur` is how long its wool is, 1 being normal; 0 where something else covers it, or strands would poke through. */
export function paint(geo: THREE.BufferGeometry, dye: Dye, fur: number | ((x: number, y: number, z: number) => number) = 1): THREE.BufferGeometry {
  const n = geo.attributes.position.count, p = geo.attributes.position, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { tint.set(typeof dye === 'string' ? dye : dye(p.getX(i), p.getY(i), p.getZ(i))); tint.toArray(col, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aFur', new THREE.BufferAttribute(typeof fur === 'number' ? new Float32Array(n).fill(fur) : Float32Array.from({ length: n }, (_, i) => fur(p.getX(i), p.getY(i), p.getZ(i))), 1)); return geo;
}
export interface Felt { group: THREE.Group; /** 0 = finished, 1 = a loose cloud of wool. */ loosen(k: number): void; /** Fewer layers draw faster and look thinner. */ layers(n: number): void }
/** Shorter than this and the wool is not drawn at all, so such parts can stay out of the coat. */
const BALD = 0.12;
/** Every part becomes one mesh plus one instanced coat, so a hat costs two draw calls however many petals it has. */
export function felt(parts: THREE.BufferGeometry[], length: number = T.PIECE_FUR, layers: number = T.PIECE_LAYERS): Felt {
  const same = parts.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aFur'].includes(k)) g.deleteAttribute(k); if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); if (!g.attributes.color) throw new Error('unpainted part'); return g; });
  const furry = same.filter((g) => (g.attributes.aFur.array as Float32Array).some((v) => v >= BALD)), geo = mergeGeometries(same), wool = furry.length === same.length ? geo : furry.length ? mergeGeometries(furry) : null, u = furUniforms(); for (const g of same) g.dispose(); u.uLayers.value = layers; u.uLength.value = length;
  const skin = new THREE.Mesh(geo, skinMaterial()), group = new THREE.Group(), hair = wool && instanced(wool, layers); skin.castShadow = skin.receiveShadow = true; group.add(skin);
  if (hair) { const coat = new THREE.Mesh(hair, furMaterial(u)); coat.receiveShadow = true; coat.frustumCulled = false; group.add(coat); }
  return { group, loosen(k) { u.uLength.value = length + k * T.LOOSE_FUR; }, layers(n) { if (hair) hair.instanceCount = n; u.uLayers.value = n; } };
}
export const glossy = (color: string, rough = 0.3): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color, roughness: rough });
export function solid(g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; }
