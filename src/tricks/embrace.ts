// Bear: arms out until you put a finger on it. It closes them around the finger, softens the longer you stay, and falls asleep on you.
import * as THREE from 'three';
import { T } from '../tuning';
import { towards, type Cast, type Trick } from './trick';
export class Embrace implements Trick {
  phase: 'come' | 'open' | 'held' | 'asleep' | 'let go' = 'come'; seconds = 0; private t = 0; private beat = 0; private snore = 0; private won = 0; private lean = 0; private finger: { x: number; y: number } | null = null; private v = new THREE.Vector3();
  constructor(private c: Cast) { const w = towards(c), r = Math.min(0.55, c.stage.roam * 0.5); c.pet.brain.act('open', { goal: { x: w.x * r, z: w.z * r, stop: 0.1, speed: 1.1 }, face: c.eye }); c.hint('牠想抱你'); }
  private go(p: Embrace['phase']): void { this.phase = p; this.t = 0; }
  /** Where its chest is on screen, and how tall it looks there. */
  private chest(): { x: number; y: number; tall: number } | null { const { pose, height } = this.c.pet, at = (y: number) => this.c.screen(this.v.set(pose.x, y, pose.z)), top = at(height), foot = at(0); return top && foot ? { x: (top.x + foot.x) / 2, y: (top.y + foot.y) / 2, tall: Math.max(60, Math.hypot(top.x - foot.x, top.y - foot.y)) } : null; }
  private near(x: number, y: number, reach: number): boolean { const p = this.chest(); return !!p && Math.hypot(x - p.x, y - p.y) < p.tall * reach; }
  private invite(text: string): void { this.go('open'); this.c.pet.brain.act('open', { face: this.c.eye }); this.c.hint(text); this.c.sound('voice'); }

  down(x: number, y: number): boolean {
    if (!this.near(x, y, T.HUG_REACH)) return false; this.finger = { x, y }; if (this.phase === 'let go' && this.t < T.LOVE_PAUSE) { this.phase = this.seconds >= T.HUG_MARKS[0] ? 'asleep' : 'held'; return true; } // a finger that only slipped
    this.go('held'); this.seconds = this.won = 0; this.beat = 0.5; this.c.pet.brain.act('embrace', { face: this.c.eye }); this.c.sound('brush', 0.9); this.c.buzz(12); this.c.hint('抱住了，先別放手'); return true;
  }
  move(x: number, y: number): void { if (!this.finger) return; if (this.near(x, y, T.HUG_REACH * 1.5)) this.finger = { x, y }; else this.up(); }
  up(): void { if (!this.finger) return; this.finger = null; this.go('let go'); }

  step(dt: number): void {
    this.t += dt; const { pet, stage } = this.c, b = pet.brain;
    if (this.phase === 'come') { if (b.cue.there && !b.hop && this.t > 0.3) this.invite('手指按在牠身上，不要放開'); }
    else if (this.phase === 'open') { if (this.t > 7) this.invite('手指按在牠身上，不要放開'); }
    else if (this.phase === 'let go') { if (this.t > T.LOVE_PAUSE) this.invite(this.won ? `抱了 ${Math.floor(this.seconds)} 秒。牠還想再抱一次` : '再抱久一點，牠就會睡著'); }
    else {
      this.seconds += dt; if (this.seconds > 1.5 && this.seconds - dt <= 1.5) this.c.feat('first'); const mark = T.HUG_MARKS[this.won], calm = Math.min(1, this.seconds / T.HUG_MARKS[0]);
      if (this.phase === 'held') { this.beat -= dt; if (this.beat < 0) { this.beat = 0.8 + calm * 0.7; this.c.buzz(10); stage.effects.burst('heart', pet.pose.x, pet.height * 0.95, pet.pose.z + 0.25, 1, 0.3); } } // its heart slows down as it relaxes
      else { this.snore -= dt; if (this.snore < 0) { this.snore = 4.2; this.c.sound('snore'); stage.effects.burst('zzz', pet.pose.x + 0.25, pet.height, pet.pose.z + 0.1, 1, 0.05); } }
      if (mark && this.seconds >= mark) { this.won++; if (this.phase === 'held') { this.phase = 'asleep'; this.snore = 0.8; b.act('nestle', { face: this.c.eye }); this.c.sound('voice', 0.88); } this.c.hint(this.won === 1 ? '噓，牠抱著你睡著了' : `抱了 ${mark} 秒，睡得好熟`); this.c.won(mark); }
    }
  }
  /** It leans towards the finger, and further the sleepier it gets. */
  animate(dt: number): void { const p = this.finger && this.chest(), to = p && this.finger ? THREE.MathUtils.clamp((p.x - this.finger.x) / p.tall, -0.5, 0.5) * 0.5 * Math.min(1, 0.4 + this.seconds / T.HUG_MARKS[0]) : 0; this.lean += (to - this.lean) * (1 - Math.exp(-5 * dt)); this.c.pet.anim.roll = this.lean; }
  say(): string { return this.phase === 'asleep' ? '抱著你睡著了' : this.phase === 'held' ? '抱住你了' : '張開手要抱抱'; }
  dispose(): void { this.c.pet.anim.roll = 0; }
}
