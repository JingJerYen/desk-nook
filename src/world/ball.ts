// The wool ball: held in front of the camera, flicked, bounced, carried home. Pure motion, no drawing.
import { T } from '../tuning';
export type BallState = 'away' | 'hand' | 'flying' | 'resting' | 'mouth';
export class Ball {
  state: BallState = 'away';
  x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0; roll = 0;
  prev = { x: 0, y: 0, z: 0 };
  onBounce: (speed: number) => void = () => {};

  /** Aim for a landing spot and solve the arc, so a throw feels the same from any phone height. */
  toss(from: { x: number; y: number; z: number }, land: { x: number; z: number }, time: number = T.THROW_TIME): void {
    const t = time; this.x = from.x; this.y = from.y; this.z = from.z; this.prev = { x: from.x, y: from.y, z: from.z };
    this.vx = (land.x - from.x) / t; this.vz = (land.z - from.z) / t; this.vy = (T.BALL_RADIUS - from.y + 0.5 * T.BALL_GRAVITY * t * t) / t; this.state = 'flying';
  }
  rest(x: number, z: number): void { this.x = x; this.z = z; this.y = T.BALL_RADIUS; this.vx = this.vy = this.vz = 0; this.prev = { x, y: this.y, z }; this.state = 'resting'; }
  step(dt: number, roam: number): void {
    this.prev.x = this.x; this.prev.y = this.y; this.prev.z = this.z; if (this.state !== 'flying') return;
    this.vy -= T.BALL_GRAVITY * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    if (this.y < T.BALL_RADIUS) { this.y = T.BALL_RADIUS; if (this.vy < -0.6) { this.onBounce(-this.vy); this.vy *= -T.BALL_BOUNCE; this.vx *= T.BALL_KEEP; this.vz *= T.BALL_KEEP; } else this.vy = 0; }
    const grounded = this.y <= T.BALL_RADIUS + 0.01, drag = Math.exp(-(grounded ? T.BALL_DRAG : 0.1) * dt); this.vx *= drag; this.vz *= drag;
    // A soft invisible fence keeps the ball where the pet can reach it.
    const d = Math.hypot(this.x, this.z);
    if (d > roam && this.y < 1) { const nx = this.x / d, nz = this.z / d, out = this.vx * nx + this.vz * nz; if (out > 0) { this.vx -= 1.5 * out * nx; this.vz -= 1.5 * out * nz; } const over = Math.min(d - roam, 3 * dt); this.x -= nx * over; this.z -= nz * over; }
    const speed = Math.hypot(this.vx, this.vz); this.roll += (speed * dt) / T.BALL_RADIUS; if (grounded && speed < 0.12 && Math.abs(this.vy) < 0.1 && d <= roam + 0.02) { this.vx = this.vz = this.vy = 0; this.state = 'resting'; }
  }
}
