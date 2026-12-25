// Koala: walks to a pencil pot, wraps itself around it and sleeps while you work.
import * as THREE from 'three';
import { T } from '../tuning';
import type { Cup } from '../world/marker';
import { discard, ghostCup, pencilPot } from '../world/toys';
import { towards, type Cast, type Trick } from './trick';
export class Hug implements Trick {
  phase: 'arrive' | 'asleep' | 'peek' | 'done' = 'arrive'; private pot: THREE.Object3D; private t = 0; private snore = 1; private x: number; private z: number;
  constructor(private c: Cast, cup: Cup, real: boolean, private onAsleep: () => void, instant = false) {
    this.pot = real ? ghostCup(cup.r, cup.h) : pencilPot(cup.r, cup.h); this.pot.position.set(cup.x, 0, cup.z); c.stage.group.add(this.pot);
    const w = towards(c, cup.x, cup.z), a = Math.atan2(w.x, w.z) - 1.75, d = cup.r + 0.27; this.x = cup.x + Math.sin(a) * d; this.z = cup.z + Math.cos(a) * d; this.face = { x: cup.x, z: cup.z }; // on the pot's left and a touch behind it, cheek turned out, so you see it sleep
    if (instant) { c.pet.place(this.x, this.z, Math.atan2(cup.x - this.x, cup.z - this.z)); this.sleep(); } else c.pet.brain.act('stand', { goal: { x: this.x, z: this.z, stop: 0.03, speed: 1 }, face: this.face });
  }
  private face: { x: number; z: number };
  private sleep(): void { this.phase = 'asleep'; this.t = 0; if (this.c.pet.held) this.c.pet.held.visible = false; this.c.pet.brain.act('hug', { at: { x: this.x, y: 0, z: this.z }, face: this.face }); this.onAsleep(); }
  /** You came back early: one eye opens, then it drifts off again. */
  peek(): void { if (this.phase !== 'asleep') return; this.phase = 'peek'; this.t = 0; this.c.pet.brain.act('stare', { at: { x: this.x, y: 0, z: this.z }, face: this.face }); this.c.sound('voice', 0.9); }
  finish(): void { this.phase = 'done'; this.t = 0; this.c.pet.brain.release(); this.c.pet.brain.cheer(); }
  step(dt: number): void {
    this.t += dt; const b = this.c.pet.brain; if (this.phase === 'arrive' && b.cue.there && !b.hop && this.t > 0.3) this.sleep(); if (this.phase === 'peek' && this.t > 2.4) this.sleep();
    if (this.phase === 'asleep') { this.snore -= dt; if (this.snore < 0) { this.snore = 4.2; this.c.sound('snore'); this.c.stage.effects.burst('zzz', this.x, this.c.pet.height, this.z, 1, 0.05); } }
  }
  down(): boolean { if (this.phase === 'asleep') { this.peek(); return true; } return false; }
  say(): string { return { arrive: '去找東西抱', asleep: '抱著筆筒睡著了', peek: '偷看你有沒有專心', done: '伸了個懶腰' }[this.phase]; }
  dispose(): void { discard(this.pot); if (this.c.pet.held) this.c.pet.held.visible = true; }
}
/** Where the pot stands when there is no real one. */
export const spareCup = (): Cup => ({ x: 0.3, z: -0.05, r: T.CUP_WIDTH_M / 2 / T.SIZES_M[1], h: 0.62 });
