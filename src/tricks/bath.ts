// Capybara: climbs into a mug and soaks. Drop yuzu onto its swaying head and see how high they stack.
import * as THREE from 'three';
import { few } from '../core/words';
import { yuzu } from '../pets/accessories';
import { T } from '../tuning';
import type { Cup } from '../world/marker';
import { discard, ghostCup, mat, mug, water } from '../world/toys';
import { towards, type Cast, type Trick } from './trick';
const HEAD = 0.43, FIRST = 0.905, TALL = 0.15; // head pivot, first yuzu and yuzu height, in the pet's own units
type Phase = 'arrive' | 'crouch' | 'jump' | 'soak' | 'out';
export class Bath implements Trick {
  phase: Phase = 'arrive'; stacked = 0; private t = 0; private time = 0; private size: number; private deep: number; private start = new THREE.Vector3();
  private things = new THREE.Group(); private pool: THREE.Mesh; private paws = new THREE.Group(); private pile: THREE.Group[] = []; private lean = 0; /* how far the top yuzu sits off the head's own middle */ private bubble = 1; private steam = 0;
  private drop: { o: THREE.Group; t: number; from: number; to: number; lost: boolean; v: THREE.Vector3 } | null = null;
  constructor(private c: Cast, private cup: Cup, real: boolean) {
    c.pet.clothes.hat(false); this.size = THREE.MathUtils.clamp((cup.r * 2 * T.BATH_FILL) / 0.62, 0.3, 1.4); this.deep = Math.max(0.01, cup.h - 0.4 * this.size); // chin just above the rim
    this.pool = water(cup.r * 0.9); this.pool.position.y = cup.h * 0.93; this.pool.scale.setScalar(0.001); this.things.position.set(cup.x, 0, cup.z); const tub = real ? ghostCup(cup.r, cup.h) : mug(cup.r, cup.h); tub.rotation.y = real ? 0 : -0.4; this.things.add(tub, this.pool); c.stage.group.add(this.things);
    const brown = mat('#6d4630', 0.9); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14).scale(1.05, 0.75, 1), brown); p.position.set(s * 0.15, 0, 0); this.paws.add(p); } this.paws.visible = false; c.stage.group.add(this.paws);
    const b = c.pet.brain, dx = b.x - cup.x, dz = b.z - cup.z, d = Math.hypot(dx, dz) || 1, r = cup.r + 0.5; b.act('stand', { goal: { x: cup.x + (dx / d) * r, z: cup.z + (dz / d) * r, stop: 0.04, speed: 1 }, face: cup }); c.hint('慢慢來，牠不趕時間');
  }
  private go(p: Phase): void { this.phase = p; this.t = 0; }
  get swayNow(): number { const size = T.BATH_SWAY + T.BATH_SWAY_GROW * this.stacked; return this.phase === 'soak' ? Math.sin((this.time * Math.PI * 2) / T.BATH_SWAY_TIME) * size * Math.min(1, this.t / 2) : 0; }

  step(dt: number): void {
    this.t += dt; this.time += dt; const { pet, sound, stage } = this.c, b = pet.brain, cup = this.cup;
    if (this.phase === 'arrive' && b.cue.there && !b.hop && this.t > 0.2) { this.go('crouch'); b.act('crouch', { face: cup }); }
    else if (this.phase === 'crouch' && this.t > 0.7) { this.go('jump'); this.start.set(b.x, 0, b.z); sound('pop', 0.8); b.act('leap', { at: { x: b.x, y: 0, z: b.z } }); }
    else if (this.phase === 'jump') {
      const u = Math.min(1, this.t / 0.75), at = b.cue.at!; at.x = this.start.x + (cup.x - this.start.x) * u; at.z = this.start.z + (cup.z - this.start.z) * u; at.y = this.deep * u + 4 * u * (1 - u) * (cup.h * 0.55 + 0.35); pet.size = 1 + (this.size - 1) * u;
      if (u >= 1) { this.go('soak'); sound('splash'); this.c.feat('first'); this.c.buzz(20); stage.effects.burst('drop', cup.x, cup.h + 0.1, cup.z, 9, cup.r); b.act('soak', { at: { x: cup.x, y: this.deep, z: cup.z }, face: this.c.eye }); this.c.hint('頭晃到正中間時，點一下放柚子'); }
    } else if (this.phase === 'soak') {
      pet.anim.roll = this.swayNow; if (b.cue.pose === 'glance' && this.stareFor > 0) { this.stareFor -= dt; if (this.stareFor <= 0) b.act('soak', { at: { x: cup.x, y: this.deep, z: cup.z }, face: this.c.eye }); }
      this.bubble -= dt; if (this.bubble < 0) { this.bubble = 0.8 + Math.random() * 1.8; sound('bubble', 0.8 + Math.random() * 0.6); if (Math.random() < 0.12) sound('voice'); } this.steam -= dt; if (this.steam < 0) { this.steam = 0.55; stage.effects.burst('steam', cup.x, cup.h + 0.05, cup.z, 1, cup.r * 0.8); }
      if (this.drop) this.fall(dt);
    }
  }
  private stareFor = 0;
  /** Top of the pile, above the head pivot, in pet units. */
  private get top(): number { return FIRST - HEAD + TALL * (this.stacked + 0.5) + 0.02; }
  press(): void {
    if (this.phase !== 'soak' || this.drop || this.t < 0.6) return; const o = yuzu(), to = this.deep + (HEAD + this.top) * this.size, from = to + 0.9; o.scale.setScalar(this.size); this.c.stage.group.add(o); this.drop = { o, t: 0, from, to, lost: false, v: new THREE.Vector3() }; this.c.sound('whoosh');
  }
  down(): boolean { if (this.phase !== 'soak') return false; this.press(); return true; }
  private fall(dt: number): void {
    const d = this.drop!, cup = this.cup, side = this.c.pet.brain.yaw; d.t += dt;
    if (d.lost) { d.v.y -= 5 * dt; d.o.position.addScaledVector(d.v, dt); d.o.rotation.z += dt * 4; if (d.o.position.y < 0.08 * this.size) { d.o.position.y = 0.08 * this.size; d.v.y *= -0.4; d.v.x *= 0.7; d.v.z *= 0.7; } if (d.t > 2) { d.o.scale.multiplyScalar(Math.exp(-6 * dt)); if (d.t > 2.8) { discard(d.o); this.drop = null; } } return; }
    const u = Math.min(1, d.t / T.YUZU_DROP_TIME); d.o.position.set(cup.x, d.from + (d.to - d.from) * u * u, cup.z); if (u < 1) return;
    const land = Math.sin(this.swayNow) * this.top, off = land - this.lean; // yuzu always fall down the middle of the mug; seen from the swaying head that is a different spot each time
    if (Math.abs(off) < T.YUZU_GRIP) {
      this.stacked++; discard(d.o); this.drop = null; const o = yuzu(); this.lean = land; this.c.pet.pin(o, land, FIRST + TALL * this.stacked, 0.02); this.pile.push(o); this.c.sound('plop', 0.85 + this.stacked * 0.12); this.c.buzz(15); this.c.stage.effects.burst('heart', cup.x, d.to + 0.1, cup.z, 1, 0.1);
      this.c.hint(this.stacked >= T.YUZU_TO_WIN ? `疊了 ${this.stacked} 顆，牠完全不在意` : `疊了 ${this.stacked} 顆，再來`); if (this.stacked >= T.YUZU_TO_WIN) this.c.won(this.stacked);
    } else { d.lost = true; d.t = 0; const s = Math.sign(off) || 1; d.v.set(Math.cos(side) * s * 0.9, 0.9, -Math.sin(side) * s * 0.9); this.c.sound('bounce'); this.c.hint(this.stacked ? `滑掉一顆，還有 ${this.stacked} 顆` : '沒放準，等牠晃到中間'); this.stareFor = 1.1; this.c.pet.brain.act('glance', { at: { x: cup.x, y: this.deep, z: cup.z }, face: this.c.eye }); }
  }
  animate(dt: number): void {
    const soak = this.phase === 'soak', p = this.c.pet.pose, k = this.pool.scale.x; this.pool.scale.setScalar(k + ((soak || this.phase === 'jump' ? 1 : 0.001) - k) * Math.min(1, dt * 5)); this.pool.position.y = this.cup.h * 0.93 + Math.sin(this.time * 2.2) * 0.004;
    this.paws.visible = soak; if (soak) { this.paws.position.set(this.cup.x + Math.sin(p.yaw) * this.cup.r * 0.97, this.cup.h + 0.02 * this.size, this.cup.z + Math.cos(p.yaw) * this.cup.r * 0.97); this.paws.rotation.y = p.yaw; this.paws.scale.setScalar(this.size); }
  }
  say(): string { return this.stacked ? `頂了${few(this.stacked)}顆柚子` : this.phase === 'soak' ? '在泡澡' : '準備泡澡'; }
  dispose(): void {
    const { pet, stage } = this.c, inside = this.phase === 'soak' || this.phase === 'jump', w = towards(this.c, this.cup.x, this.cup.z), out = this.cup.r + 0.6; for (const o of this.pile) discard(o); if (this.drop) discard(this.drop.o); discard(this.things); discard(this.paws); pet.anim.roll = 0; pet.size = 1; pet.clothes.hat(true);
    if (inside) { pet.place(this.cup.x + w.x * out, this.cup.z + w.z * out, Math.atan2(w.x, w.z)); this.c.sound('shake'); stage.effects.burst('drop', pet.brain.x, 0.5, pet.brain.z, 8, 0.35); }
  }
}
