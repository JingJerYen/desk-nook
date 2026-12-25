// The twelve pieces as felt sculptures. Each recipe gets the wearer's measurements and returns something ready to hang on a bone.
import * as THREE from 'three';
import { PIECE, WOOL, type PieceId } from '../core/pieces';
import { ball, drape, felt, glossy, hoop, INK, paint, put, rope, solid, spin, WHITE, type Felt } from './felt';
import type { Fit } from './fit';
const R = WOOL.cat.col, B = WOOL.dog.col, G = WOOL.koala.col, Y = WOOL.capybara.col, P = WOOL.guinea.col, { sin, cos, PI } = Math;
export interface Wearable extends Felt { /** Bone it hangs from and the bone-space spot, in rest-pose coordinates. */ bone: 'head' | 'body'; at: [number, number, number]; /** Wings beat, pompoms wobble. */ move?: (t: number, energy: number) => void }
const dots = (base: string, dot: string, size: number, r: number) => (x: number, y: number, z: number) => { const a = x / size, b = (y + z * 0.6) / size, u = a - Math.round(a), v = b - Math.round(b); return u * u + v * v < r * r ? dot : base; };
const bands = (a: string, b: string, size: number) => (_x: number, y: number) => (Math.floor(y / size + 100) % 2 ? a : b);
const round = (n: number, f: (a: number, i: number) => THREE.BufferGeometry[]): THREE.BufferGeometry[] => Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i)).flat();
type Made = { felt: Felt; extra?: THREE.Object3D[]; move?: Wearable['move'] };

/** Something hanging from the front of the neck ring, turned aside by the wearer's `swing`. */
const front = (f: Fit, g: THREE.BufferGeometry, down = 0, out = 0): THREE.BufferGeometry => put(put(g, [0, 0, 0], [-f.neck.tilt * 0.85, 0, 0]), [0, -down, f.neck.r + out], [0, 0, 0]);
const aside = (f: Fit, gs: THREE.BufferGeometry[], k = 1): THREE.BufferGeometry[] => gs.map((g) => g.rotateY(f.neck.swing * k));

const MAKE: Record<PieceId, (f: Fit) => Made> = {
  scarf(f) {
    const { r, hang } = f.neck, long = 0.18 * (0.35 + 0.65 * hang), stripe = bands(R, WHITE, 0.045), tail = (x: number, lean: number, len: number) => put(paint(ball(0.058, len, 0.028), (_x, y) => (y < -len * 0.45 && y > -len * 0.72 ? WHITE : y < -len * 0.86 ? WHITE : R)), [x, -len * 0.8, 0.03], [0.1, 0, lean]);
    return { felt: felt([paint(hoop(r + 0.012, 0.058), (x, _y, z) => stripe(0, Math.atan2(x, z) * 0.13)), put(paint(hoop(r, 0.05), R), [0, 0.055, -0.01], [0.09, 0, 0.05]), ...aside(f, [front(f, paint(ball(0.066, 0.06, 0.05), R), 0.012, 0.05), front(f, tail(0.045, 0.22, long), 0.02, 0.055), front(f, tail(-0.03, -0.12, long * 0.82), 0.02, 0.07)])]) };
  },
  bow() {
    const dye = dots(P, WHITE, 0.055, 0.24), loop = (s: number) => put(paint(ball(0.1, 0.068, 0.036), dye), [s * 0.092, 0.006, 0], [0, 0, s * 0.3]), tail = (s: number) => put(paint(ball(0.034, 0.075, 0.018), P), [s * 0.05, -0.075, -0.006], [0, 0, s * 0.5]);
    return { felt: felt([loop(1), loop(-1), tail(1), tail(-1), paint(ball(0.04, 0.046, 0.044), '#E27F88')]) };
  },
  egg(f) {
    const tuft = f.top.tuft ?? 0;
    const white = ball(1, 0.024, 1, 40), p = white.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), w = 0.215 + 0.024 * sin(a * 3 + 0.6) + 0.016 * sin(a * 5 + 2); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); }
    return { felt: felt([drape(paint(white, WHITE), 1 + tuft * 22).translate(0, 0.024 + tuft, 0), put(paint(ball(0.092, 0.066, 0.092), Y, 0.8), [0.012, 0.038 + tuft, 0.02])], 0.012) };
  },
  beanie() {
    const dome = paint(spin([[0.205, -0.03], [0.21, 0.03], [0.185, 0.115], [0.115, 0.175], [0, 0.195]]), (x, y, z) => (y > 0.055 && y < 0.1 ? WHITE : y > 0.1 && y < 0.122 ? B : (Math.floor((Math.atan2(x, z) / PI) * 9 + 50) % 2 && y < 0.055) ? B : B)), brim = round(18, (a) => [put(paint(ball(0.036, 0.042, 0.028, 9), R), [sin(a) * 0.207, -0.012, cos(a) * 0.207], [0, a, 0])]), pom = felt([paint(ball(0.062), R)], 0.05, 9);
    pom.group.position.y = 0.225; return { felt: felt([dome, ...brim]), extra: [pom.group], move: (t, e) => { pom.group.position.x = sin(t * 9) * 0.012 * e; pom.group.position.z = cos(t * 7) * 0.008 * e; } };
  },
  bell(f) {
    const r = f.neck.r, mid = f.neck.tilt > 0.5 ? 0.6 : 0, gold = glossy('#F6C544', 0.22), bell = new THREE.Group(), shell = solid(ball(0.056, 0.053, 0.056), gold), slit = solid(new THREE.BoxGeometry(0.052, 0.007, 0.014), glossy(INK, 0.6)), hole = solid(ball(0.01), glossy(INK, 0.6)), rim = solid(new THREE.TorusGeometry(0.056, 0.0065, 8, 28).rotateX(PI / 2), gold); slit.position.set(0, -0.026, 0.046); hole.position.set(0, -0.017, 0.052); bell.add(shell, slit, hole, rim);
    const bow = (s: number) => put(paint(ball(0.058, 0.04, 0.024), Y), [s * 0.056, 0, 0], [0, 0, s * 0.25]), parts = [paint(hoop(r + 0.016, 0.034), dots(B, WHITE, 0.05, 0.2)), ...aside(f, [front(f, bow(1), 0.004, 0.052), front(f, bow(-1), 0.004, 0.052), front(f, paint(ball(0.024), Y), 0.004, 0.064)], mid)];
    const holder = new THREE.Group(); holder.rotation.y = f.neck.swing * mid; bell.position.set(0, -0.058 * (0.5 + 0.5 * f.neck.hang), r + 0.075); bell.rotation.x = -f.neck.tilt * 0.85; holder.add(bell); return { felt: felt(parts, 0.014), extra: [holder], move: (t, e) => { bell.rotation.z = sin(t * 11) * 0.22 * e; } };
  },
  daisy() {
    const wide = 0.19, ring = drape(paint(hoop(wide, 0.028), (x, _y, z) => (sin(Math.atan2(x, z) * 16) > 0 ? G : '#5F9A6E')), 1).translate(0, 0.024, 0), at = (a: number, h: number, out = 0.012): [number, number, number] => [sin(a) * (wide + out), 0.045 - wide * wide + h, cos(a) * (wide + out)];
    const flower = (a: number) => [...round(7, (q) => [put(put(paint(ball(0.031, 0.015, 0.011, 10), WHITE), [cos(q) * 0.036, sin(q) * 0.036, 0], [0, 0, 0]).rotateZ(0), [0, 0, 0])]), paint(ball(0.023, 0.023, 0.017, 12), Y)].map((g) => put(g, at(a, 0.014), [-0.55 * cos(a), a, 0]));
    const leaf = (a: number) => put(paint(ball(0.04, 0.009, 0.019, 10), '#9CCB8B'), at(a, 0.012, 0.02), [0, a, 0.3]); return { felt: felt([ring, ...[-1.15, -0.55, 0, 0.55, 1.15].flatMap(flower), ...round(7, (_a, i) => [leaf(1.6 + i * 0.52)]), leaf(-0.28), leaf(0.28)], 0.013) };
  },
  glasses(f) {
    const e = f.eyes, r = e.r * 1.55 + 0.006, tube = 0.0125, out = e.r * 0.62 + 0.024, parts: THREE.BufferGeometry[] = []; const lens = (s: number) => [e.x * s + sin(e.yaw * s) * out * 0.25, e.y + 0.004, e.z + cos(e.yaw) * out] as [number, number, number];
    for (const s of [1, -1]) { parts.push(put(paint(new THREE.TorusGeometry(r, tube, 9, 32), R), lens(s), [0, e.yaw * s * 0.8, 0])); const [x, y, z] = lens(s), yaw = e.yaw * s * 0.8, hx = x + cos(yaw) * r * s, hz = z - sin(yaw * s) * r; parts.push(paint(rope([[hx, y + 0.004, hz], [hx + s * 0.03, y + 0.012, hz - 0.06], [hx + s * 0.035, y + 0.012, hz - 0.17]], 0.0105), G)); }
    const [x, y, z] = lens(1), yaw = e.yaw * 0.8, bx = x - cos(yaw) * r, bz = z + sin(yaw) * r; parts.push(paint(rope([[-bx, y + 0.012, bz], [-bx * 0.4, y + 0.03, bz + 0.012], [bx * 0.4, y + 0.03, bz + 0.012], [bx, y + 0.012, bz]], 0.0105), G)); return { felt: felt(parts, 0.007, 5) };
  },
  bandana(f) {
    const { r, hang } = f.neck, W = 1.05, deep = 0.2 * (0.45 + 0.55 * hang), nu = 28, nv = 12, flat = new THREE.PlaneGeometry(2, 1, nu, nv), sheet = (off: number) => { const g = flat.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = 0.5 - p.getY(i), a = u * W * (1 - v * 0.92), bulge = 0.03 * sin(v * PI) + off + v * 0.035; p.setXYZ(i, sin(a) * (r + bulge), 0.02 - v * deep, cos(a) * (r + bulge)); } g.computeVertexNormals(); return g; };
    const dye = (g: THREE.BufferGeometry) => { const d = dots(P, WHITE, 0.06, 0.25), p = g.attributes.position; return paint(g, (x, y, z) => { const v = (0.02 - y) / deep, a = Math.abs(Math.atan2(x, z)) / W; return a > 1 - v * 0.92 - 0.12 || v > 0.9 ? B : d(Math.atan2(x, z) * r, y, 0); }, p ? 1 : 1); }, back = sheet(0.02); back.index!.array.reverse(); back.computeVertexNormals();
    const sway = f.neck.tilt > 0.5 ? 1 : 0; return { felt: felt([paint(hoop(r + 0.008, 0.036), P), ...[dye(sheet(0.036)), dye(back)].map((g) => g.rotateY(f.neck.swing * sway)), ...[1, -1].map((s) => put(paint(ball(0.05, 0.02, 0.03), P), [s * 0.045, 0.005, -r - 0.02], [0, 0, s * 0.35]))], 0.014) };
  },
  beret() { return { felt: felt([put(paint(ball(0.255, 0.082, 0.24, 28), R), [0.045, 0.062, -0.01], [0, 0, -0.16]), put(paint(hoop(0.178, 0.028), P), [0, -0.004, 0]), put(paint(rope([[0, 0, 0], [0.004, 0.03, 0], [0.018, 0.052, 0]], 0.0125), R), [0.055, 0.135, -0.01])]) }; },
  frog() {
    const dome = paint(spin([[0.225, -0.05], [0.232, 0.02], [0.205, 0.11], [0.125, 0.17], [0, 0.185]]), (x, y, z) => (z > 0.1 && Math.abs(y - 0.018 - Math.abs(x) * 0.22) < 0.0085 && Math.abs(x) < 0.1 ? '#3F6E4E' : G)), eyes: THREE.BufferGeometry[] = [], extra: THREE.Object3D[] = [];
    for (const s of [1, -1]) { eyes.push(put(paint(ball(0.066, 0.066, 0.056), G), [s * 0.105, 0.175, 0.07]), put(paint(ball(0.044, 0.044, 0.026), WHITE, 0.5), [s * 0.105, 0.18, 0.108]), put(paint(ball(0.032, 0.02, 0.012), P), [s * 0.135, 0.055, 0.185], [0, s * 0.62, 0])); const pupil = solid(ball(0.021, 0.024, 0.012), glossy(INK, 0.15)), spark = solid(ball(0.007), new THREE.MeshBasicMaterial({ color: '#fff' })); pupil.position.set(s * 0.1, 0.182, 0.137); spark.position.set(s * 0.1 - 0.007, 0.192, 0.148); extra.push(pupil, spark); }
    return { felt: felt([dome, put(paint(hoop(0.228, 0.024), '#9CCB8B'), [0, -0.045, 0]), ...eyes]), extra };
  },
  wings() {
    const side = (s: number) => { const w = felt([put(paint(ball(0.115, 0.05, 0.022), B), [0.1, 0.055, 0], [0, 0, 0.6]), put(paint(ball(0.105, 0.043, 0.02), (x) => (x > 0.04 ? P : B)), [0.115, 0.005, 0.006], [0, 0, 0.15]), put(paint(ball(0.08, 0.036, 0.018), (x) => (x > 0.02 ? Y : P)), [0.095, -0.042, 0.012], [0, 0, -0.3]), paint(ball(0.04, 0.05, 0.026), B)]), hinge = new THREE.Group(); hinge.scale.x = s; w.group.scale.setScalar(1.95); w.group.rotation.z = 0.12; hinge.position.x = s * 0.1; hinge.add(w.group); return { ...w, hinge }; }, r = side(1), l = side(-1);
    return { felt: { group: new THREE.Group(), loosen: (k) => { r.loosen(k); l.loosen(k); }, layers: (n) => { r.layers(n); l.layers(n); } }, extra: [r.hinge, l.hinge], move: (t, e) => { const a = 0.12 + sin(t * (3 + e * 18)) * (0.1 + e * 0.3); r.group.rotation.y = a; l.group.rotation.y = a; } };
  },
  strawberry() {
    const prof: [number, number][] = [[0.212, -0.04], [0.226, 0.03], [0.205, 0.12], [0.135, 0.2], [0.05, 0.236], [0, 0.24]], seeds = [[0.028, 0.228, 9], [0.105, 0.212, 8], [0.17, 0.165, 6]].flatMap(([y, r, n], k) => round(n, (a) => { const q = a + k * 0.35; return [put(paint(ball(0.0095, 0.016, 0.007, 8), Y, 0.3), [sin(q) * (r + 0.012), y, cos(q) * (r + 0.012)], [-0.25 - k * 0.3, q, 0])]; }));
    const leaves = round(6, (a) => [put(drape(paint(ball(0.036, 0.01, 0.072, 12).translate(0, 0, 0.066), G), 4), [0, 0.248, 0], [0, a, 0])]); return { felt: felt([paint(spin(prof), R), put(paint(hoop(0.214, 0.026), WHITE), [0, -0.038, 0]), ...seeds, ...leaves, paint(rope([[0, 0.24, 0], [0.006, 0.285, 0], [0.028, 0.315, 0.004]], 0.013), G)]) };
  },
};
/** Builds one piece cut to a pet's measurements. */
export function makePiece(id: PieceId, f: Fit): Wearable {
  const m = MAKE[id](f), g = m.felt.group, slot = PIECE[id].slot; if (m.extra) g.add(...m.extra); g.name = id;
  if (id === 'bow') { const s = f.side; g.rotation.set(...s.turn); g.scale.setScalar(s.size); return { ...m.felt, move: m.move, bone: 'head', at: s.at }; }
  if (slot === 'head') { g.rotation.x = f.top.tilt; g.scale.setScalar(f.top.size); return { ...m.felt, move: m.move, bone: 'head', at: f.top.at }; }
  if (slot === 'neck') { g.rotation.x = f.neck.tilt; g.scale.z = f.neck.oval ?? 1; return { ...m.felt, move: m.move, bone: 'body', at: f.neck.at }; }
  if (slot === 'back') { g.rotation.x = f.back.tilt; g.scale.setScalar(f.back.size); return { ...m.felt, move: m.move, bone: 'body', at: f.back.at }; }
  return { ...m.felt, move: m.move, bone: 'head', at: [0, 0, 0] };
}
