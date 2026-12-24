// Finds places on a piece that face the player and lie well apart, so loose tufts are always easy to see and to tell apart.
import * as THREE from 'three';
export interface SpotOn { at: THREE.Vector3; color: THREE.Color }
export function findSpots(piece: THREE.Object3D, view: THREE.Vector3, want: number, inside: THREE.Object3D): SpotOn[] {
  const all: SpotOn[] = [], v = new THREE.Vector3(), n = new THREE.Vector3(), back = new THREE.Matrix4(), m = new THREE.Matrix4(), dir = view.clone().normalize(); inside.updateMatrixWorld(true); back.copy(inside.matrixWorld).invert();
  piece.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.geometry instanceof THREE.InstancedBufferGeometry) return; const { position: p, normal: q, color: c } = (o.geometry as THREE.BufferGeometry).attributes; if (!c) return; m.multiplyMatrices(back, o.matrixWorld);
    for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m); n.fromBufferAttribute(q, i).transformDirection(m); if (n.dot(dir) > 0.4) all.push({ at: v.clone(), color: new THREE.Color().fromBufferAttribute(c, i) }); }
  });
  if (!all.length) return []; const flat = (s: SpotOn) => s.at.clone().projectOnPlane(dir), seen = all.map(flat), mid = seen.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(seen.length);
  let next = 0; seen.forEach((s, i) => { if (s.distanceTo(mid) < seen[next].distanceTo(mid)) next = i; }); const got = [next], far = seen.map((s) => s.distanceTo(seen[next])); // start in the middle, then always take the point farthest from those chosen
  while (got.length < want) { next = far.indexOf(Math.max(...far)); if (far[next] < (got.length < 6 ? 0.07 : 0.15)) break; /* roomy enough for a fingertip, unless the piece is tiny */ got.push(next); seen.forEach((s, i) => { far[i] = Math.min(far[i], s.distanceTo(seen[next])); }); }
  return got.map((i) => { const s = all[i]; for (let k = 0; k < all.length; k++) if (seen[k].distanceTo(seen[i]) < 0.02 && all[k].at.dot(dir) > s.at.dot(dir)) s.at.copy(all[k].at); return s; });
}
