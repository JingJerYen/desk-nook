// Props for the signature tricks: things to push, a mug, a pencil pot, hay, and see-through stand-ins for real objects.
import * as THREE from 'three';
import { feltMesh } from '../pets/fur';
export const mat = (color: string, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });
export function add(g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
export function discard(o: THREE.Object3D): void { o.removeFromParent(); o.traverse((c) => { if (c instanceof THREE.Mesh) { c.geometry.dispose(); for (const m of [c.material].flat()) m.dispose(); } }); }
const lathe = (p: number[][], n = 40) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);

/** Small things a cat cannot leave alone. All stand on their base at y = 0. */
export const PUSHABLE: { name: string; make: () => THREE.Group }[] = [
  { name: '線軸', make: () => { const g = new THREE.Group(), wood = mat('#d9a76a', 0.6); add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.03, 28), wood, 0, 0.015); add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.03, 28), wood, 0, 0.225); add(g, new THREE.CylinderGeometry(0.04, 0.04, 0.02, 14), mat('#7a4e2b'), 0, 0.232); for (let i = 0; i < 9; i++) add(g, new THREE.TorusGeometry(0.088, 0.013, 8, 26).rotateX(Math.PI / 2), mat(i % 2 ? '#e2574c' : '#d24a40', 0.9), 0, 0.045 + i * 0.019); return g; } },
  { name: '橡皮擦', make: () => { const g = new THREE.Group(); add(g, new THREE.CapsuleGeometry(0.075, 0.13, 6, 16).rotateZ(Math.PI / 2).scale(1, 0.8, 1), mat('#fbf7ee', 0.9), 0, 0.062); add(g, new THREE.CylinderGeometry(0.081, 0.081, 0.13, 24).rotateZ(Math.PI / 2).scale(1, 0.8, 1), mat('#5b8fd0', 0.8), -0.035, 0.063); g.scale.setScalar(1.25); return g; } },
  { name: '小杯子', make: () => { const g = new THREE.Group(); add(g, lathe([[0, 0], [0.075, 0], [0.085, 0.01], [0.115, 0.17], [0.103, 0.17], [0.075, 0.025], [0, 0.02]]), mat('#79b8a4', 0.35)); add(g, new THREE.TorusGeometry(0.05, 0.014, 10, 22), mat('#79b8a4', 0.35), 0.135, 0.095); add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.01, 28), mat('#f6e7c8', 0.4), 0, 0.14); return g; } },
];
export function mug(r = 0.34, h = 0.72, color = '#3f78ad'): THREE.Group {
  const g = new THREE.Group(), m = mat(color, 0.28), t = r * 0.1; add(g, lathe([[0, 0], [r * 0.88, 0], [r * 0.97, h * 0.04], [r, h * 0.99], [r - t * 0.4, h], [r - t, h * 0.985], [r * 0.88, h * 0.14], [0, h * 0.13]], 52), m);
  const ear = add(g, new THREE.TorusGeometry(h * 0.24, r * 0.12, 12, 30), m, r * 1.22, h * 0.52); ear.scale.x = 0.85; return g;
}
export function pencilPot(r = 0.24, h = 0.62): THREE.Group {
  const g = new THREE.Group(), t = 0.022; add(g, lathe([[0, 0], [r * 0.97, 0], [r, 0.02], [r, h - 0.01], [r - t / 2, h], [r - t, h - 0.01], [r - t, 0.04], [0, 0.04]], 44), mat('#f4efe4', 0.4));
  const stick = (c: string, a: number, lean: number, len: number, tip?: string) => { const s = new THREE.Group(); add(s, new THREE.CylinderGeometry(0.032, 0.032, len, 8), mat(c, 0.5), 0, len / 2); if (tip) add(s, new THREE.ConeGeometry(0.032, 0.1, 8), mat(tip, 0.8), 0, len + 0.05); s.position.set(Math.cos(a) * r * 0.35, 0.05, Math.sin(a) * r * 0.35); s.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean); g.add(s); };
  stick('#f2b632', 2.6, 0.12, h * 1.42, '#e9cda5'); stick('#2f3a3a', 0.4, 0.06, h * 1.55); stick('#4d86b8', -1.2, 0.13, h * 1.36); return g;
}
/** Draws nothing but blocks what is behind it, so a pet can sit inside a real mug. Only outer faces count: you can still see into the mouth. */
export function ghostCup(r: number, h: number): THREE.Mesh { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ colorWrite: false })); m.renderOrder = -5; return m; }
/** The desk as something solid, ending at a line: what drops off the far side disappears behind it. */
export function ghostDesk(): THREE.Mesh { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2).translate(0, -0.012, -7), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.renderOrder = -5; return m; }
export function water(r: number): THREE.Mesh { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8fd0cf', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.86 })); m.receiveShadow = true; return m; }
/** A little felt pond to aim for: water, a rim, and a pale ring that marks the middle. */
export function pond(r: number): THREE.Group {
  const g = new THREE.Group(), flat = (geo: THREE.BufferGeometry, color: string, y: number) => { const m = feltMesh(geo, color, 0.018, 6); m.position.y = y; m.traverse((o) => { o.castShadow = false; }); g.add(m); };
  flat(new THREE.CylinderGeometry(r, r, 0.012, 48), '#A9D3EA', 0.006); flat(new THREE.TorusGeometry(r, 0.03, 8, 60).rotateX(-Math.PI / 2).scale(1, 0.7, 1), '#6FA8DC', 0.014); flat(new THREE.TorusGeometry(r * 0.3, 0.014, 8, 40).rotateX(-Math.PI / 2).scale(1, 0.6, 1), '#FFF6E8', 0.016); return g;
}
export function hay(): THREE.Group {
  const g = new THREE.Group(); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.018 * Math.sqrt(i), s = add(g, new THREE.CylinderGeometry(0.006, 0.008, 0.34 + (i % 5) * 0.03, 5).rotateZ(Math.PI / 2), mat(['#b7c46a', '#9aa84f', '#d2c878'][i % 3], 0.9), Math.cos(a) * r, 0.02 + (i % 6) * 0.014, Math.sin(a) * r); s.rotation.set(0, a * 0.35, (i % 7) * 0.05 - 0.15); } return g;
}
/** Felt outline shown while the player lines up a real mug: a ring on the desk, a ring at the rim, a see-through wall. */
export function cupGuide(): { group: THREE.Group; fit(r: number, h: number): void } {
  const group = new THREE.Group(), ring = () => feltMesh(new THREE.TorusGeometry(1, 0.05, 8, 60).rotateX(-Math.PI / 2), '#f2b632', 0.03, 6), low = ring(), rim = ring(), wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#f2b632', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  group.add(low, rim, wall); overlay(group); return { group, fit(r, h) { low.scale.set(r, 0.5, r); rim.scale.set(r, 0.5, r); rim.position.y = h; wall.scale.set(r, h, r); } };
}
/** Draw on top of everything, so the pet never hides what is being lined up. */
function overlay(o: THREE.Object3D): void { o.traverse((c) => { if (c instanceof THREE.Mesh) { c.renderOrder = 10; c.castShadow = false; for (const m of [c.material].flat()) m.depthTest = false; } }); }
export function edgeGuide(): THREE.Object3D { const g = new THREE.Group(), m = mat('#f2b632', 0.9); for (let i = -7; i <= 7; i++) add(g, new THREE.CapsuleGeometry(0.022, 0.12, 4, 10).rotateZ(Math.PI / 2), m, i * 0.22, 0.012); overlay(g); return g; }
