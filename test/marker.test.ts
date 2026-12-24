import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cupFrom, edgeFrom } from '../src/world/marker';
const W = 400, H = 800;
/** A phone looking down at the desk, in stage units (one unit = 18 cm). */
function phone(x: number, y: number, z: number, at = [0, 0, 0]) {
  const c = new THREE.PerspectiveCamera(60, W / H, 0.01, 50); c.position.set(x, y, z); c.lookAt(at[0], at[1], at[2]); c.updateMatrixWorld();
  const aim = (px: number, py: number) => { const d = new THREE.Vector3((px / W) * 2 - 1, 1 - (py / H) * 2, 0.5).unproject(c).sub(c.position).normalize(); return new THREE.Ray(c.position.clone(), d); };
  const see = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(c); return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H }; }; return { aim, see };
}
/** The loop a person draws: around the mug's outline, a little outside it. */
function loopAround(see: ReturnType<typeof phone>['see'], cup: { x: number; z: number; r: number; h: number }, slack: number) {
  const p = [0, cup.h].flatMap((y) => Array.from({ length: 24 }, (_, i) => see(cup.x + Math.cos(i * 0.262) * cup.r, y, cup.z + Math.sin(i * 0.262) * cup.r))), cx = p.reduce((s, q) => s + q.x, 0) / p.length, cy = p.reduce((s, q) => s + q.y, 0) / p.length; return p.map((q) => ({ x: cx + (q.x - cx) * slack, y: cy + (q.y - cy) * slack }));
}
describe('circling a mug', () => {
  const cup = { x: 0.6, z: -0.4, r: 0.23, h: 0.53 };
  for (const [name, eye] of [['from the front', [0, 1.8, 2.6]], ['from high up', [0.2, 2.8, 1.6]], ['from the side', [2.2, 1.6, 1.4]]] as const) it(`finds place and size ${name}`, () => {
    const { aim, see } = phone(eye[0], eye[1], eye[2], [0.2, 0.2, 0]), got = cupFrom(loopAround(see, cup, 1.06), aim, 0.18)!;
    expect(Math.hypot(got.x - cup.x, got.z - cup.z)).toBeLessThan(0.14); expect(Math.abs(got.r / cup.r - 1)).toBeLessThan(0.2); expect(Math.abs(got.h / cup.h - 1)).toBeLessThan(0.25);
  });
  it('takes a tap to mean an ordinary mug right there', () => { const { aim, see } = phone(0, 1.8, 2.6), p = see(0.3, 0, 0.2), got = cupFrom([p, { x: p.x + 3, y: p.y + 2 }], aim, 0.18)!; expect(got.x).toBeCloseTo(0.3, 1); expect(got.r * 0.18 * 2).toBeCloseTo(0.08, 3); });
  it('refuses a loop drawn on the wall', () => { const { aim } = phone(0, 1.2, 3, [0, 1.2, 0]); expect(cupFrom([{ x: 100, y: 50 }, { x: 200, y: 150 }], aim, 0.18)).toBeNull(); });
});
describe('drawing the desk edge', () => {
  it('follows a slanted stroke and points off the desk', () => { const { aim, see } = phone(0, 1.8, 2.6), e = edgeFrom(see(-0.8, 0, 1), see(0.8, 0, 1.4), aim)!; expect(e.nz).toBeGreaterThan(0.9); expect(e.nx).toBeLessThan(0); expect(e.x * e.nx + e.z * e.nz).toBeCloseTo(-0.8 * e.nx + 1 * e.nz, 2); });
  it('reads a tap as an edge across the view', () => { const { aim, see } = phone(0, 1.8, 2.6), p = see(0, 0, 1.2), e = edgeFrom(p, p, aim)!; expect(e.nz).toBeCloseTo(1, 2); expect(e.z).toBeCloseTo(1.2, 2); });
  it('an edge behind the pet still points away from it', () => { const { aim, see } = phone(0, 1.8, 2.6), e = edgeFrom(see(-0.5, 0, -1.3), see(0.5, 0, -1.3), aim)!; expect(e.nz).toBeCloseTo(-1, 2); });
});
