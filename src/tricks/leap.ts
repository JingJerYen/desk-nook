// Dog: throw the ball high and it runs underneath and jumps for it. Tap instead of throwing and it falls for the fake.
import { T } from '../tuning';
import { between, towards, type Cast, type Trick } from './trick';
type Phase = 'ready' | 'chase' | 'leap' | 'return' | 'fetch' | 'fooled';
export class Leap implements Trick {
  phase: Phase = 'ready'; row = 0; best = 0; private t = 0; private land = { x: 0, z: 0 }; private from = { x: 0, z: 0 }; private wait = 2; private playBow = true;
  constructor(private c: Cast) { c.stage.takeBall(true); this.ready(); c.hint('往上滑丟高球。只點一下，是假丟'); }
  private go(p: Phase): void { this.phase = p; this.t = 0; }
  private home(): { x: number; z: number } { const w = towards(this.c), r = Math.min(0.85, this.c.stage.roam * 0.6); return { x: w.x * r, z: w.z * r }; }
  private ready(): void { this.go('ready'); this.wait = between(1.2, 2.4); this.c.pet.brain.act(this.playBow ? 'bow' : 'tilt', { goal: { ...this.home(), stop: 0.15, speed: 1.2 }, face: this.c.eye }); }
  toss(side: number, power: number, tap: boolean): void {
    const { stage, pet } = this.c; if (stage.ball.state !== 'hand' || (this.phase !== 'ready' && this.phase !== 'fooled')) return; const b = pet.brain;
    if (tap) { const w = towards(this.c, b.x, b.z); this.go('fooled'); this.c.sound('whoosh'); b.act('stand', { goal: { x: b.x - w.x * 0.8, z: b.z - w.z * 0.8, stop: 0.05, speed: T.DASH_SPEED }, face: { x: b.x - w.x * 5, z: b.z - w.z * 5 } }); return; }
    this.land = stage.landing(side, power); this.from = { x: b.x, z: b.z }; stage.ball.toss(this.c.hand, this.land, T.LOFT_TIME); this.go('chase'); this.c.sound('whoosh'); b.act('stand', { goal: { ...this.land, stop: 0.04, speed: T.DASH_SPEED }, face: this.c.eye });
  }
  step(dt: number): void {
    this.t += dt; const { stage, pet } = this.c, b = pet.brain, ball = stage.ball;
    if (this.phase === 'ready') { if (b.cue.there && this.t > this.wait) { this.playBow = !this.playBow; this.ready(); if (Math.random() < 0.4) this.c.sound('voice'); } }
    else if (this.phase === 'fooled') { if (this.t > 1.1 && b.cue.pose !== 'tilt') { b.act('tilt', { face: this.c.eye }); this.c.sound('voice', 1.25); this.c.hint('被騙了。牠歪頭看你'); } if (this.t > 2.6) { this.c.hint('往上滑丟高球。只點一下，是假丟'); this.ready(); } }
    else if (this.phase === 'chase') {
      const left = T.LOFT_TIME - this.t, near = Math.hypot(b.x - this.land.x, b.z - this.land.z);
      if (left < 0.15 + T.LEAP_TIME / 2 && left > 0.15 && near < T.LEAP_REACH) { this.go('leap'); this.from2 = { x: b.x, z: b.z }; this.c.sound('pop'); b.act('leap', { at: { x: b.x, z: b.z, y: b.y }, face: this.c.eye }); }
      else if (left <= 0) { this.row = 0; this.c.hint('太遠了，牠撿回來給你'); this.go('fetch'); b.act('stand'); }
    } else if (this.phase === 'leap') {
      const u = Math.min(1, this.t / T.LEAP_TIME), at = b.cue.at!, k = Math.min(1, u * 2); at.y = 4 * u * (1 - u) * T.LEAP_HEIGHT; at.x = this.from2.x + (this.land.x - this.from2.x) * k; at.z = this.from2.z + (this.land.z - this.from2.z) * k;
      if (u >= 0.5 && ball.state === 'flying') { ball.state = 'mouth'; this.scored(at); }
      if (u >= 1) { this.go('return'); pet.anim.land(); this.c.sound('land'); b.act('carry', { goal: { ...this.home(), stop: 0.12, speed: 1.3 }, face: this.c.eye }); }
    } else if (this.phase === 'fetch') {
      if (ball.state === 'resting') { if (!b.cue.goal) b.act('stand', { goal: { x: ball.x, z: ball.z, stop: 0.36, speed: 1.4 } }); else if (b.cue.there && !b.hop) { ball.state = 'mouth'; this.c.sound('squeak'); this.go('return'); b.act('carry', { goal: { ...this.home(), stop: 0.12, speed: 1.2 }, face: this.c.eye }); } }
    } else if (this.phase === 'return' && b.cue.there && !b.hop && this.t > 0.4) { stage.handBack(); this.c.sound('squeak'); this.playBow = false; this.ready(); }
  }
  private from2 = { x: 0, z: 0 };
  private scored(at: { x: number; y: number; z: number }): void {
    const cm = Math.round(Math.hypot(this.land.x - this.from.x, this.land.z - this.from.z) * (this.c.stage.mode === 'ar' ? this.c.stage.group.scale.x : T.SIZES_M[1]) * 100); this.row++; this.best = Math.max(this.best, this.row); this.c.feat('first');
    this.c.sound('catch'); this.c.buzz(20); this.c.stage.effects.burst('star', at.x, at.y + 1, at.z, 6, 0.4); this.c.hint(`連續接到 ${this.row} 次${cm > 4 ? `，這球跑了 ${cm} 公分` : ''}`); if (this.best >= T.LEAPS_TO_WIN && this.row === this.best) this.c.won(this.best);
  }
  say(): string { return { ready: '等你丟球', chase: '衝去接球', leap: '跳起來接球', return: '咬著球跑回來', fetch: '去撿球', fooled: '被假丟騙了' }[this.phase]; }
  dispose(): void { this.c.stage.takeBall(false); this.c.stage.ball.state = 'away'; }
}
