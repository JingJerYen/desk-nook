// Turns finger gestures into play: stroke or brush the pet, flick the ball, tap the desk, spin the rug at home. Same code in and out of AR.
import * as THREE from 'three';
import { T } from '../tuning';
import type { Stage } from './stage';
import type { View } from './view';

export interface Hooks { /** A tap, and how far away the pet is when it is under the finger. True when it meant something else than the pet. */ tap(x: number, y: number, pet: number | null): boolean; stroke(seconds: number): void; brush(distance: number): void; tapWhilePlacing(): boolean; brushAt(x: number, y: number, down: boolean): void; trickDown(x: number, y: number): boolean; trickMove(x: number, y: number): void; trickUp(x: number, y: number): void; toss(side: number, power: number, tap: boolean): boolean; purr(on: boolean): void; extraTouch(x: number, y: number): boolean }
type Grip = 'pet' | 'ball' | 'desk' | 'trick';
export class Input {
  brushing = false;
  enabled = true;
  private grip: Grip | null = null; private id = -1;
  private start = { x: 0, y: 0, t: 0 }; private last = { x: 0, y: 0, t: 0 }; private speed = { x: 0, y: 0 };
  private ray = new THREE.Ray(); private at = new THREE.Vector3(); private lastAt = new THREE.Vector3(); private buzz = 0; private turning = false; private strayed = false;

  constructor(private layer: HTMLElement, private view: View, private stage: Stage, private hooks: Hooks) {
    layer.addEventListener('pointerdown', (e) => this.down(e)); layer.addEventListener('pointermove', (e) => this.move(e));
    layer.addEventListener('pointerup', (e) => this.up(e)); layer.addEventListener('pointercancel', () => { if (this.grip === 'trick') this.hooks.trickUp(this.last.x, this.last.y); this.grip = null; this.letGo(1); this.hooks.brushAt(0, 0, false); this.hooks.purr(false); });
    layer.addEventListener('beforexrselect', (e) => e.preventDefault());
  }
  /** Stage-space ray under a screen point. */
  private aim(x: number, y: number): THREE.Ray { return this.view.ray(x, y, this.ray).applyMatrix4(this.stage.group.matrixWorld.clone().invert()); }
  private onPet(x: number, y: number): boolean { const r = this.aim(x, y), d = this.stage.pet?.hit(r) ?? null; if (d === null) return false; r.at(d, this.at); return true; }

  private down(e: PointerEvent): void {
    if (this.grip === 'trick' && this.hooks.extraTouch(e.clientX, e.clientY)) return; // two thumbs stab faster than one
    if (!this.enabled || this.grip || this.hooks.tapWhilePlacing()) return;
    try { this.layer.setPointerCapture(e.pointerId); } catch { /* some AR overlays refuse capture; gestures still work */ }
    this.id = e.pointerId; this.start = { x: e.clientX, y: e.clientY, t: e.timeStamp }; this.last = { ...this.start }; this.speed = { x: 0, y: 0 }; this.strayed = false;
    if (this.hooks.trickDown(e.clientX, e.clientY)) { this.grip = 'trick'; return; }
    const pet = this.onPet(e.clientX, e.clientY); this.grip = this.stage.ball.state === 'hand' && (!pet || e.clientY > innerHeight * 0.62) ? 'ball' : pet ? 'pet' : 'desk'; this.lastAt.copy(this.at);
    if (this.brushing) this.hooks.brushAt(e.clientX, e.clientY, true);
  }
  private move(e: PointerEvent): void {
    if (!this.grip || e.pointerId !== this.id) return;
    const dt = Math.max(1, e.timeStamp - this.last.t) / 1000, dx = e.clientX - this.last.x, dy = e.clientY - this.last.y; if (!dx && !dy) return;
    this.speed.x += (dx / dt - this.speed.x) * 0.5; this.speed.y += (dy / dt - this.speed.y) * 0.5; this.last = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (Math.hypot(e.clientX - this.start.x, e.clientY - this.start.y) >= 12) this.strayed = true;
    if (this.brushing) this.hooks.brushAt(e.clientX, e.clientY, true);
    if (this.grip === 'trick') { this.hooks.trickMove(e.clientX, e.clientY); return; } if (this.grip === 'ball') return; if (this.stage.mode === 'nook' && this.spin(dx, dt)) return;
    if (this.onPet(e.clientX, e.clientY)) {
      if (this.grip === 'desk') { this.grip = 'pet'; this.lastAt.copy(this.at); }
      const moved = Math.min(0.5, this.at.distanceTo(this.lastAt)); this.lastAt.copy(this.at); if (!this.brushing) this.hooks.purr(true); this.stage.pet!.stroke(Math.min(dt, 0.1), dx / 6);
      if (this.brushing) { this.stage.brush(this.at, moved); this.hooks.brush(moved); } else this.hooks.stroke(Math.min(dt, 0.1));
      this.buzz += moved; if (this.buzz > 0.22) { this.buzz = 0; navigator.vibrate?.(8); }
    }
  }
  /** At home a sideways swipe turns the pet. On the pet it takes a longer one, and petting goes on meanwhile, so neither gesture ever swallows the other. True when that is all this swipe does. */
  private spin(dx: number, dt: number): boolean {
    if (this.stage.table.locked || (this.grip === 'pet' && this.stage.pet?.brain.cozy)) return false; const across = this.last.x - this.start.x, table = this.stage.table;
    if (!this.turning && Math.abs(across) > (this.grip === 'pet' ? T.SPIN_AFTER_PX : 8) && Math.abs(across) > 1.3 * Math.abs(this.last.y - this.start.y)) { this.turning = true; table.grab(); }
    if (this.turning) table.drag(dx, dt, Math.min(innerWidth, 560)); return this.grip === 'desk';
  }
  private letGo(idle: number): void { if (this.turning) this.stage.table.release(idle); this.turning = false; }
  private up(e: PointerEvent): void {
    if (!this.grip || e.pointerId !== this.id) return; const g = this.grip, dx = e.clientX - this.start.x, dy = e.clientY - this.start.y, tap = !this.strayed && !this.turning; this.grip = null; this.letGo((e.timeStamp - this.last.t) / 1000); this.hooks.brushAt(0, 0, false); this.hooks.purr(false); if (g === 'trick') { this.hooks.trickUp(e.clientX, e.clientY); return; }
    if (g === 'ball') { if (!tap && dy >= -24) return; const side = tap ? 0 : THREE.MathUtils.clamp(Math.atan2(dx, -dy), -0.9, 0.9), power = tap ? 1.4 : Math.max(-dy / innerHeight / Math.max(0.08, (e.timeStamp - this.start.t) / 1000), -this.speed.y / innerHeight); if (!this.hooks.toss(side, power, tap)) this.stage.throwBall(side, power); return; }
    if (!tap) return; const r = this.aim(e.clientX, e.clientY); if (this.hooks.tap(e.clientX, e.clientY, g === 'pet' ? (this.stage.pet?.hit(r) ?? null) : null)) return; if (g === 'pet') { this.stage.poke(); return; }
    const k = -r.origin.y / r.direction.y; if (k > 0) this.stage.walkTo(r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k);
  }
}
