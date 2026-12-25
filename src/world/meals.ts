// What each pet eats: its own dish, food you can tell apart at a glance, and what is left when it has finished.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ball, drape, felt, hoop, INK, paint, put, rope, WHITE, type Dye } from '../pets/felt';
import type { Species } from '../pets/species';
import { add, mat } from './toys';
/** `bites` vanish one after another, first to last; everything else in the group stays until the dish is cleared. The front faces +z. */
export interface Meal { group: THREE.Group; bites: THREE.Object3D[]; crumb: string }
type V3 = [number, number, number];
const { PI, sin, cos, abs, hypot, min, max } = Math, FUR = 0.011, LAYERS = 6;
const lathe = (p: [number, number][]) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 40);
const piece = (...parts: THREE.BufferGeometry[]): THREE.Group => felt(parts, FUR, LAYERS).group;
const at = (o: THREE.Object3D, p: V3, turn: V3 = [0, 0, 0]): THREE.Object3D => { o.position.set(...p); o.rotation.set(...turn); return o; };
/** Something long and round, cut across into slices along +y. The cut faces show a paler inside. */
function slices(length: number, radius: (u: number) => number, n: number, skin: Dye, inside: string): THREE.BufferGeometry[] {
  return Array.from({ length: n }, (_, i) => {
    const a = i / n, b = (i + 1) / n, p: [number, number][] = [[0.0001, a * length], [radius(a) * 0.86, a * length]]; for (let k = 0; k <= 6; k++) { const u = a + ((b - a) * k) / 6; p.push([radius(u), u * length]); } p.push([radius(b) * 0.86, b * length], [0.0001, b * length]);
    return paint(lathe(p), (x, y, z) => (hypot(x, z) < radius(y / length) * 0.9 ? inside : typeof skin === 'string' ? skin : skin(x, y, z)));
  });
}

/** Three plump little fish. Only the bones stay on the plate. */
function fish(g: THREE.Group): THREE.Object3D[] {
  const plate = add(g, lathe([[0, 0], [0.17, 0], [0.2, 0.012], [0.255, 0.05], [0.243, 0.056], [0.18, 0.024], [0, 0.02]]), mat('#8FBBE0', 0.3)); plate.scale.set(1.32, 1, 1.05);
  const spine = piece(paint(put(new THREE.CapsuleGeometry(0.01, 0.2, 4, 8), [0, 0, 0], [0, 0, PI / 2]), WHITE), ...[-0.06, -0.02, 0.02, 0.06].map((x) => paint(put(new THREE.CapsuleGeometry(0.008, 0.085 - abs(x) * 0.4, 4, 8), [x, 0, 0], [PI / 2, 0, 0.25]), WHITE)), paint(put(ball(0.042, 0.016, 0.038), [0.13, 0, 0]), WHITE), paint(put(ball(0.009), [0.138, 0.016, 0]), INK, 0), ...[-1, 1].map((s) => paint(put(ball(0.032, 0.01, 0.014), [-0.125, 0, s * 0.018], [0, s * 0.7, 0]), WHITE))); g.add(at(spine, [-0.03, 0.04, 0.01], [0, 0.15, 0]));
  const one = (back: string, p: V3, turn: number) => { // lying on its side: back away from you, belly and eye towards you
    const o = piece(paint(ball(0.142, 0.04, 0.064, 28), (_x, _y, z) => (z > 0.016 ? '#F8EEDA' : back), 0.7), ...[-1, 1].map((s) => paint(put(ball(0.05, 0.014, 0.024), [-0.172, 0.004, s * 0.032], [0, s * 0.8, 0]), back, 0.6)), paint(put(ball(0.034, 0.01, 0.014), [-0.02, 0.04, 0.006], [0, 0.35, 0.1]), '#557796', 0.4), paint(put(ball(0.0155), [0.096, 0.03, 0.002]), INK, 0), paint(put(ball(0.0045), [0.099, 0.044, -0.004]), WHITE, 0), paint(put(ball(0.014, 0.005, 0.01), [0.074, 0.032, 0.028]), '#F2A09A', 0));
    g.add(at(o, p, [0.12, turn, 0])); return o;
  };
  const low = [one('#7899BA', [-0.03, 0.07, -0.1], 0.1), one('#8FB0CC', [0.02, 0.07, 0.09], -0.06)]; return [one('#678BAF', [0, 0.142, 0.005], -0.5), ...low];
}
/** The kind of meat on a bone that only exists in comics. */
function meat(g: THREE.Group): THREE.Object3D[] {
  add(g, lathe([[0, 0], [0.2, 0], [0.225, 0.015], [0.205, 0.12], [0.19, 0.13], [0.175, 0.12], [0.165, 0.045], [0, 0.04]]), mat('#D9534A', 0.3)); const badge = mat(WHITE, 0.5), mark = new THREE.Group(); add(mark, new THREE.CapsuleGeometry(0.012, 0.06, 4, 10).rotateZ(PI / 2), badge); for (const s of [-1, 1]) for (const k of [-1, 1]) add(mark, new THREE.SphereGeometry(0.016, 12, 9), badge, s * 0.038, k * 0.011); mark.scale.z = 0.5; g.add(at(mark, [0, 0.066, 0.216], [-0.17, 0, 0]));
  const lie = at(new THREE.Group(), [0, 0.205, 0], [0, 0.22, 0.1]); g.add(lie); lie.add(piece(paint(put(new THREE.CapsuleGeometry(0.026, 0.5, 6, 12), [0, 0, 0], [0, 0, PI / 2]), WHITE), ...[-1, 1].flatMap((s) => [-1, 1].map((k) => paint(put(ball(0.043), [s * 0.285, k * 0.032, 0]), WHITE)))));
  return slices(0.36, (u) => 0.028 + 0.112 * Math.max(0, 1 - abs(2 * u - 1) ** 2.6) ** 0.55, 5, (x, y) => (sin(y * 55 + x * 12) > 0.55 ? '#8E4526' : '#B5613A'), '#EDA07C').map((s) => { const o = piece(s.rotateZ(PI / 2).translate(0.18, 0, 0)); lie.add(o); return o; });
}
/** A pot of eucalyptus, stripped from the top until only twigs are left. */
function leaves(g: THREE.Group): THREE.Object3D[] {
  add(g, lathe([[0, 0], [0.1, 0], [0.13, 0.13], [0.15, 0.135], [0.15, 0.17], [0.13, 0.175], [0.118, 0.13], [0, 0.125]]), mat('#D98C63', 0.75)); const twigs: THREE.BufferGeometry[] = [], pairs: { h: number; o: THREE.Object3D }[] = [], GREEN = ['#8FC2A2', '#73A98A', '#A6CDAB'];
  [[-0.15, 0.02, 0.4], [0.03, 0.07, 0.48], [0.17, -0.02, 0.38], [0.02, -0.12, 0.43]].forEach(([x, z, h], i) => {
    const way = new THREE.CatmullRomCurve3([new THREE.Vector3(x * 0.2, 0.12, z * 0.2), new THREE.Vector3(x * 0.6, 0.12 + (h - 0.12) * 0.55, z * 0.6), new THREE.Vector3(x, h, z)]); twigs.push(paint(rope(way.points.map((p) => p.toArray() as V3), 0.009), '#9A7350', 0.4));
    [0.38, 0.62, 0.84, 1].forEach((u, k) => { const p = way.getPoint(u), turn = i * 1.3 + k * 1.57, tip = k === 3, col = GREEN[(i + k) % 3]; const o = piece(...(tip ? [0, 2.1, 4.2] : [0, PI]).map((a) => paint(ball(tip ? 0.05 : 0.066, 0.011, tip ? 0.021 : 0.034, 14).translate(tip ? 0.045 : 0.064, 0, 0), (_x, _y, z) => (abs(z) < 0.004 ? '#CFE5CC' : tip ? '#C4D9A4' : col)).rotateZ(tip ? 0.7 : 0.22).rotateY(turn + a))); g.add(at(o, p.toArray() as V3)); pairs.push({ h: p.y, o }); });
  });
  g.add(piece(...twigs)); return pairs.sort((a, b) => b.h - a.h).map((p) => p.o);
}
/** Two slices of watermelon on a board; the rinds stay. */
function melon(g: THREE.Group): THREE.Object3D[] {
  add(g, new RoundedBoxGeometry(0.62, 0.03, 0.38, 3, 0.014), mat('#C98F57', 0.7), 0, 0.015); const R = 0.225, r = 0.178, bites: THREE.Object3D[] = [], cut = (s: THREE.Shape, deep: number) => new THREE.ExtrudeGeometry(s, { depth: deep, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -deep / 2);
  for (const [x, z, lean, turn] of [[-0.07, 0.075, -0.3, 0.16], [0.08, -0.07, -0.22, -0.2]]) {
    const slice = at(new THREE.Group(), [x, 0.035 + R * cos(lean), z], [lean, turn, 0]), rim = new THREE.Shape(); g.add(slice); rim.absarc(0, 0, R, PI, 2 * PI, false); rim.absarc(0, 0, r + 0.004, 2 * PI, PI, true); slice.add(piece(paint(cut(rim, 0.066), (px, py) => (hypot(px, py) < r + 0.02 ? '#F3F6D8' : sin(Math.atan2(py, px) * 26) > 0.2 ? '#3F8A50' : '#6DB36F'))));
    for (let i = 0; i < 4; i++) { const a = PI + (i * PI) / 4, wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.lineTo(cos(a) * (r - 0.006), sin(a) * (r - 0.006)); wedge.absarc(0, 0, r - 0.006, a, a + PI / 4, false); const seeds = [[0.3, 0.12], [0.7, 0.085], [0.62, 0.145]].flatMap(([k, d]) => [-1, 1].map((s) => paint(put(ball(0.007, 0.012, 0.005, 8), [cos(a + (k * PI) / 4) * d, sin(a + (k * PI) / 4) * d, s * 0.046], [0, 0, a + (k * PI) / 4 + PI / 2]), INK, 0))); const o = piece(paint(cut(wedge, 0.056), '#F0605A'), ...seeds); slice.add(o); bites.push(o); }
  }
  return bites;
}
/** A basket of carrots with a leaf of lettuce. The green tops are for later. */
function carrots(g: THREE.Group): THREE.Object3D[] {
  const wide = new THREE.Group(); wide.scale.x = 1.22; g.add(wide); wide.add(piece(paint(put(ball(0.19, 0.02, 0.19), [0, 0.02, 0]), '#B98247'), ...[[0.186, 0.03], [0.202, 0.068], [0.214, 0.106]].map(([r, y], i) => paint(put(hoop(r, 0.024), [0, y, 0]), (x, _y, z) => (sin(Math.atan2(x, z) * 22 + i * PI) > 0 ? '#E0B26E' : '#C08A4A')))));
  const leaf = piece(paint(drape(ball(0.15, 0.014, 0.105, 30), 2.2), (x, _y, z) => (abs(z) < 0.008 ? '#EAF4C8' : hypot(x / 0.15, z / 0.105) > 0.72 ? '#7DBB63' : '#A8D47F'))), bites: THREE.Object3D[] = []; g.add(at(leaf, [0.13, 0.225, -0.1], [0.85, -0.25, 0.35]));
  for (const [x, z, turn, tilt] of [[0.01, 0.075, 0.2, 0.16], [0.03, -0.015, -0.24, 0.28]]) {
    const o = at(new THREE.Group(), [x, 0.16 + tilt * 0.12, z], [0, turn, tilt]), L = 0.34; g.add(o); o.add(piece(...[-0.5, 0, 0.5].map((a, i) => paint(rope([[-L / 2, 0, 0], [-L / 2 - 0.06, 0.012 + 0.015 * (i % 2), a * 0.05], [-L / 2 - 0.14, 0.045, a * 0.16]], 0.011), i % 2 ? '#8CC46F' : '#6BAA58'))));
    for (const s of slices(L, (u) => 0.01 + 0.058 * (1 - u) ** 0.8 * Math.min(1, 0.6 + u * 5), 4, (_x, y) => (abs(sin(y * 48)) < 0.16 ? '#D9701F' : '#F28C35'), '#FFC98A').reverse()) { const b = piece(s.rotateZ(-PI / 2).translate(-L / 2, 0, 0)); o.add(b); bites.push(b); }
  }
  return [...bites, leaf];
}
/** Two roast sweet potatoes on brown paper, the front one half peeled. The paper stays. */
function sweet(g: THREE.Group): THREE.Object3D[] {
  const paper = new THREE.PlaneGeometry(0.62, 0.44, 14, 10).rotateX(-PI / 2), p = paper.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.008 + 0.6 * max(0, hypot(x / 0.31, z / 0.22) - 0.8) ** 2 * 0.22 + 0.006 * sin(x * 31 + z * 17)); } paper.computeVertexNormals(); const sheet = add(g, paper, mat('#D8B383', 0.95)); (sheet.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; (sheet.material as THREE.MeshStandardMaterial).flatShading = true;
  const L = 0.4, round = (u: number) => 0.016 + 0.086 * sin(PI * min(1, u * 0.96 + 0.04)) ** 0.62, skin = (y: number, x: number) => (sin(y * 90 + sin(x * 40) * 2) > 0.86 ? '#6E3540' : '#96505A'), bites: THREE.Object3D[] = [];
  for (const [peeled, x, z, turn] of [[1, -0.01, 0.075, 0.14], [0, 0.03, -0.095, -0.2]]) {
    const o = at(new THREE.Group(), [x, 0.098, z], [0, turn, 0]); g.add(o);
    for (const s of slices(L, round, 4, (px, py, pz) => (peeled && pz * 0.62 - px * 0.78 > 0.052 + 0.014 * sin(py * 70 + pz * 60) && py > 0.06 && py < 0.33 ? '#F6B53C' : skin(py, px)), '#F9C453')) { const b = piece(s.rotateZ(-PI / 2).translate(-L / 2, 0, 0)); o.add(b); bites.push(b); }
  }
  return [...bites.slice(4), ...bites.slice(0, 4)];
}
/** An open pod with a row of round peas, and a few that rolled out. The pod is left lying there. */
function peas(g: THREE.Group): THREE.Object3D[] {
  add(g, lathe([[0, 0], [0.2, 0], [0.235, 0.012], [0.262, 0.036], [0.25, 0.042], [0.2, 0.022], [0, 0.018]]), mat('#F7EBD3', 0.35)).scale.x = 1.12;
  const pod = at(new THREE.Group(), [0, 0.03, -0.035], [0, 0.12, 0]); g.add(pod); const half = (s: number) => { const b = ball(0.25, 0.062, 0.072, 26), q = b.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i), y = q.getY(i); q.setZ(i, s * abs(z) + s * 0.012); if (y > 0) q.setY(i, y * 0.25); q.setY(i, q.getY(i) + abs(z) * 0.75); } b.computeVertexNormals(); return paint(b, (_x, y) => (y > 0.045 ? '#B9DE85' : '#7DBB55'), 0.7); };
  pod.add(at(piece(half(1), half(-1), paint(rope([[-0.24, 0.02, 0], [-0.29, 0.035, 0.01], [-0.32, 0.06, 0.03]], 0.011), '#5F9E45'), ...[0, 2.1, 4.2].map((a) => paint(put(ball(0.03, 0.008, 0.013), [-0.245 + 0.018 * cos(a), 0.03, 0.022 * sin(a)], [0, a, 0]), '#6BAA58'))), [0, 0.035, 0]));
  const pea = (r: number, x: number, y: number, z: number, col: string) => { const o = at(piece(paint(ball(r, r, r, 18), col), paint(put(ball(r * 0.12), [r * 0.45, r * 0.75, r * 0.45]), '#DDF0B4', 0.4)), [x, y, z]); g.add(o); return o; };
  const row = [-0.15, -0.078, 0, 0.078, 0.15].map((x, i) => pea(0.044 - abs(x) * 0.05, x, 0.108, -0.035 - x * 0.12, i % 2 ? '#8CCB5A' : '#9BD768')), loose = [[-0.1, 0.1], [0.045, 0.125], [0.15, 0.085]].map(([x, z]) => pea(0.037, x, 0.052, z, '#93D060')); return [...loose, ...row];
}
const MENU: Record<Species, [(g: THREE.Group) => THREE.Object3D[], string]> = { cat: [fish, '#8AA9C4'], dog: [meat, '#B5613A'], koala: [leaves, '#8FC2A2'], capybara: [melon, '#F0605A'], guinea: [carrots, '#F28C35'], bear: [sweet, '#F6B53C'], duck: [peas, '#93D060'] };
export function meal(s: Species): Meal { const group = new THREE.Group(), [make, crumb] = MENU[s]; return { group, bites: make(group), crumb }; }
/** `k` runs from 0, untouched, to 1, finished. Each bite goes quickly, so the food visibly gets less with every munch. */
export function nibble(m: Meal, k: number): void { m.bites.forEach((b, i) => { const left = Math.min(1, Math.max(0, (i + 1 - k * m.bites.length) * 3)); b.visible = left > 0; b.scale.setScalar(Math.max(0.01, left)); }); }
