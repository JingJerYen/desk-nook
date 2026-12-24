// Models for the things on the desk: wool ball, food bowl, landing ring, rug, and the camera-free desk.
import * as THREE from 'three';
import { INFO, type Species } from '../pets/species';
import { feltMesh } from '../pets/fur';
import { T } from '../tuning';

const mat = (color: string, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });
function add(g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }

export function yarnBall(): THREE.Group {
  const g = new THREE.Group(), r = T.BALL_RADIUS; add(g, new THREE.SphereGeometry(r * 0.93, 24, 18), mat('#6f8fd0', 0.95));
  for (let i = 0; i < 9; i++) { const t = add(g, new THREE.TorusGeometry(r * 0.9, r * 0.11, 6, 30), mat(i % 3 ? '#7c9bdc' : '#9db6ea', 0.95)); t.rotation.set(i * 0.7, i * 1.1, i * 0.4); }
  return g;
}
export function bowl(species: Species): { group: THREE.Group; food: THREE.Object3D[] } {
  const g = new THREE.Group(), profile = [[0, 0], [0.17, 0], [0.2, 0.03], [0.235, 0.12], [0.215, 0.13], [0.18, 0.055], [0, 0.045]].map(([x, y]) => new THREE.Vector2(x, y));
  add(g, new THREE.LatheGeometry(profile, 36), mat('#f3afa6', 0.35)); const food: THREE.Object3D[] = [], cols = INFO[species].foodCol;
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, r = 0.045 * Math.sqrt(i), y = 0.1 + (i % 3) * 0.012, m = mat(cols[i % cols.length], 0.8); let p: THREE.Mesh;
    if (species === 'cat') p = add(g, new THREE.SphereGeometry(1, 12, 8).scale(0.07, 0.014, 0.022), m, Math.cos(a) * r, y, Math.sin(a) * r);
    else if (species === 'dog') p = add(g, new THREE.CylinderGeometry(0.045, 0.045, 0.028, 16), m, Math.cos(a) * r, y, Math.sin(a) * r);
    else if (species === 'capybara') p = add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.03, 3), m, Math.cos(a) * r, y, Math.sin(a) * r);
    else if (species === 'koala') p = add(g, new THREE.SphereGeometry(1, 12, 8).scale(0.085, 0.006, 0.032), m, Math.cos(a) * r, y, Math.sin(a) * r);
    else p = add(g, new THREE.CylinderGeometry(0.007, 0.007, 0.26, 5).rotateZ(Math.PI / 2), m, Math.cos(a) * r * 0.5, y, Math.sin(a) * r * 0.5);
    p.rotation.y = a * 1.7; food.push(p);
  }
  return { group: g, food };
}
/** Felt ring that hugs the real desk while the player chooses a spot. */
export function landingRing(): THREE.Group {
  const g = new THREE.Group(), glow = new THREE.Mesh(new THREE.CircleGeometry(0.56, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f2b632', transparent: true, opacity: 0.28, depthWrite: false }));
  glow.position.y = 0.002; g.add(glow, feltMesh(new THREE.TorusGeometry(0.6, 0.045, 10, 56).rotateX(-Math.PI / 2), '#f2b632', 0.03, 8)); return g;
}
export function shadowCatcher(): THREE.Mesh { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#2b2118', opacity: 0.32 })); m.receiveShadow = true; return m; }

export function nookSet(): THREE.Group {
  const g = new THREE.Group(), rug = feltMesh(new THREE.CylinderGeometry(0.58, 0.61, 0.07, 64, 3), '#efb12f', 0.04, 12), trim = feltMesh(new THREE.TorusGeometry(0.585, 0.042, 10, 72).rotateX(-Math.PI / 2), '#f7d070', 0.045, 10);
  rug.position.y = -0.06; trim.position.y = -0.035; g.add(rug, trim); return g;
}
function woodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!; x.fillStyle = '#e2bd8f'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) { const y = Math.random() * 1024, a = 4 + Math.random() * 10, f = 0.002 + Math.random() * 0.004, p = Math.random() * 6; x.strokeStyle = `rgba(${Math.random() < 0.5 ? '150,98,55' : '246,218,178'},${0.05 + Math.random() * 0.12})`; x.lineWidth = 0.6 + Math.random() * 2.4; x.beginPath(); for (let q = 0; q <= 1024; q += 32) x.lineTo(q, y + Math.sin(q * f + p) * a); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 4; return t;
}
/** A friendly stand-in desk for playing without the camera. */
export function deskSet(): THREE.Group {
  const g = new THREE.Group(), top = add(g, new THREE.BoxGeometry(14, 0.3, 7.4), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.6 }), 0, -0.15, 0); top.castShadow = false;
  const mug = new THREE.Group(), prof = [[0, 0], [0.3, 0], [0.33, 0.03], [0.34, 0.72], [0.31, 0.72], [0.3, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
  add(mug, new THREE.LatheGeometry(prof, 40), mat('#f7f3ea', 0.3)); add(mug, new THREE.CylinderGeometry(0.305, 0.305, 0.02, 36), mat('#6b4026', 0.2), 0, 0.6); add(mug, new THREE.TorusGeometry(0.17, 0.045, 12, 28), mat('#f7f3ea', 0.3), 0.42, 0.38); mug.position.set(1.05, 0, -1.55); mug.rotation.y = -0.5; g.add(mug);
  const book = (w: number, h: number, d: number, c: string, y: number, r: number) => { const b = new THREE.Group(); add(b, new THREE.BoxGeometry(w, h, d), mat(c, 0.7)); add(b, new THREE.BoxGeometry(w - 0.05, h * 0.74, d - 0.02), mat('#fbf4e4', 0.9), 0.05, 0, 0.03); b.position.set(-1.35, y, -1.85); b.rotation.y = r; g.add(b); };
  book(1.5, 0.2, 1.05, '#3b6e5f', 0.1, 0.22); book(1.35, 0.16, 0.95, '#e58b84', 0.28, 0.36);
  const pencil = new THREE.Group(); add(pencil, new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6), mat('#f2b632', 0.5)); add(pencil, new THREE.ConeGeometry(0.035, 0.11, 6), mat('#e9cda5', 0.8), 0, 0.58); pencil.rotation.set(Math.PI / 2, 0, 0.9); pencil.position.set(1.45, 0.035, 0.1); g.add(pencil);
  return g;
}
