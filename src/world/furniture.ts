// The six pieces of furniture as felt sculptures. Second layers such as icing and caramel are sheets of their own, so a wavy edge needs few points.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { FurnitureId } from '../core/furniture';
import { WOOL } from '../core/pieces';
import { ball, felt, paint, put, rope, spin, WHITE, wrap, type Dye, type Felt } from '../pets/felt';
import { T } from '../tuning';
const R = WOOL.cat.col, B = WOOL.dog.col, G = WOOL.koala.col, Y = WOOL.capybara.col, P = WOOL.guinea.col, FLOUR = '#FFF1D8', { sin, cos, PI, min, max, asin } = Math;
type V3 = [number, number, number];
/** `moving` is the part that swings, sways or jiggles; `loose` are fruits that can drop. */
export interface Furniture extends Felt { id: FurnitureId; moving: THREE.Object3D | null; loose: THREE.Object3D[]; /** 0 = off, 1 = glowing. */ glow(k: number): void }
type Made = { felts: Felt[]; hang?: THREE.Object3D[]; moving?: THREE.Object3D; loose?: THREE.Object3D[]; glow?: (k: number) => void };

const soft = (parts: THREE.BufferGeometry[], length: number = T.HOME_FUR, layers: number = T.HOME_LAYERS): Felt => felt(parts, length, layers);
const disc = (r: number, thick: number, around = 10): THREE.BufferGeometry => new THREE.SphereGeometry(1, around, 4, 0, PI * 2, 0, PI / 2).scale(r, thick, r);
const ring = (r: number, tube: number, around = 44, sides = 7): THREE.BufferGeometry => new THREE.TorusGeometry(r, tube, sides, around).rotateX(PI / 2);
/** Lays something flat against a surface: up becomes `lift` above the horizon, looking out in direction `a`. */
const against = (g: THREE.BufferGeometry, at: V3, a: number, lift: number): THREE.BufferGeometry => g.applyMatrix4(new THREE.Matrix4().makeRotationX(PI / 2 - lift)).applyMatrix4(new THREE.Matrix4().makeRotationY(a)).translate(...at);

/** A doughnut to sleep in: pink icing with a wavy edge, sprinkles in the five wool colours, a cushion in the hole. */
function donut(): Made {
  const wide = 0.47, tube = 0.175, edge = (a: number, v: number) => { const out = asin((-0.025 + 0.045 * sin(a * 7 + 0.5) + 0.02 * sin(a * 11)) / tube), inside = PI + 0.17; return inside + (out - inside) * v; };
  const icing = wrap(77, 9, (u, v) => { const a = u * PI * 2, f = edge(a, v), t = tube + 0.01; return [sin(a) * (wide + cos(f) * t), tube + sin(f) * t, cos(a) * (wide + cos(f) * t)]; });
  const dough = soft([paint(ring(wide, tube, 44, 12), '#E3B377', (x, y, z) => (Math.hypot(x, z) < wide || y > tube * sin(edge(Math.atan2(x, z), 1)) + 0.012 ? 0 : 1)).translate(0, tube, 0), paint(icing, P), paint(ball(0.36, 0.085, 0.36, 18), FLOUR).translate(0, 0.11, 0)]), hues = [R, B, G, Y, WHITE], bits: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 46; i++) { const a = i * 2.399, lift = 0.5 + ((i * 37) % 17) / 17 * 1.75, r = wide + cos(lift) * (tube + 0.024), y = tube + sin(lift) * (tube + 0.024); bits.push(against(paint(new THREE.CapsuleGeometry(0.0125, 0.042, 2, 6).rotateX(PI / 2).rotateY(i * 1.7), hues[i % 5], 0), [sin(a) * r, y, cos(a) * r], a, lift)); }
  return { felts: [dough, soft(bits)] };
}
/** A caramel pudding that jiggles when somebody hops on. */
function pudding(): Made {
  const side: [number, number][] = [[0.0, 0.445], [0.14, 0.43], [0.33, 0.385], [0.4, 0.35]], wide = (y: number) => { for (let i = 1; i < side.length; i++) if (y <= side[i][0]) { const [a, p] = side[i - 1], [b, q] = side[i]; return p + ((q - p) * (y - a)) / (b - a); } return 0.35; };
  const drip = (a: number) => 0.315 + 0.05 * sin(a * 6) + 0.028 * sin(a * 9 + 1), caramel = wrap(54, 9, (u, v) => { const a = u * PI * 2, low = drip(a), k = v < 0.45 ? 0 : (v - 0.45) / 0.55, y = v < 0.45 ? 0.434 - 0.02 * (v / 0.45) ** 3 : 0.414 + (low - 0.414) * k, r = v < 0.45 ? 0.001 + (0.31 * v) / 0.45 : min(0.31 + 0.24 * k, wide(y) + 0.011); return [sin(a) * r, y, cos(a) * r]; });
  const body = soft([paint(spin([[0, 0], [0.4, 0], [0.445, 0.03], [0.43, 0.14], [0.385, 0.33], [0.35, 0.378], [0.27, 0.4], [0, 0.4]], 48, 14), '#F8D578', (x, y, z) => (y > drip(Math.atan2(x, z)) + 0.012 ? 0 : 1)), paint(caramel, '#A5622F')], 0.018), plate = soft([paint(spin([[0, 0], [0.42, 0], [0.55, 0.028], [0.575, 0.05], [0.55, 0.058], [0.42, 0.03], [0, 0.03]], 40, 9), WHITE, 0.4), paint(ring(0.578, 0.022, 44, 6), B, 0.5).translate(0, 0.052, 0)], 0.012, 4);
  body.group.position.y = 0.03; return { felts: [plate, body], moving: body.group };
}
/** A toadstool that glows when tapped. The light it throws on everything else is the room's or the desk's business. */
function lamp(): Made {
  const spots: [number, number, number][] = [[0.12, 0.62, 1], [0.72, 0.735, 0.8], [-0.62, 0.715, 0.8], [1.35, 0.6, 1], [-1.3, 0.595, 0.8], [2.0, 0.725, 0.8], [-2.05, 0.735, 1], [2.7, 0.6, 0.8], [-2.7, 0.61, 0.8], [0.3, 0.852, 1], [-2.9, 0.858, 0.8]], outline: [number, number, number][] = [[0.54, 0.425, 0], [0.64, 0.4, 0.4], [0.755, 0.33, 0.68], [0.85, 0.2, 1.05], [0.885, 0.02, 1.5]]; // height, radius, how far the surface looks up
  const on = (a: number, y: number, k: number) => { const i = max(1, outline.findIndex(([q]) => q >= y)), [y0, r0, l0] = outline[i - 1], [y1, r1, l1] = outline[i], t = (y - y0) / (y1 - y0), r = r0 + (r1 - r0) * t; return against(paint(disc(0.088 * k, 0.026), WHITE), [sin(a) * r, y, cos(a) * r], a, l0 + (l1 - l0) * t); };
  const cap = soft([paint(spin([[0.3, 0.5], [0.4, 0.505], [0.425, 0.54], [0.4, 0.64], [0.33, 0.755], [0.2, 0.85], [0, 0.885]], 40, 13), R), ...spots.map((s) => on(...s))], 0.02);
  const under = soft([paint(spin([[0.1, 0.505], [0.28, 0.495], [0.385, 0.515]], 104, 2), (x, _y, z) => (sin(Math.atan2(x, z) * 26) > 0.2 ? '#F4DDB8' : FLOUR), 0)]), stem = soft([paint(spin([[0, 0], [0.2, 0], [0.215, 0.04], [0.165, 0.16], [0.125, 0.34], [0.135, 0.52]], 20, 9), FLOUR), paint(ring(0.217, 0.03, 26, 6), G).translate(0, 0.022, 0)], 0.016);
  const lit = (f: Felt, c: string, k: number) => f.group.traverse((m) => { if (m instanceof THREE.Mesh) { (m.material as THREE.MeshStandardMaterial).emissive.set(c); (m.material as THREE.MeshStandardMaterial).emissiveIntensity = k; } });
  return { felts: [stem, under, cap], moving: cap.group, glow(k) { lit(cap, '#ff2d12', 0.55 * k); lit(under, '#ffc981', 1.1 * k); lit(stem, '#ffa64d', 0.4 * k); } };
}
/** The box things come in, which is always better than the thing itself. */
function box(): Made {
  const w = 0.94, d = 0.78, h = 0.44, t = 0.045, C = '#D7AC74', D = '#C4965D', plank = (sx: number, sy: number, sz: number, dye: Dye) => paint(new RoundedBoxGeometry(sx, sy, sz, 2, 0.018), dye), wall = (x: number, y: number, z: number, sx: number, sy: number, sz: number, dye = C) => plank(sx, sy, sz, dye).translate(x, y, z), flap = (sx: number, at: V3, turn: V3) => put(plank(sx, 0.026, 0.24, D).translate(0, 0, 0.12), at, turn);
  const paw = ([[0, -0.045, 0.078], [-0.1, 0.03, 0.036], [-0.038, 0.082, 0.036], [0.038, 0.082, 0.036], [0.1, 0.03, 0.036]] as V3[]).map(([x, y, r]) => paint(disc(r, 0.017, 14), '#8F5E33').scale(1, 1, r > 0.05 ? 0.84 : 1).rotateX(PI / 2).translate(x, h / 2 + y, d / 2));
  return { felts: [soft([wall(0, 0.02, 0, w, 0.04, d, D), wall(0, h / 2, d / 2 - t / 2, w, h, t), wall(0, h / 2, -d / 2 + t / 2, w, h, t), wall(-w / 2 + t / 2, h / 2, 0, t, h, d - t), wall(w / 2 - t / 2, h / 2, 0, t, h, d - t), ...paw,
    flap(w - 0.06, [0, h, -d / 2 + 0.02], [-0.5, PI, 0]), flap(d - 0.08, [-w / 2 + 0.02, h, 0], [0.5, -PI / 2, 0]), flap(d - 0.08, [w / 2 - 0.02, h, 0], [0.62, PI / 2, 0])], 0.012)] };
}
/** A swing under a string of flags. The seat hangs from its own pivot. */
function swing(): Made {
  const wide = 0.66, wood = '#F0D9AE', pole = (a: V3, b: V3, r = 0.036) => paint(rope([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, 1, 6, 7), wood), frame = [pole([-wide - 0.12, SWING_TOP, 0], [wide + 0.12, SWING_TOP, 0], 0.042)];
  for (const s of [-1, 1]) { for (const k of [-1, 1]) frame.push(pole([s * wide, SWING_TOP, 0], [s * (wide + 0.1), 0.02, k * 0.42]), paint(ball(0.06, 0.03, 0.06, 10), G).translate(s * (wide + 0.1), 0.02, k * 0.42)); frame.push(paint(ball(0.066, 0.066, 0.066, 12), R).translate(s * (wide + 0.13), SWING_TOP, 0)); }
  const cord = (x: number) => -0.1 * (1 - (x / wide) ** 2); frame.push(paint(rope(Array.from({ length: 9 }, (_, i) => { const x = -wide + (i / 8) * wide * 2; return [x, SWING_TOP - 0.03 + cord(x), 0.05] as V3; }), 0.008, 1, 12, 5), WHITE, 0.4));
  [R, Y, B, P, G].forEach((c, i) => { const x = -0.44 + i * 0.22; frame.push(paint(new THREE.CylinderGeometry(0.0001, 0.082, 0.13, 3, 4).rotateX(PI).rotateY(PI).scale(1, 1, 0.16), c, 0.7).translate(x, SWING_TOP - 0.1 + cord(x), 0.052)); });
  const seat = soft([paint(new RoundedBoxGeometry(0.72, 0.07, 0.4, 3, 0.034), R), ...[-1, 1].map((s) => paint(rope([[s * 0.32, 0, 0], [s * 0.32, 0.7, 0], [s * 0.32, SWING_TOP - 0.3, 0]], 0.013, 1, 6, 5), Y, 0.4)), ...[-1, 1].map((s) => paint(ball(0.035, 0.035, 0.035, 8), Y).translate(s * 0.32, -0.035, 0))], 0.014), hang = new THREE.Group(); hang.add(seat.group); seat.group.position.y = -SWING_TOP + 0.3; hang.position.y = SWING_TOP;
  return { felts: [soft(frame, 0.012), seat], hang: [hang], moving: hang };
}
/** Height of the bar the seat hangs from. */
/** How far a piece reaches, seen from itself, so that turning it makes it no larger. */
export function reach(g: THREE.Object3D): THREE.Box3 {
  g.updateMatrixWorld(true); const all = new THREE.Box3(), one = new THREE.Box3(), back = g.matrixWorld.clone().invert(); g.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; o.geometry.computeBoundingBox(); all.union(one.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld.clone().premultiply(back))); }); return all;
}
export const SWING_TOP = 1.62;
/** A little yuzu tree. Shake it and one drops. */
function tree(): Made {
  const leaf: Dye = (x, y, z) => (sin(x * 23 + y * 9) * sin(z * 21 - y * 17) > 0.3 ? '#93C69E' : G), blob = (x: number, y: number, z: number, r: number) => paint(ball(r, r * 0.9, r, 22), leaf).translate(x, y, z), top = new THREE.Group();
  const fruit = (big = 1): THREE.BufferGeometry[] => [paint(ball(0.082 * big, 0.076 * big, 0.082 * big, 12), Y), put(paint(ball(0.034, 0.008, 0.016, 7), '#4F8A5E', 0), [0.02, 0.078 * big, 0], [0, 0.6, 0.3])], at = (g: THREE.BufferGeometry[], [x, y, z]: V3) => g.map((q) => q.translate(x, y, z));
  const crown = soft([blob(0, 1.38, 0, 0.45), blob(-0.33, 1.2, 0.08, 0.29), blob(0.34, 1.22, 0.06, 0.3), blob(0.08, 1.68, -0.02, 0.28), blob(0.02, 1.2, 0.26, 0.26)], 0.034), still = soft(([[0.5, 1.4, 0.16], [-0.5, 1.33, 0.2], [0.02, 1.64, 0.27], [0.4, 1.02, 0.24]] as V3[]).flatMap((p) => at(fruit(), p)), 0.012, 5);
  const loose = TREE_FRUIT.map((p) => { const f = soft(fruit(), 0.012, 5), o = f.group; o.position.set(...p); return { f, o }; }); top.add(crown.group, still.group, ...loose.map((l) => l.o));
  const trunk = soft([paint(rope([[0.02, 0, 0], [-0.02, 0.35, 0], [0.03, 0.75, 0], [0, 1.2, 0]], 0.09, 1, 26, 8), (_x, y) => (sin(y * 46) > 0.55 ? '#8C5F3C' : '#A87750')), paint(disc(0.44, 0.085, 26), (x, _y, z) => (sin(x * 31) * sin(z * 27) > 0.4 ? '#A9D3A6' : '#8FC293')), ...[[0.27, 0.075, 0.22], [-0.3, 0.075, 0.12]].flatMap(([x, y, z]) => [paint(ball(0.036, 0.02, 0.036, 8), WHITE).translate(x, y, z), paint(ball(0.016, 0.016, 0.016, 7), Y, 0).translate(x, y + 0.02, z)])], 0.02);
  return { felts: [trunk, crown, still, ...loose.map((l) => l.f)], hang: [top], moving: top, loose: loose.map((l) => l.o) };
}
/** Where the fruits that can fall hang. */
export const TREE_FRUIT: V3[] = [[0.24, 1.32, 0.42], [-0.2, 1.42, 0.41], [0.1, 1.09, 0.47]];

const MAKE: Record<FurnitureId, () => Made> = { donut, pudding, lamp, box, swing, tree };
export function furniture(id: FurnitureId): Furniture {
  const m = MAKE[id](), group = new THREE.Group(); group.name = id; for (const o of m.hang ?? []) group.add(o); for (const f of m.felts) if (!f.group.parent) group.add(f.group);
  group.traverse((o) => { o.frustumCulled = true; }); // what the camera has turned away from costs nothing
  return { id, group, moving: m.moving ?? null, loose: m.loose ?? [], glow: m.glow ?? (() => {}), loosen: (k) => m.felts.forEach((f) => f.loosen(k)), layers: (n) => m.felts.forEach((f) => f.layers(n)) };
}
