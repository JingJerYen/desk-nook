// The rug at home as a turntable: your finger spins it, it glides to a stop, and after a while the pet turns back to face you. No graphics.
import { T } from '../tuning';
export class Turntable {
  /** Radians; 0 faces the player, half a turn shows its back. */
  angle = 0; private speed = 0; private held = false; private wait = 0; private from = 0; private back = -1;
  /** Nobody may spin it while the pet is away from its rug. */
  locked = false;
  /** It is about to turn back. */
  onReturn: () => void = () => {};
  /** The player has just spun it. */
  onTurn: () => void = () => {};
  grab(): void { if (this.locked) return; this.held = true; this.speed = 0; this.back = -1; }
  drag(px: number, dt: number, width: number): void { const a = (px / width) * T.SPIN_PER_WIDTH; this.angle = wrap(this.angle + a); this.speed += (a / Math.max(dt, 0.004) - this.speed) * 0.5; }
  /** `idle` is how long the finger had been still: a turn that was stopped by hand stays where it was put. */
  release(idle: number): void { if (!this.held) return; this.held = false; this.wait = T.SPIN_STAY; const top = T.SPIN_MAX; this.speed = idle > 0.08 ? 0 : Math.max(-top, Math.min(top, this.speed)); this.onTurn(); }
  /** Face the player now rather than later. */
  faceYou(): void { if (!this.held && this.angle && this.back < 0) this.wait = 0; }
  /** Out of your hand and straight back to the front, for when the pet rolls over. */
  settle(): void { this.held = false; this.speed = 0; this.faceYou(); }
  reset(): void { this.angle = this.speed = 0; this.held = false; this.back = -1; }
  /** `asleep` pets are left lying the way they are. */
  step(dt: number, asleep: boolean): void {
    if (this.held || !this.angle) return;
    if (this.back >= 0) { this.back = Math.min(1, this.back + dt / T.SPIN_BACK_TIME); const k = this.back; this.angle = k === 1 ? 0 : this.from * (1 - k * k * (3 - 2 * k)); return; }
    this.angle = wrap(this.angle + this.speed * dt) || 1e-6; this.speed *= Math.exp(-T.SPIN_FRICTION * dt); if (asleep) return;
    this.wait -= dt; if (this.wait > 0) return; this.speed = 0; this.from = this.angle; this.back = 0; if (Math.abs(this.angle) > 0.5) this.onReturn();
  }
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
