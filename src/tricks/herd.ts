// Guinea pigs: rub a plastic bag, on screen or in real life, and three of them come running in a line for hay.
import { RICE, SESAME } from '../pets/coat';
import { Pet } from '../pets/pet';
import { T } from '../tuning';
import { discard, hay } from '../world/toys';
import type { Ear } from '../audio/ear';
import type { Object3D } from 'three';
import { towards, type Cast, type Trick } from './trick';
type Phase = 'listen' | 'run' | 'beg' | 'feast' | 'full';
export class Herd implements Trick {
  readonly low = 0.45;
  phase: Phase = 'listen'; level = 0; rounds = 0; private t = 0; private fresh = 0; private friends: Pet[] = []; private hay: Object3D | null = null; private squeal = 0; private perked = false; private gone = false; private late: number[] = [];
  constructor(private c: Cast, readonly ear: Ear, layers: () => number) {
    this.friendLayers = layers; c.pet.brain.act('stand', { goal: { ...this.seat(0, 0.2), stop: 0.1, speed: 1 }, face: c.eye }); c.hint('搓一搓畫面上的塑膠袋');
    void Promise.all([SESAME, RICE].map((coat) => Pet.load('guinea', (e) => { if (e === 'land') c.sound('land', coat === RICE ? 1.4 : 1.15); }, coat))).then((p) => { if (this.gone) { p.forEach((q) => q.dispose()); return; } this.friends = p; for (const q of p) { q.root.visible = false; q.setLayers(Math.min(8, layers())); c.stage.group.add(q.root); } }).catch((e) => console.warn('friends stayed home', e));
  }
  private friendLayers: () => number;
  setLayers(): void { for (const p of this.friends) p.setLayers(Math.min(8, this.friendLayers())); }
  private get all(): Pet[] { return [this.c.pet, ...this.friends]; }
  /** Places in the queue at the front of the desk: middle, then either side. `back` steps away from the player. */
  private seat(i: number, back = 0): { x: number; z: number } { const w = towards(this.c), r = Math.min(0.95, this.c.stage.roam * 0.65) - back, s = [0, -0.72, 0.7][i]; return { x: w.x * r + w.z * s, z: w.z * r - w.x * s }; }
  private go(p: Phase): void { this.phase = p; this.t = 0; }
  /** Rubbing the bag on screen, in screen widths. */
  rub(distance: number): void { this.excite(distance * T.RUSTLE_PER_UNIT); }
  private excite(by: number, lasting = 0.5): void { if (this.phase === 'feast' || this.phase === 'full' || by <= 0) return; this.level = Math.min(1, this.level + by); this.fresh = Math.max(this.fresh, lasting); }

  step(dt: number): void {
    this.t += dt; this.fresh -= dt; this.squeal -= dt; const heard = this.ear.hear(dt); if (heard) { this.excite(heard * T.RUSTLE_MIC_PER_SECOND * dt, 0.15); this.c.stage.effects.live < 6 && Math.random() < dt * 4 && this.c.stage.effects.burst('note', this.c.pet.pose.x, this.c.pet.height + 0.1, this.c.pet.pose.z, 1, 0.1); }
    if (this.fresh <= 0 && this.phase !== 'feast' && this.phase !== 'full') this.level = Math.max(0, this.level - T.RUSTLE_FADE * dt); const b = this.c.pet.brain;
    if (this.phase === 'listen') {
      if (this.level > T.PERK_AT && !this.perked) { this.perked = true; b.act('perk', { face: this.c.eye }); this.c.sound('voice'); this.c.hint('牠聽到了！繼續搓'); } if (this.level < 0.03 && this.perked && this.fresh <= 0) { this.perked = false; b.act('stand', { face: this.c.eye }); }
      if (this.level > T.HERD_AT && this.friends.length) this.stampede();
    } else if (this.phase === 'run') {
      this.friends.forEach((p, i) => { if (this.late[i] > 0 && this.t > this.late[i]) { this.late[i] = 0; p.root.visible = true; p.brain.act('stand', { goal: { ...this.seat(i + 1), stop: 0.05, speed: 1.9 }, face: this.c.eye }); this.voice(i + 1); } });
      if (this.t > 1 && this.late.every((l) => !l) && this.all.every((p) => p.brain.cue.there && !p.brain.hop)) { this.go('beg'); this.all.forEach((p) => p.brain.act('perk', { face: this.c.eye })); this.c.hint('三隻都到了，再搓就開飯'); this.c.feat('first'); }
    } else if (this.phase === 'beg') {
      if (this.fresh > 0) for (const p of this.all) if (!p.brain.hop && Math.random() < dt * 2.2) p.brain.bounce(); if (this.fresh > 0 && this.squeal <= 0) { this.squeal = this.ear.on ? 1.9 : 0.7; this.voice(Math.floor(Math.random() * 3)); }
      if (this.level >= 1) this.serve();
    } else if (this.phase === 'feast') {
      if (Math.random() < dt * 6) this.c.sound('munch', 1.15); const h = this.hay!, k = Math.max(0.02, 1 - this.t / 4.2); h.scale.set(k ** 0.5, k ** 0.7, k ** 0.5); if (Math.random() < dt * 5) this.c.stage.effects.burst('crumb', h.position.x, 0.1, h.position.z, 1, 0.15);
      if (this.t > 4.2) { discard(h); this.hay = null; this.go('full'); this.rounds++; for (const p of this.all) { p.brain.release(); p.brain.cheer(); } this.voice(0); this.c.won(this.rounds); this.c.hint('吃飽了，開心到整隻彈起來'); }
    } else if (this.phase === 'full' && this.t > 3) { this.level = 0; this.perked = false; this.c.clear(null); this.go('listen'); this.all.forEach((p, i) => p.brain.act('stand', { goal: { ...this.seat(i, 0.2), stop: 0.1, speed: 1 }, face: this.c.eye })); this.c.hint('再搓一次，牠們還吃得下'); }
    for (const p of this.friends) if (p.root.visible) p.step(dt, this.c.stage.around);
  }
  private voice(i: number): void { this.c.sound('voice', [1, 0.86, 1.28][i]); }
  private stampede(): void {
    this.go('run'); this.c.hint('來了來了'); const w = towards(this.c), r = Math.min(this.c.stage.roam, 1.7); this.c.pet.brain.act('stand', { goal: { ...this.seat(0), stop: 0.05, speed: 1.8 }, face: this.c.eye }); this.voice(0);
    if (!this.friends[0].root.visible) this.friends.forEach((p, i) => { const s = 0.5 - i * 0.9; p.place(-w.x * r + w.z * s, -w.z * r - w.x * s, Math.atan2(w.x, w.z)); }); this.late = [0.25, 0.6];
  }
  private serve(): void { this.go('feast'); this.c.clear('panel'); const s = this.seat(0, -0.42), h = (this.hay = hay()); h.position.set(s.x, 0, s.z); h.scale.setScalar(0.1); this.c.stage.group.add(h); this.c.sound('rustle'); this.c.buzz(20); this.c.hint('開飯'); this.all.forEach((p, i) => { const a = this.seat(i), k = i ? 0.62 : 0.36, d = Math.hypot(s.x - a.x, s.z - a.z); p.brain.act('nibble', { goal: { x: s.x + ((a.x - s.x) / d) * (k - 0.02), z: s.z + ((a.z - s.z) / d) * (k - 0.02), stop: 0.04, speed: 1.3 }, face: s }); }); }
  animate(dt: number, alpha: number): void { for (const p of this.friends) if (p.root.visible) p.animate(dt, alpha, this.c.eye); }
  say(): string { return { listen: '在聽塑膠袋的聲音', run: '和芝麻、米粒衝過來', beg: '和芝麻、米粒等開飯', feast: '和芝麻、米粒一起吃', full: '和芝麻、米粒都吃飽了' }[this.phase]; }
  dispose(): void { this.gone = true; this.ear.close(); for (const p of this.friends) { p.root.removeFromParent(); p.dispose(); } if (this.hay) discard(this.hay); }
}
