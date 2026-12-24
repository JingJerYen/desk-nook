// Things each pet has of its own: collar, yuzu, eucalyptus. Felt pieces the player makes live in wearables.ts.
import * as THREE from 'three';
import type { Slot } from '../core/pieces';
import type { BoneRig } from './rig';
import type { Species } from './species';
const felt = (color: string, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };

export function leaf(len: number, color: string): THREE.Mesh { return mesh(new THREE.SphereGeometry(1, 18, 10).scale(len / 2, 0.008, len * 0.22).translate(len / 2, 0, 0), felt(color)); }
export function yuzu(): THREE.Group {
  const g = new THREE.Group(), fruit = mesh(new THREE.SphereGeometry(0.085, 28, 20).scale(1, 0.88, 1), felt('#ffc02e', 0.55)), stem = mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.03, 8), felt('#5d7a35')), l = leaf(0.11, '#5fa046');
  stem.position.y = 0.075; l.position.set(0.012, 0.08, 0); l.rotation.set(0, 0.5, 0.25); g.add(fruit, stem, l); return g;
}
export function sprig(): THREE.Group {
  const g = new THREE.Group(), curve = new THREE.CatmullRomCurve3([[-0.02, -0.1, 0], [0, 0.08, 0.01], [0.02, 0.26, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  g.add(mesh(new THREE.TubeGeometry(curve, 12, 0.011, 7), felt('#7a6a45')));
  [[0, 0.26, 1.4], [0, 0.2, 0.5], [0, 0.2, 2.6], [0, 0.11, 0.3], [-0.01, 0.1, 2.85]].forEach(([x, y, a], i) => { const w = new THREE.Group(), l = leaf(0.17, i % 2 ? '#79a98a' : '#8fbf9c'); l.rotation.x = 1.2; w.position.set(x, y, 0); w.rotation.z = a; w.add(l); g.add(w); });
  return g;
}
/** `held` is what it carries in its arms; `own` makes way for a felt piece in the same place. */
export function dress(species: Species, rig: BoneRig): { held: THREE.Object3D | null; own: Partial<Record<Slot, THREE.Object3D[]>> } {
  if (species === 'dog') {
    const ring = mesh(new THREE.TorusGeometry(0.236, 0.026, 10, 40), felt('#2f7fd1')), tag = mesh(new THREE.SphereGeometry(0.042, 18, 14).scale(1, 1, 0.5), felt('#ffcf4a', 0.3));
    ring.rotation.x = Math.PI / 2 - 0.12; rig.attach('body', ring, 0, 0.37, -0.02); rig.attach('body', tag, 0, 0.315, 0.25); return { held: null, own: { neck: [ring, tag] } };
  }
  if (species === 'capybara') { const y = yuzu(); rig.attach('head', y, 0, 0.905, 0.02); return { held: null, own: { head: [y] } }; }
  if (species === 'koala') { const s = sprig(); s.scale.setScalar(0.82); s.rotation.set(0.1, 0, -0.75); rig.attach('armL', s, -0.03, 0.2, 0.325); return { held: s, own: {} }; }
  return { held: null, own: {} };
}
