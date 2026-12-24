// Turns finger gestures into play: stroke or brush the pet, flick the ball, tap the desk. Same code in and out of AR.
import * as THREE from 'three';
import type { Stage } from './stage';
import type { View } from './view';

export interface Hooks { stroke(seconds: number): void; brush(distance: number): void; tapWhilePlacing(): boolean; brushAt(x: number, y: number, down: boolean): void }
type Grip = 'pet' | 'ball' | 'desk';
export class Input {
  brushing = false;
  enabled = true;
  private grip: Grip | null = null; private id = -1;
  private start = { x: 0, y: 0, t: 0 }; private last = { x: 0, y: 0, t: 0 }; private speed = { x: 0, y: 0 };
  private ray = new THREE.Ray(); private at = new THREE.Vector3(); private lastAt = new THREE.Vector3(); private buzz = 0;

  constructor(private layer: HTMLElement, private view: View, private stage: Stage, private hooks: Hooks) {
    layer.addEventListener('pointerdown', (e) => this.down(e)); layer.addEventListener('pointermove', (e) => this.move(e));
    layer.addEventListener('pointerup', (e) => this.up(e)); layer.addEventListener('pointercancel', () => { this.grip = null; this.hooks.brushAt(0, 0, false); });
    layer.addEventListener('beforexrselect', (e) => e.preventDefault());
  }
  /** Stage-space ray under a screen point. */
  private aim(x: number, y: number): THREE.Ray { return this.view.ray(x, y, this.ray).applyMatrix4(this.stage.group.matrixWorld.clone().invert()); }
  private onPet(x: number, y: number): boolean { const r = this.aim(x, y), d = this.stage.pet?.hit(r) ?? null; if (d === null) return false; r.at(d, this.at); return true; }

  private down(e: PointerEvent): void {
    if (!this.enabled || this.grip || this.hooks.tapWhilePlacing()) return;
    try { this.layer.setPointerCapture(e.pointerId); } catch { /* some AR overlays refuse capture; gestures still work */ }
    this.id = e.pointerId; this.start = { x: e.clientX, y: e.clientY, t: e.timeStamp }; this.last = { ...this.start }; this.speed = { x: 0, y: 0 };
    const pet = this.onPet(e.clientX, e.clientY); this.grip = this.stage.ball.state === 'hand' && (!pet || e.clientY > innerHeight * 0.62) ? 'ball' : pet ? 'pet' : 'desk'; this.lastAt.copy(this.at);
    if (this.brushing) this.hooks.brushAt(e.clientX, e.clientY, true);
  }
  private move(e: PointerEvent): void {
    if (!this.grip || e.pointerId !== this.id) return;
    const dt = Math.max(1, e.timeStamp - this.last.t) / 1000, dx = e.clientX - this.last.x, dy = e.clientY - this.last.y; if (!dx && !dy) return;
    this.speed.x += (dx / dt - this.speed.x) * 0.5; this.speed.y += (dy / dt - this.speed.y) * 0.5; this.last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (this.brushing) this.hooks.brushAt(e.clientX, e.clientY, true);
    if (this.grip === 'ball') return;
    if (this.onPet(e.clientX, e.clientY)) {
      if (this.grip === 'desk') { this.grip = 'pet'; this.lastAt.copy(this.at); }
      const moved = Math.min(0.5, this.at.distanceTo(this.lastAt)); this.lastAt.copy(this.at); this.stage.pet!.stroke(Math.min(dt, 0.1), dx / 6);
      if (this.brushing) { this.stage.brush(this.at, moved); this.hooks.brush(moved); } else this.hooks.stroke(Math.min(dt, 0.1));
      this.buzz += moved; if (this.buzz > 0.22) { this.buzz = 0; navigator.vibrate?.(8); }
    }
  }
  private up(e: PointerEvent): void {
    if (!this.grip || e.pointerId !== this.id) return; const g = this.grip, dx = e.clientX - this.start.x, dy = e.clientY - this.start.y, tap = Math.hypot(dx, dy) < 12; this.grip = null; this.hooks.brushAt(0, 0, false);
    if (g === 'ball') { if (tap) this.stage.throwBall(0, 1.4); else if (dy < -24) this.stage.throwBall(THREE.MathUtils.clamp(Math.atan2(dx, -dy), -0.9, 0.9), Math.max(-dy / innerHeight / Math.max(0.08, (e.timeStamp - this.start.t) / 1000), -this.speed.y / innerHeight)); return; }
    if (!tap) return; if (g === 'pet') { this.stage.poke(); return; }
    const r = this.aim(e.clientX, e.clientY), k = -r.origin.y / r.direction.y; if (k > 0) this.stage.walkTo(r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k);
  }
}
