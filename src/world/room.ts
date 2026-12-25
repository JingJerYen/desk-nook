// The walls of the nook: paper, panelling, a window that knows the time, and one photo taped up. Flat and painted, because wool over a whole screen would be slow on a phone.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { T } from '../tuning';
import { add, mat } from './toys';
/** The floor lies a rug's thickness under the pet, and the wall stands this far behind it. */
export const FLOOR = -0.1, WALL = -1.35;
const WIDE = 16, { PI, cos, sin, sqrt, max } = Math;

function picture(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
/** Repeatable chance, so the grain is the same every time. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const paper = () => picture(256, 256, (x) => {
  const spots = [[64, 64], [192, 192]]; x.fillStyle = '#D3E3D9'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#EAF2E8';
  for (const [a, b] of spots) { x.beginPath(); for (let i = 0; i < 5; i++) { const q = (i / 5) * PI * 2 - PI / 2; x.moveTo(a, b); x.arc(a + cos(q) * 11, b + sin(q) * 11, 8, 0, 7); } x.fill(); } x.fillStyle = '#F5D27A'; for (const [a, b] of spots) { x.beginPath(); x.arc(a, b, 5.5, 0, 7); x.fill(); }
});
const boards = () => picture(1024, 1024, (x) => {
  const r = dice(7), tones = ['#EBD0A6', '#E6C899', '#EFD6B0', '#E3C494'], wide = 128, gap = 'rgba(140,92,48,.42)';
  for (let i = 0; i < 8; i++) {
    let y = -r() * 500; while (y < 1024) {
      const long = 420 + r() * 300; x.fillStyle = tones[Math.floor(r() * 4)]; x.fillRect(i * wide, y, wide, long);
      for (let k = 0; k < 16; k++) { x.strokeStyle = `rgba(${r() < 0.5 ? '164,112,62' : '255,236,204'},${0.05 + r() * 0.1})`; x.lineWidth = 1 + r() * 2; const a = i * wide + r() * wide, s = r() * 9; x.beginPath(); for (let q = 0; q <= long; q += 40) x.lineTo(Math.min(i * wide + wide - 2, max(i * wide + 2, a + sin(q * 0.012 + s) * 5)), y + q); x.stroke(); }
      x.fillStyle = gap; x.fillRect(i * wide, y + long - 2.5, wide, 2.5); y += long;
    }
    x.fillStyle = gap; x.fillRect(i * wide, 0, 2.5, 1024);
  }
});
/** A soft round patch of light, brightest in the middle. */
export function glowPatch(r: number, color: string): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const map = picture(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,255,255,${(cos((i / 8) * PI) + 1) / 2})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  return new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
}

export interface Room { group: THREE.Group; /** The photo on the wall, to be tapped. */ photo: THREE.Object3D; /** 0 = day, 1 = night. */ hour(night: number): void; /** Puts a photo on the wall, or takes it down. */ hang(photo: THREE.Texture | null): void }
export function room(): Room {
  const g = new THREE.Group(), wall = paper(), wood = boards(); wall.repeat.set(WIDE / 0.62, 5 / 0.62); wood.repeat.set(WIDE / 1.6, 6 / 1.6);
  const papered = new THREE.MeshStandardMaterial({ map: wall, roughness: 1 }), planked = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.75 }), cream = mat('#FBF5E6', 0.85), groove = mat('#E3D9C2', 1);
  const flat = (o: THREE.Mesh) => { o.castShadow = false; return o; }; flat(add(g, new THREE.PlaneGeometry(WIDE, 5), papered, 0, FLOOR + 2.5, WALL)); flat(add(g, new THREE.PlaneGeometry(WIDE, 6).rotateX(-PI / 2), planked, 0, FLOOR, WALL + 3));
  add(g, new THREE.BoxGeometry(WIDE, 0.62, 0.03), cream, 0, FLOOR + 0.31, WALL + 0.015); add(g, new RoundedBoxGeometry(WIDE, 0.055, 0.075, 3, 0.02), cream, 0, FLOOR + 0.64, WALL + 0.035); add(g, new RoundedBoxGeometry(WIDE, 0.1, 0.06, 3, 0.015), cream, 0, FLOOR + 0.05, WALL + 0.03);
  const cuts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.52, 0.004), groove, 79), m = new THREE.Matrix4(); for (let i = 0; i < 79; i++) cuts.setMatrixAt(i, m.makeTranslation((i - 39) * 0.2, FLOOR + 0.36, WALL + 0.031)); cuts.receiveShadow = true; cuts.frustumCulled = false; g.add(cuts); // one draw call for all the grooves

  // the window: sky, hills, a round sun that turns into the moon. The glass stands forward inside its frame, so a glow on the wall never lies over it
  const win = new THREE.Group(), W = 0.96, H = 0.84, paint = (c: string) => new THREE.MeshBasicMaterial({ color: c }), sky = paint('#BFE3F2'), hill = paint('#A9D3A6'), far = paint('#C3E0BC'), disc = paint('#FFF3C9'), stars = new THREE.Group(), pane = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, to: THREE.Object3D = win) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z + (to === win ? 0.04 : 0)); to.add(o); };
  const land = (r: number, x: number, y: number) => { const s = new THREE.Shape(), lo = -H / 2; s.moveTo(-W / 2, lo); for (let i = 0; i <= 40; i++) { const a = -W / 2 + (i / 40) * W, d = r * r - (a - x) ** 2; s.lineTo(a, max(lo, d > 0 ? y - r + sqrt(d) : lo)); } s.lineTo(W / 2, lo); return new THREE.ShapeGeometry(s); };
  pane(new THREE.PlaneGeometry(W, H), sky, 0, 0, 0); pane(new THREE.CircleGeometry(0.1, 32), disc, 0.24, 0.22, 0.002); for (const [x, y, r] of [[-0.3, 0.3, 0.014], [-0.12, 0.17, 0.011], [-0.36, 0.1, 0.012], [0.07, 0.31, 0.012], [0.38, 0.09, 0.011]]) pane(new THREE.CircleGeometry(r, 12), disc, x, y, 0.002, stars); stars.position.z = 0.04; win.add(stars); pane(land(0.62, -0.3, -0.2), far, 0, 0, 0.004); pane(land(0.8, 0.34, -0.3), hill, 0, 0, 0.006);
  const bar = (w: number, h: number, x: number, y: number, d = 0.09) => add(win, new RoundedBoxGeometry(w, h, d, 3, 0.018), cream, x, y, d / 2); bar(W + 0.14, 0.08, 0, H / 2); bar(W + 0.2, 0.09, 0, -H / 2, 0.16); bar(0.08, H, -W / 2, 0); bar(0.08, H, W / 2, 0); bar(0.045, H, 0, 0, 0.05); bar(W, 0.045, 0, 0.06, 0.05); win.position.set(-0.96, 1.08, WALL + 0.004); g.add(win);
  // daylight from the window on the floor
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#FFF1C4', transparent: true, depthWrite: false })), at = beam.geometry.attributes.position; [[-0.55, -0.35], [0.42, -0.35], [-0.05, 0.75], [0.98, 0.75]].forEach(([x, z], i) => at.setXYZ(i, x, FLOOR + 0.004, z)); g.add(beam);

  // one photo from the album
  const photo = new THREE.Group(), print = new THREE.MeshStandardMaterial({ roughness: 0.6 }), high = 0.38 / T.PRINT_SHAPE; add(photo, new RoundedBoxGeometry(0.44, high + 0.13, 0.012, 2, 0.005), mat('#FFFFFF', 0.8), 0, 0, 0.012); flat(add(photo, new THREE.PlaneGeometry(0.38, high), print, 0, 0.035, 0.0205));
  const tape = flat(add(photo, new THREE.PlaneGeometry(0.2, 0.065), new THREE.MeshStandardMaterial({ color: '#FFCB45', roughness: 0.9, transparent: true, opacity: 0.88 }), 0, (high + 0.13) / 2 - 0.003, 0.022)); tape.rotation.z = 0.07; photo.rotation.z = -0.045; photo.position.set(0.03, 1.27, WALL); photo.visible = false; g.add(photo);

  const NIGHT = new Map<THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, string>([[sky, '#32466F'], [far, '#3E5A62'], [hill, '#334C54'], [disc, '#FFF1BE'], [papered, '#7F93B8'], [planked, '#A79AAE'], [cream, '#A5A9C4'], [groove, '#8E93B0']]), tones = [...NIGHT].map(([m, dark]) => ({ m, light: m.color.clone(), dark: new THREE.Color(dark) }));
  const hour = (k: number) => { for (const t of tones) t.m.color.lerpColors(t.light, t.dark, k); stars.visible = k > 0.5; beam.material.opacity = 0.34 * (1 - k); }; hour(0);
  return { group: g, photo, hour, hang(t) { photo.visible = !!t; print.map?.dispose(); print.map = t; print.needsUpdate = true; } };
}
