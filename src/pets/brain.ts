// What a pet decides to do. Pure numbers, no graphics, so it can be tested without a browser.
import { T } from '../tuning';
import type { Pose } from './poses';
import type { Species } from './species';

export interface Spot { x: number; z: number }
/** The parts of the desk a pet cares about. The stage owns the real objects. */
export interface Surroundings {
  ball: (Spot & { resting: boolean; held: boolean }) | null;
  bowl: (Spot & { left: number }) | null;
  viewer: Spot; // where the player is, flattened onto the desk
  roam: number; // how far from the centre it may go; 0 in the nook, where it stays on its rug
}
export type Mood = 'idle' | 'walk' | 'chase' | 'carry' | 'toBowl' | 'eat' | 'happy' | 'greet' | 'sleep' | 'act';
export type PetEvent = 'land' | 'ate' | 'fetched' | 'greeted' | 'picked' | 'dropped' | 'woke';

/** What a signature trick tells the pet to do, step by step. */
export interface Cue { pose: Pose; time: number; goal: (Spot & { stop: number; speed: number }) | null; there: boolean; face: Spot | null; at: (Spot & { y: number }) | null }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** How often each species picks an idle quirk: wander about, hop on the spot, or just sit. */
const QUIRK: Record<Species, { wander: number; popcorn: number }> = { cat: { wander: .45, popcorn: .05 }, dog: { wander: .5, popcorn: .3 }, koala: { wander: .15, popcorn: 0 }, capybara: { wander: .2, popcorn: 0 }, guinea: { wander: .45, popcorn: .45 } };

export class Brain {
  x = 0; z = 0; yaw = 0; y = 0;
  mood: Mood = 'idle';
  moodTime = 0;
  hop: { fx: number; fz: number; tx: number; tz: number; t: number; time: number } | null = null;
  /** Only means something while the mood is 'act'. */
  readonly cue: Cue = { pose: 'stand', time: 0, goal: null, there: false, face: null, at: null };
  private target: Spot = { x: 0, z: 0 };
  private wait = 1.5;
  private pause = 0;
  private still = 0;
  constructor(readonly species: Species, private emit: (e: PetEvent) => void, private rnd: () => number = Math.random) {}

  private enter(m: Mood): void { this.mood = m; this.moodTime = 0; if (m !== 'idle') this.still = 0; }
  private rest(): void { this.enter('idle'); this.wait = T.IDLE_MIN + this.rnd() * (T.IDLE_MAX - T.IDLE_MIN); }
  get busy(): boolean { return this.mood === 'eat' || this.mood === 'toBowl' || this.mood === 'chase' || this.mood === 'carry' || this.mood === 'act'; }

  /** Any touch or command wakes a sleeping pet. */
  wake(): void { this.still = 0; if (this.mood === 'sleep') { this.emit('woke'); this.rest(); } }
  walkTo(p: Spot): void { if (this.busy) return; this.wake(); this.target = { ...p }; this.enter('walk'); }
  call(viewer: Spot): void { if (this.busy) return; this.wake(); const d = Math.hypot(viewer.x, viewer.z) || 1, r = Math.min(d, 1.1); this.target = { x: (viewer.x / d) * r, z: (viewer.z / d) * r }; this.enter('greet'); }
  noticeBall(): void { if (this.mood === 'act' || this.mood === 'eat' || this.mood === 'toBowl') return; this.wake(); this.enter('chase'); }
  noticeBowl(): void { this.wake(); this.enter('toBowl'); }
  cheer(): void { this.enter('happy'); }
  /** A trick takes over: strike a pose, optionally walking somewhere or facing something. Restarts the pose clock. */
  act(pose: Pose, o: Partial<Pick<Cue, 'goal' | 'face' | 'at'>> = {}): void { const c = this.cue; if (this.mood === 'sleep') this.wake(); if (this.mood !== 'act') { this.y = 0; this.enter('act'); } c.pose = pose; c.time = 0; c.goal = o.goal ?? null; c.face = o.face ?? null; c.at = o.at ?? null; c.there = !c.goal; }
  /** The trick is over: back to its own mind. */
  release(): void { if (this.mood !== 'act') return; this.y = 0; this.act('stand'); this.rest(); }
  /** A little jump on the spot, for pure joy. */
  bounce(): void { if (!this.hop) this.startHop(this.x, this.z, 1); }
  settle(x = 0, z = 0, yaw = 0): void { this.x = x; this.z = z; this.yaw = yaw; this.y = 0; this.hop = null; this.pause = 0; this.rest(); }
  sleep(): void { if (!this.busy) this.enter('sleep'); }

  step(dt: number, w: Surroundings): void {
    this.moodTime += dt; if (this.mood === 'act') { this.cue.time += dt; const at = this.cue.at; if (at) { this.hop = null; this.x = at.x; this.y = at.y; this.z = at.z; } }
    if (this.hop) { this.advanceHop(dt); return; }
    if (this.pause > 0) { this.pause -= dt; return; }
    switch (this.mood) {
      case 'idle': this.idle(dt, w); break;
      case 'walk': if (this.approach(this.target, 0.05, dt)) this.rest(); break;
      case 'greet':
        if (w.roam && this.moodTime < 4 && !this.approach(this.target, 0.15, dt)) { this.moodTime = Math.min(this.moodTime, 3.9); break; }
        if (this.face(w.viewer, dt) && this.moodTime > T.GREET_TIME) { this.emit('greeted'); this.enter('happy'); } break;
      case 'chase':
        if (!w.ball) { this.rest(); break; }
        if (this.approach(w.ball, 0.36, dt, T.CHASE_SPEEDUP) && w.ball.resting) { this.emit('picked'); const d = Math.hypot(w.viewer.x, w.viewer.z) || 1; this.target = { x: (w.viewer.x / d) * 0.9, z: (w.viewer.z / d) * 0.9 }; this.enter('carry'); } break;
      case 'carry': if (this.approach(this.target, 0.12, dt) && this.face(w.viewer, dt)) { this.emit('dropped'); this.emit('fetched'); this.enter('happy'); } break;
      case 'toBowl': if (!w.bowl) this.rest(); else if (this.approach(w.bowl, 0.5, dt)) this.enter('eat'); break;
      case 'eat': if (this.moodTime > T.EAT_TIME) { this.emit('ate'); this.enter('happy'); } break;
      case 'happy': this.y = Math.abs(Math.sin((this.moodTime / T.HAPPY_TIME) * Math.PI * 2)) * T.HAPPY_JUMP; if (this.moodTime > T.HAPPY_TIME) { this.y = 0; this.emit('land'); this.rest(); } break;
      case 'sleep': break;
      case 'act': this.follow(dt); break;
    }
  }

  private follow(dt: number): void {
    const c = this.cue; if (c.at) { if (c.face) this.face(c.face, dt); return; }
    if (c.goal) c.there = this.approach(c.goal, c.goal.stop, dt, c.goal.speed); if (c.there && c.face) this.face(c.face, dt);
  }

  private idle(dt: number, w: Surroundings): void {
    this.still += dt; this.wait -= dt; this.face(w.viewer, dt * 0.25);
    if (this.still > T.SLEEP_AFTER) { this.enter('sleep'); return; }
    if (this.wait > 0) return;
    const q = QUIRK[this.species], roll = this.rnd(); this.wait = T.IDLE_MIN + this.rnd() * (T.IDLE_MAX - T.IDLE_MIN);
    if (roll < q.popcorn) this.startHop(this.x, this.z, 1);
    else if (w.roam && roll < q.popcorn + q.wander) { const a = this.rnd() * Math.PI * 2, r = Math.sqrt(this.rnd()) * w.roam * 0.6, s = this.still; this.target = { x: Math.cos(a) * r, z: Math.sin(a) * r }; this.enter('walk'); this.still = s; }
  }

  /** Turn towards a spot; true once roughly facing it. */
  private face(p: Spot, dt: number): boolean {
    const dx = p.x - this.x, dz = p.z - this.z; if (Math.hypot(dx, dz) < 0.01) return true;
    const off = wrap(Math.atan2(dx, dz) - this.yaw); this.yaw = wrap(this.yaw + off * Math.min(1, dt * T.TURN_SPEED)); return Math.abs(off) < 0.25;
  }
  /** Hop towards a spot; true once within `stop` of it. */
  private approach(p: Spot, stop: number, dt: number, speed = 1): boolean {
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); if (d <= stop + 0.02) return true;
    if (!this.face(p, dt)) return false;
    const step = Math.min(T.HOP_LENGTH, d - stop); this.startHop(this.x + (dx / d) * step, this.z + (dz / d) * step, speed); return false;
  }
  private startHop(tx: number, tz: number, speed: number): void { this.hop = { fx: this.x, fz: this.z, tx, tz, t: 0, time: T.HOP_TIME / speed }; }
  private advanceHop(dt: number): void {
    const h = this.hop!; h.t = Math.min(1, h.t + dt / h.time);
    this.x = h.fx + (h.tx - h.fx) * h.t; this.z = h.fz + (h.tz - h.fz) * h.t; this.y = 4 * h.t * (1 - h.t) * T.HOP_HEIGHT;
    if (h.t >= 1) { this.y = 0; this.hop = null; this.pause = T.HOP_PAUSE; this.emit('land'); }
  }
}
