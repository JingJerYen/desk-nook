// Cat: slides something towards the edge, holding your gaze, until it drops. Catch it on the screen.
import * as THREE from 'three';
import { SWIPE_HIT, SWIPE_TIME } from '../pets/poses';
import { T } from '../tuning';
import type { Edge } from '../world/marker';
import { discard, ghostDesk, PUSHABLE } from '../world/toys';
import { between, type Cast, type Trick } from './trick';
type Phase = 'arrive' | 'stare' | 'swipe' | 'teeter' | 'fall' | 'caught' | 'gone';
export class Push implements Trick {
  readonly low = 0.75;
  phase: Phase = 'arrive'; caught = 0; private tries = 0; private t = 0; private wait = 1; private feint = false; private left: number = T.PUSH_START; private slideTo: number = T.PUSH_START; private side = 0;
  private thing: THREE.Group; private wall = ghostDesk(); private drop = 0; private speed = 0; private turn = 0; private finger: { x: number; y: number } | null = null; private at = new THREE.Vector3(); private aim = { x: innerWidth / 2, y: innerHeight - T.CATCH_FLOOR };
  constructor(private c: Cast, private e: Edge, solidDesk: boolean) {
    this.thing = this.make(); this.wall.position.set(e.x, 0, e.z); this.wall.rotation.y = Math.atan2(e.nx, e.nz); if (!solidDesk) c.stage.group.add(this.wall); this.arrive(); c.hint(`${this.count()}　東西掉落時，用手指點圈圈`);
  }
  private count(): string { return `接住 ${Math.min(this.caught, T.CATCHES_TO_WIN)}／${T.CATCHES_TO_WIN}`; }
  private make(): THREE.Group { const g = PUSHABLE[this.tries % PUSHABLE.length].make(); g.rotation.order = 'YXZ'; this.c.stage.group.add(g); return g; }
  private get what(): string { return PUSHABLE[this.tries % PUSHABLE.length].name; }
  /** A spot `d` in from the edge, `s` along it. */
  private spot(d: number, s = this.side): { x: number; z: number } { const { x, z, nx, nz } = this.e; return { x: x - nx * d + nz * s, z: z - nz * d - nx * s }; }
  private go(p: Phase): void { this.phase = p; this.t = 0; this.c.clear(this.loose ? 'all' : null); if (!this.loose) this.c.target(null); } // on a real desk the edge is often right behind the buttons
  /** Over the edge or about to be: the moment to catch it. */
  private get loose(): boolean { return this.phase === 'teeter' || this.phase === 'fall'; }
  private behind(): { x: number; z: number; stop: number; speed: number } { return { ...this.spot(this.left + T.PUSH_GAP), stop: 0.03, speed: 1.2 }; }
  private arrive(): void { this.go('arrive'); this.c.pet.brain.act('stand', { goal: this.behind(), face: this.spot(-3) }); }
  private stare(): void { this.go('stare'); this.wait = between(T.STARE_MIN, T.STARE_MAX); this.c.pet.brain.act('stare', { goal: this.behind(), face: this.spot(-3) }); }

  step(dt: number): void {
    this.t += dt; const b = this.c.pet.brain, was = this.left;
    if (this.phase === 'arrive' && b.cue.there && !b.hop) { this.stare(); this.c.sound('voice'); }
    else if (this.phase === 'stare' && b.cue.there && this.t > this.wait) { this.feint = Math.random() < T.FEINT_CHANCE; this.go('swipe'); b.act('swipe', { face: this.spot(-3) }); }
    else if (this.phase === 'swipe') {
      if (this.t >= SWIPE_HIT && this.t - dt < SWIPE_HIT) { if (this.feint) { b.act('stare', { face: this.spot(-3) }); this.stare(); return; } this.slideTo = Math.max(-0.04, this.left - T.PUSH_STEP); this.c.sound('scrape'); }
      if (this.t > SWIPE_TIME && this.phase === 'swipe') { if (this.left <= 0.01) { this.go('teeter'); this.c.sound('pop'); this.c.buzz(20); this.c.hint('要掉了！用手指點圈圈'); } else this.stare(); }
    } else if (this.phase === 'teeter') { this.turn = (this.t / T.TEETER_TIME) ** 2 * 1.1 + Math.sin(this.t * 30) * 0.05; if (this.t > T.TEETER_TIME) { this.go('fall'); this.c.sound('fall'); this.c.feat('first'); this.speed = 0.2; b.act('peer', { goal: { ...this.spot(0.34), stop: 0.03, speed: 1.3 }, face: this.spot(-3) }); } }
    else if (this.phase === 'fall') { this.speed += T.FALL_GRAVITY * dt; this.drop += this.speed * dt; this.turn += 3.2 * dt; if (this.drop > T.FALL_DEPTH) { this.go('gone'); this.c.sound('thud'); this.thing.visible = false; b.act('stare', { face: this.spot(-3) }); this.c.hint(`${this.count()}　掉下去了，牠很滿意`); } }
    else if (this.phase === 'caught' && this.t > 1.2) this.next(); else if (this.phase === 'gone' && this.t > 1.5) this.next();
    if (this.left !== this.slideTo) { this.left += (this.slideTo - this.left) * Math.min(1, dt * 14); if (Math.abs(was - this.left) < 1e-4) this.left = this.slideTo; }
    if (this.loose) { this.follow(); this.c.target(this.aim); if (this.finger) this.reach(this.finger.x, this.finger.y); }
  }
  private next(): void {
    this.c.hint(`${this.count()}　東西掉落時，用手指點圈圈`);
    if (this.caught >= T.CATCHES_TO_WIN && this.phase === 'caught') { this.c.hint('牠認輸了。再玩一次也可以'); this.caught = 0; }
    this.tries++; discard(this.thing); this.thing = this.make(); this.left = this.slideTo = T.PUSH_START; this.drop = this.turn = 0; this.side = between(-0.25, 0.25); this.c.sound('pop'); const p = this.spot(this.left); this.c.stage.effects.burst('fluff', p.x, 0.12, p.z, 3, 0.12); this.arrive();
  }
  private place(out: THREE.Vector3): THREE.Vector3 { const p = this.spot(this.left - (this.loose ? this.turn * 0.09 : 0)); return out.set(p.x, -this.drop, p.z); }

  /** Where on the screen to catch it. A phone held flat loses sight of the thing early, so the spot waits at the bottom of the screen. */
  private follow(): void { const s = this.c.screen(this.place(this.at).setY(this.at.y + 0.1)); if (s) this.aim = { x: Math.min(innerWidth - 50, Math.max(50, s.x)), y: Math.min(innerHeight - T.CATCH_FLOOR, s.y) }; }
  /** Is the finger on the thing while it falls? */
  private reach(x: number, y: number): void {
    if (!this.loose || Math.hypot(this.aim.x - x, this.aim.y - y) > T.CATCH_PX) return;
    this.caught++; this.go('caught'); this.c.sound('catch'); this.c.buzz(25); this.c.stage.effects.burst('star', this.at.x, this.at.y + 0.2, this.at.z, 5, 0.25); this.c.pet.brain.act('tilt', { face: this.spot(-3) });
    if (this.caught >= T.CATCHES_TO_WIN) { this.c.won(this.tries + 1); this.c.hint(`${this.count()}　三次都被你接住`); this.c.sound('voice', 0.85); } else this.c.hint(`${this.count()}　接到了！`);
  }
  down(x: number, y: number): boolean {
    this.finger = { x, y }; this.reach(x, y); if (this.phase === 'caught' || this.loose) return true;
    const s = this.c.screen(this.place(this.at).setY(0.1)); // tapping the thing while it is still safe slides it back, to the cat's disbelief
    if (s && Math.hypot(s.x - x, s.y - y) < T.CATCH_PX * 0.7 && this.phase === 'stare' && this.left < T.PUSH_START - 0.05) { this.slideTo = Math.min(T.PUSH_START, this.left + T.PUSH_STEP); this.c.sound('scrape'); this.go('stare'); this.wait = 1.4; this.c.pet.brain.act('tilt', { goal: { ...this.spot(this.slideTo + T.PUSH_GAP), stop: 0.03, speed: 1.2 }, face: this.spot(-3) }); return true; }
    const drop = this.c.screen(this.at.set(this.spot(0).x, 0.1, this.spot(0).z)); if (drop && Math.hypot(drop.x - x, drop.y - y) < T.CATCH_PX) return true; // a finger waiting at the edge is ready to catch, not petting
    this.finger = null; return false;
  }
  move(x: number, y: number): void { if (this.finger) this.finger = { x, y }; }
  up(): void { this.finger = null; }

  animate(dt: number): void {
    const g = this.thing, e = this.e; if (this.phase === 'caught') { g.position.lerp(this.c.hand, 1 - Math.exp(-10 * dt)); g.rotation.y += dt * 4; g.rotation.x *= Math.exp(-6 * dt); g.scale.setScalar(Math.max(0.01, Math.min(0.65, (1.2 - this.t) * 5))); return; }
    this.place(g.position); g.rotation.set(this.turn, Math.atan2(e.nx, e.nz), 0); g.scale.setScalar(Math.min(1, g.scale.x + dt * 4)); if (this.phase === 'arrive' && this.t < 0.05) g.scale.setScalar(0.05); g.traverse((o) => { o.castShadow = this.phase !== 'fall'; });
  }
  say(): string { const it = this.what; return this.phase === 'caught' ? `推的${it}被接住了` : this.loose || this.phase === 'gone' ? `把${it}推下桌` : `想把${it}推下去`; }
  dispose(): void { this.c.target(null); discard(this.thing); discard(this.wall); }
}
