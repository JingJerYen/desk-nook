// Lets the player point at real things: draw along the desk edge, or circle a mug. Everything is measured on the desk plane.
import * as THREE from 'three';
import { T } from '../tuning';
import { cupGuide, discard, edgeGuide } from './toys';
/** A line on the desk; (nx, nz) points off the desk. */
export interface Edge { x: number; z: number; nx: number; nz: number }
export interface Cup { x: number; z: number; r: number; h: number }
type Pt = { x: number; y: number };
type Aim = (x: number, y: number) => THREE.Ray;
const onDesk = (r: THREE.Ray): THREE.Vector3 | null => { const k = -r.origin.y / r.direction.y; return k > 0 && k < 60 ? r.at(k, new THREE.Vector3()) : null; };

/** The edge under a stroke. A plain tap means "an edge running across my view, here". */
export function edgeFrom(a: Pt, b: Pt, aim: Aim): Edge | null {
  const ra = aim(a.x, a.y), eye = ra.origin.clone(), p = onDesk(ra), q = onDesk(aim(b.x, b.y)); if (!p || !q) return null;
  const mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2; let nx = -(q.z - p.z), nz = q.x - p.x, len = Math.hypot(nx, nz);
  if (len < 0.25) { nx = eye.x - mx; nz = eye.z - mz; len = Math.hypot(nx, nz) || 1; } nx /= len; nz /= len; let far = mx * nx + mz * nz; if (far < 0) { nx = -nx; nz = -nz; far = -far; } // the pet's spot is on the desk, so "off" is away from it
  const d = Math.max(T.EDGE_NEAREST, far); return { x: nx * d, z: nz * d, nx, nz };
}
/** Size and place of a mug from the loop drawn around it. */
export function cupFrom(loop: Pt[], aim: Aim, unit: number): Cup | null {
  const xs = loop.map((p) => p.x), ys = loop.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, foot = onDesk(aim(cx, y1)); if (!foot) return null;
  const eye = aim(cx, y1).origin.clone(), dx = foot.x - eye.x, dz = foot.z - eye.z, flat = Math.hypot(dx, dz) || 1, small = x1 - x0 < 24 || y1 - y0 < 24;
  if (small) return { x: foot.x, z: foot.z, r: T.CUP_WIDTH_M / 2 / unit, h: T.CUP_TALL_M / unit };
  const l = aim(x0, y1).direction.clone(), r = aim(x1, y1).direction, wide = l.distanceTo(r) * foot.distanceTo(eye) * T.LOOP_SLACK, width = THREE.MathUtils.clamp(wide, T.CUP_MIN_M / unit, T.CUP_MAX_M / unit);
  const top = aim(cx, y0), up = top.direction.y / (Math.hypot(top.direction.x, top.direction.z) || 1), h = eye.y + up * (flat + width);
  return { x: foot.x + (dx / flat) * (width / 2), z: foot.z + (dz / flat) * (width / 2), r: width / 2, h: THREE.MathUtils.clamp(h * T.LOOP_SLACK, width * 0.5, width * 2.2) };
}

export class Marker {
  private loop: Pt[] = []; private last: Pt | null = null; private guide: THREE.Object3D | null = null; private fit: ((r: number, h: number) => void) | null = null;
  cup: Cup | null = null; edge: Edge | null = null;
  /** Fires with the finger's path while drawing, and with nothing when it lifts. */
  onTrace: (path: Pt[]) => void = () => {};
  onFound: () => void = () => {};
  constructor(readonly kind: 'edge' | 'cup', private group: THREE.Group, private aim: Aim) {}
  down(p: Pt): void { this.last = p; if (this.cup) return; this.loop = [p]; }
  move(p: Pt): void {
    if (!this.last) return; if (!this.cup) { this.loop.push(p); this.onTrace(this.loop); this.last = p; return; }
    const a = onDesk(this.aim(this.last.x, this.last.y)), b = onDesk(this.aim(p.x, p.y)); this.last = p; if (a && b) { this.cup.x += b.x - a.x; this.cup.z += b.z - a.z; this.show(); } // once drawn, dragging nudges the outline into place
  }
  up(): void {
    if (!this.last) return; this.last = null; this.onTrace([]); if (this.cup || !this.loop.length) return;
    if (this.kind === 'edge') this.edge = edgeFrom(this.loop[0], this.loop[this.loop.length - 1], this.aim); else this.cup = cupFrom(this.loop, this.aim, this.group.scale.x); if (!this.edge && !this.cup) return; this.show(); this.onFound();
  }
  resize(r: number, h: number): void { if (this.cup) { this.cup.r = r; this.cup.h = h; this.show(); } }
  again(): void { this.cup = this.edge = null; if (this.guide) { discard(this.guide); this.guide = null; } }
  private show(): void {
    if (!this.guide) { if (this.kind === 'edge') this.guide = edgeGuide(); else { const g = cupGuide(); this.guide = g.group; this.fit = g.fit; } this.group.add(this.guide); }
    if (this.edge) { this.guide.position.set(this.edge.x, 0, this.edge.z); this.guide.rotation.y = Math.atan2(this.edge.nx, this.edge.nz); } if (this.cup) { this.guide.position.set(this.cup.x, 0, this.cup.z); this.fit!(this.cup.r, this.cup.h); }
  }
  dispose(): void { this.again(); }
}
