// Design draft, not in the game: felt furniture for the nook and the desk. Each piece knows where a pet goes in it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WOOL } from '../../src/core/pieces';
import { ball, felt, hoop, paint, put, rope, spin, WHITE, type Dye } from '../../src/pets/felt';
const R = WOOL.cat.col, B = WOOL.dog.col, G = WOOL.koala.col, Y = WOOL.capybara.col, P = WOOL.guinea.col, { sin, cos, PI, hypot, atan2 } = Math;
type V3 = [number, number, number];
export const FURNITURE = ['donut', 'pudding', 'lamp', 'box', 'swing', 'tree'] as const;
export type FurnitureId = (typeof FURNITURE)[number];
/** `seat` is where a pet's feet go. `moving` is the part that swings, jiggles or lights up. */
export interface Furniture { group: THREE.Group; seat: V3; moving?: THREE.Object3D; light?(on: boolean): void }

const FUR = 0.022, LAYERS = 10;
const soft = (parts: THREE.BufferGeometry[], length = FUR): THREE.Group => felt(parts, length, LAYERS).group;
const group = (...o: THREE.Object3D[]): THREE.Group => { const g = new THREE.Group(); g.add(...o); return g; };
/** Round spots on a curved thing: every point near one of the middles takes the second colour. */
const spotted = (base: string, dot: string, middles: V3[], r: number): Dye => (x, y, z) => (middles.some(([a, b, c], i) => hypot(x - a, y - b, z - c) < r * (i % 3 ? 0.78 : 1)) ? dot : base);

/** A doughnut to sleep in: pink icing with a wavy edge, sprinkles in the five wool colours, a cushion in the hole. */
function donut(): Furniture {
  const ring = 0.47, tube = 0.175, icing: Dye = (x, y, z) => { const a = atan2(x, z), out = hypot(x, z) > ring; return y > (out ? -0.025 + 0.045 * sin(a * 7 + 0.5) + 0.02 * sin(a * 11) : -0.03) ? P : '#E3B377'; };
  const parts = [paint(new THREE.TorusGeometry(ring, tube, 26, 120).rotateX(PI / 2), icing).translate(0, tube, 0), paint(ball(0.36, 0.085, 0.36, 32), '#FFF1D8').translate(0, 0.11, 0)], hues = [R, B, G, Y, WHITE];
  for (let i = 0; i < 46; i++) { const a = i * 2.399, lift = 0.5 + ((i * 37) % 17) / 17 * 1.75, r = ring + cos(lift) * (tube + 0.012), y = tube + sin(lift) * (tube + 0.012); parts.push(put(paint(new THREE.CapsuleGeometry(0.0125, 0.042, 3, 8), hues[i % 5], 0.12).applyMatrix4(new THREE.Matrix4().makeRotationZ(i * 1.7)), [sin(a) * r, y, cos(a) * r], [PI / 2 - lift + 0.0001, a, 0].map((v, k) => (k === 0 ? lift - PI / 2 : v)) as V3)); }
  return { group: soft(parts), seat: [0, 0.14, 0] };
}
/** A caramel pudding that jiggles when somebody hops on. */
function pudding(): Furniture {
  const side: Dye = (x, y, z) => { const a = atan2(x, z); return y > 0.315 + 0.05 * sin(a * 6) + 0.028 * sin(a * 9 + 1) ? '#A5622F' : '#F8D578'; };
  const body = soft([paint(spin([[0, 0], [0.4, 0], [0.445, 0.03], [0.43, 0.14], [0.385, 0.33], [0.35, 0.4], [0.27, 0.42], [0, 0.42]], 96), side)], 0.018), plate = soft([paint(spin([[0, 0], [0.42, 0], [0.55, 0.028], [0.575, 0.05], [0.55, 0.058], [0.42, 0.03], [0, 0.03]], 80), WHITE, 0.4), paint(hoop(0.578, 0.022), B, 0.5).translate(0, 0.052, 0)], 0.012);
  body.position.y = 0.03; return { group: group(plate, body), seat: [0, 0.42, -0.02], moving: body };
}
/** A toadstool that glows when tapped. */
function lamp(): Furniture {
  const at = (a: number, y: number): V3 => { const r = y > 0.8 ? 0.17 : y > 0.7 ? 0.335 : 0.41; return [sin(a) * r, y, cos(a) * r]; }, middles: V3[] = [at(0.12, 0.635), at(0.72, 0.74), at(-0.62, 0.72), at(1.35, 0.62), at(-1.3, 0.61), at(2.0, 0.73), at(-2.05, 0.74), at(2.7, 0.62), at(-2.7, 0.63), at(0.3, 0.85), at(-2.9, 0.86)];
  const cap = soft([paint(spin([[0.3, 0.5], [0.4, 0.505], [0.425, 0.54], [0.4, 0.64], [0.33, 0.755], [0.2, 0.85], [0, 0.885]], 170), spotted(R, WHITE, middles, 0.082))], 0.02);
  const under = soft([paint(spin([[0.1, 0.505], [0.28, 0.495], [0.385, 0.515]], 60), (x, _y, z) => (sin(atan2(x, z) * 26) > 0.2 ? '#F4DDB8' : '#FFF1D8'), 0.3)], 0.01), stem = soft([paint(spin([[0, 0], [0.2, 0], [0.215, 0.04], [0.165, 0.16], [0.125, 0.34], [0.135, 0.52]], 44), '#FFF1D8'), paint(hoop(0.14, 0.024), G).translate(0, 0.02, 0).scale(1.55, 1, 1.55)], 0.016);
  const glow = new THREE.PointLight('#ffcf94', 0, 7, 0.9); glow.position.set(-0.45, 0.85, 1.5); const top = new THREE.PointLight('#ff9d6a', 0, 2.6, 1.6); top.position.set(0, 1.15, 0);
  const lit = (o: THREE.Object3D, c: string, k: number) => o.traverse((m) => { if (m instanceof THREE.Mesh) { (m.material as THREE.MeshStandardMaterial).emissive.set(c); (m.material as THREE.MeshStandardMaterial).emissiveIntensity = k; } });
  return { group: group(stem, under, cap, glow, top), seat: [0.62, 0, 0.1], moving: cap, light(on) { glow.intensity = on ? 2.6 : 0; top.intensity = on ? 0.6 : 0; lit(cap, '#ff2d12', on ? 0.55 : 0); lit(under, '#ffc981', on ? 1.1 : 0); lit(stem, '#ffa64d', on ? 0.4 : 0); } };
}
/** The box things come in, which is always better than the thing itself. */
function box(): Furniture {
  const w = 0.94, d = 0.78, h = 0.44, t = 0.045, C = '#D7AC74', D = '#C4965D', wall = (x: number, y: number, z: number, sx: number, sy: number, sz: number, dye: Dye = C) => paint(new RoundedBoxGeometry(sx, sy, sz, 4, 0.018).toNonIndexed(), dye).translate(x, y, z);
  const fine = (sx: number, sy: number, sz: number, dye: Dye) => paint(new THREE.BoxGeometry(sx, sy, sz, 90, 44, 1), dye);
  const paw: Dye = (x, y) => (hypot(x, (y + 0.045) * 1.2) < 0.075 || [[-0.1, 0.03], [-0.038, 0.082], [0.038, 0.082], [0.1, 0.03]].some(([a, b]) => hypot(x - a, y - b) < 0.033) ? '#8F5E33' : C);
  const flap = (sx: number, sz: number, at: V3, turn: V3) => put(paint(new RoundedBoxGeometry(sx, 0.026, sz, 3, 0.012).toNonIndexed(), D).translate(0, 0, sz / 2), at, turn);
  const parts = [wall(0, 0.02, 0, w, 0.04, d, D), fine(w, h, t, paw).translate(0, h / 2, d / 2 - t / 2), wall(0, h / 2, -d / 2 + t / 2, w, h, t), wall(-w / 2 + t / 2, h / 2, 0, t, h, d), wall(w / 2 - t / 2, h / 2, 0, t, h, d),
    flap(w - 0.06, 0.24, [0, h, -d / 2 + 0.02], [-0.5, PI, 0]), flap(d - 0.08, 0.24, [-w / 2 + 0.02, h, 0], [0.5, -PI / 2, 0]), flap(d - 0.08, 0.24, [w / 2 - 0.02, h, 0], [0.62, PI / 2, 0])];
  return { group: soft(parts, 0.012), seat: [0, 0.04, -0.04] };
}
/** A swing under a string of flags. */
function swing(): Furniture {
  const top = 1.62, wide = 0.66, wood = '#F0D9AE', pole = (a: V3, b: V3, r = 0.036): THREE.BufferGeometry => paint(rope([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r), wood), frame = [pole([-wide - 0.12, top, 0], [wide + 0.12, top, 0], 0.042)];
  for (const s of [-1, 1]) { for (const k of [-1, 1]) frame.push(pole([s * wide, top, 0], [s * (wide + 0.1), 0.02, k * 0.42]), paint(ball(0.06, 0.03, 0.06), G).translate(s * (wide + 0.1), 0.02, k * 0.42)); frame.push(paint(ball(0.066), R).translate(s * (wide + 0.13), top, 0)); }
  const cord = (x: number) => -0.1 * (1 - (x / wide) ** 2), line = rope(Array.from({ length: 9 }, (_, i) => { const x = -wide + (i / 8) * wide * 2; return [x, top - 0.03 + cord(x), 0.05] as V3; }), 0.008);
  frame.push(paint(line, WHITE, 0.4)); [R, Y, B, P, G].forEach((c, i) => { const x = -0.44 + i * 0.22, f = new THREE.CylinderGeometry(0.0001, 0.082, 0.13, 3, 6).rotateX(PI).rotateY(PI).scale(1, 1, 0.16); frame.push(paint(f, c, 0.7).translate(x, top - 0.1 + cord(x), 0.052)); });
  const seat = soft([paint(new RoundedBoxGeometry(0.72, 0.07, 0.4, 5, 0.034).toNonIndexed(), R), ...[-1, 1].map((s) => paint(rope([[s * 0.32, 0, 0], [s * 0.32, 0.7, 0], [s * 0.32, top - 0.3, 0]], 0.013), Y, 0.4)), ...[-1, 1].map((s) => paint(ball(0.035), Y).translate(s * 0.32, -0.035, 0))], 0.014), hang = group(seat); seat.position.y = -top + 0.3; hang.position.y = top; return { group: group(soft(frame, 0.012), hang), seat: [0, 0.335, 0], moving: hang };
}
/** A little yuzu tree. Shake it and one drops. */
function tree(): Furniture {
  const leaf: Dye = (x, y, z) => (sin(x * 23 + y * 9) * sin(z * 21 - y * 17) > 0.35 ? '#93C69E' : G), blob = (x: number, y: number, z: number, r: number) => paint(ball(r, r * 0.9, r, 30), leaf).translate(x, y, z);
  const crown = soft([blob(0, 1.38, 0, 0.45), blob(-0.33, 1.2, 0.08, 0.29), blob(0.34, 1.22, 0.06, 0.3), blob(0.08, 1.68, -0.02, 0.28), blob(0.02, 1.2, 0.26, 0.26)], 0.034), fruit: THREE.BufferGeometry[] = [];
  for (const [x, y, z] of [[-0.2, 1.42, 0.41], [0.24, 1.32, 0.42], [0.5, 1.4, 0.16], [-0.5, 1.33, 0.2], [0.02, 1.64, 0.27], [0.1, 1.09, 0.47], [0.4, 1.02, 0.24]] as V3[]) fruit.push(paint(ball(0.082, 0.076, 0.082, 18), Y).translate(x, y, z), put(paint(ball(0.034, 0.008, 0.016), '#4F8A5E', 0.4), [x + 0.02, y + 0.078, z], [0, 0.6, 0.3]));
  const trunk = soft([paint(rope([[0.02, 0, 0], [-0.02, 0.35, 0], [0.03, 0.75, 0], [0, 1.2, 0]], 0.09), (_x, y) => (sin(y * 46) > 0.55 ? '#8C5F3C' : '#A87750')), paint(ball(0.44, 0.075, 0.44, 40), (x, _y, z) => (sin(x * 31) * sin(z * 27) > 0.4 ? '#A9D3A6' : '#8FC293')).translate(0, 0.01, 0), ...[[0.27, 0.05, 0.22], [-0.3, 0.05, 0.12]].flatMap(([x, y, z]) => [paint(ball(0.036, 0.02, 0.036), WHITE).translate(x, y + 0.035, z), paint(ball(0.016), Y).translate(x, y + 0.055, z)])], 0.02);
  const top = group(crown, soft(fruit, 0.012)); return { group: group(trunk, top), seat: [0.33, 0.06, 0.05], moving: top };
}
const MAKE: Record<FurnitureId, () => Furniture> = { donut, pudding, lamp, box, swing, tree };
export const furniture = (id: FurnitureId): Furniture => MAKE[id]();
