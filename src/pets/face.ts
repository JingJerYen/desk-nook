// Eyes, nose, mouth and small details that ride on the head bone.
import * as THREE from 'three';
import type { PetMeta } from './format';
import type { Species } from './species';

export type EyeMode = 'open' | 'happy' | 'closed';
const ball = (rx: number, ry: number, rz: number) => new THREE.SphereGeometry(1, 24, 18).scale(rx, ry, rz);
const line = (p: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...(v as [number, number, number])))), 14, r, 6);
/** A soft triangle, wide side up. */
const taper = (g: THREE.BufferGeometry, h: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + (p.getY(i) / h) * 0.42)); g.computeVertexNormals(); return g; };
const gloss = (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1 });
const matte = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });

export class Face {
  readonly group = new THREE.Group();
  private sets: Record<EyeMode, THREE.Object3D[]> = { open: [], happy: [], closed: [] };
  private openEyes: THREE.Object3D[] = [];
  private openMouth = new THREE.Group();
  private mode: EyeMode = 'open';

  constructor(meta: PetMeta, species: Species) {
    const ink = gloss('#2a1c22'), white = new THREE.MeshBasicMaterial({ color: '#fff' }), g = this.group, { eyes: e, mouth } = meta;
    for (const s of [1, -1]) {
      const eye = new THREE.Group(); eye.position.set(e.x * s, e.y, e.z + 0.004); eye.rotation.y = s * e.yaw; g.add(eye);
      const open = new THREE.Group(); open.add(new THREE.Mesh(ball(e.r, e.r * 1.12, e.r * 0.62), e.iris ? gloss(e.iris) : ink));
      if (e.iris) { const pupil = new THREE.Mesh(ball(e.r * 0.62, e.r * 0.7, e.r * 0.4), ink); pupil.position.z = e.r * 0.27; open.add(pupil); }
      const big = new THREE.Mesh(ball(e.r * 0.3, e.r * 0.3, e.r * 0.15), white), small = new THREE.Mesh(ball(e.r * 0.14, e.r * 0.14, e.r * 0.07), white);
      big.position.set(-e.r * 0.3, e.r * 0.42, e.r * 0.5); small.position.set(e.r * 0.34, -e.r * 0.32, e.r * 0.54); open.add(big, small);
      eye.add(open); this.sets.open.push(open); this.openEyes.push(open);
      if (e.sleepy) {
        const lid = new THREE.Mesh(new THREE.SphereGeometry(e.r * 1.16, 24, 14, 0, Math.PI * 2, 0, 1.12).scale(1, 1.12, 0.75), matte('#a87547'));
        (lid.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; lid.rotation.x = -0.12; eye.add(lid); this.sets.open.push(lid);
      }
      for (const [mode, up] of [['happy', 1], ['closed', -1]] as const) {
        const r = e.r * 1.05, arc = new THREE.Mesh(line([[-r, -up * r * 0.35, 0.012], [-r * 0.5, up * r * 0.35, 0.034], [0, up * r * 0.55, 0.04], [r * 0.5, up * r * 0.35, 0.034], [r, -up * r * 0.35, 0.012]], 0.0095), ink);
        eye.add(arc); this.sets[mode].push(arc);
      }
    }
    if (meta.nose) {
      const n = meta.nose, m = new THREE.Mesh(n.wedge ? taper(ball(...n.r), n.r[1]) : ball(...n.r), gloss(n.col)); m.position.set(0, n.y, n.z + 0.004); g.add(m);
      if (n.r[0] > 0.04) { const h = new THREE.Mesh(ball(n.r[0] * 0.28, n.r[1] * 0.16, 0.006), new THREE.MeshBasicMaterial({ color: '#b9b4b8' })); h.position.set(-n.r[0] * 0.25, n.y + n.r[1] * 0.45, n.z + n.r[2] * 0.9); g.add(h); }
    }
    if (meta.nostril) for (const s of [1, -1]) { const m = new THREE.Mesh(ball(0.015, 0.012, 0.01), gloss('#24150f')); m.position.set(meta.nostril[0] * s, meta.nostril[1], meta.nostril[2]); g.add(m); }
    if (meta.brow) for (const s of [1, -1]) { const b = meta.brow, m = new THREE.Mesh(ball(0.026, 0.014, 0.014), matte(b.col)); m.position.set(b.x * s, b.y, b.z + 0.012); m.rotation.z = -0.2 * s; g.add(m); }
    if (meta.whiskers) for (const s of [1, -1]) meta.whiskers.forEach(([x, y, z], q) => g.add(new THREE.Mesh(line([[s * x, y, z], [s * 0.33, y + 0.008 - q * 0.02, 0.3], [s * 0.45, y + 0.01 - q * 0.045, 0.24]], 0.0036), matte('#fffaf2'))));
    for (const p of mouth.smile) g.add(new THREE.Mesh(line(p, 0.0065), gloss('#4a2b2b')));
    const k = mouth.w * 0.8, hole = new THREE.Mesh(ball(k, k * 0.9, 0.02), gloss('#7a2d33')), tongue = new THREE.Mesh(ball(k * 0.66, k * 0.5, 0.018), matte('#f28a8a'));
    hole.rotation.x = tongue.rotation.x = 0.25; tongue.position.set(0, -k * 0.35, 0.008); if (mouth.smile.length) this.openMouth.add(hole, tongue); this.openMouth.position.set(0, mouth.y - 0.014, mouth.z - 0.002); g.add(this.openMouth);
    this.restingMouth = species === 'dog' ? 1 : 0; this.setEyes('open'); this.setMouth(0);
  }
  private restingMouth: number;

  setEyes(mode: EyeMode): void { this.mode = mode; for (const [k, list] of Object.entries(this.sets)) for (const o of list) o.visible = k === mode; }
  /** 0 = fully open, 1 = shut. Only matters while the eyes are in their open shape. */
  setBlink(shut: number): void { if (this.mode === 'open') for (const o of this.openEyes) o.scale.y = Math.max(0.08, 1 - shut); }
  setMouth(open: number): void { const v = Math.max(open, this.restingMouth); this.openMouth.visible = v > 0.05; this.openMouth.scale.set(0.7 + 0.3 * v, Math.max(0.05, v), 1); }
}
