// What is special about each piece of furniture while a pet is on it: it jiggles, hides, swings or drops a fruit. Lounge does the coming and going.
import * as THREE from 'three';
import type { FurnitureId } from '../core/furniture';
import type { Seat } from '../pets/lounging';
import type { Pose } from '../pets/poses';
import { T } from '../tuning';
import { SWING_TOP, TREE_FRUIT, type Furniture } from '../world/furniture';
import { between, type Cast } from './trick';
const { sin, cos, sign, max, min, exp, random, hypot } = Math;
/** Where it is being used: in the nook or out on the desk, and what becomes of the lamp and the diary there. */
export interface Place { home: boolean; lit(): boolean; light(on: boolean): void; used(): void }

export abstract class Play {
  /** Added to the seat, seen from the piece: how far the pet has moved from it, how far it tips, and which way it faces. */
  dx = 0; dy = 0; dz = 0; tip = 0; turn: number;
  abstract pose: Pose; abstract hint: string; abstract say: string;
  /** `at` is the seat in stage units. */
  constructor(protected c: Cast, protected piece: Furniture, protected seat: Seat, protected place: Place, protected at: THREE.Vector3) { this.turn = seat.turn; }
  /** It has just sat down. */
  enter(): void { this.place.used(); }
  abstract step(dt: number): void;
  /** A tap on the piece or the pet. True when that makes the pet get up. */
  abstract tap(): boolean;
  /** A finger moves across, in parts of the screen. */
  drag(_dx: number, _dy: number): void {}
  /** Shows on the piece what `step` worked out. */
  animate(_dt: number): void {}
  /** The pet has left: things come to rest. */
  fade(_dt: number): void {}
  rest(): void {}
  protected get top(): number { return this.at.y + this.dy + this.c.pet.height * this.c.pet.size; }
  protected puff(kind: 'heart' | 'note' | 'star' | 'zzz' | 'steam', n = 1, spread = 0.15): void { this.c.stage.effects.burst(kind, this.at.x + this.dx, this.top + 0.08, this.at.z + 0.15, n, spread); }
}

/** Asleep as soon as it is in. The capybara takes it for a hot spring. */
class Donut extends Play {
  pose: Pose = 'nest'; hint = this.place.home ? '噓，睡著了。點一下叫牠起床' : '噓，睡著了'; say = '在甜甜圈床睡著了'; private snore = 1.4; private z = 0.5; private up = 0;
  step(dt: number): void {
    if (this.up > 0) { this.up -= dt; if (this.up <= 0) { this.pose = 'nest'; this.c.hint(this.hint); } return; } const spa = this.c.pet.species === 'capybara';
    this.snore -= dt; if (this.snore < 0) { this.snore = 4.2; this.c.sound('snore'); } this.z -= dt; if (this.z < 0) { this.z = spa ? 0.7 : 1.5; this.puff(spa ? 'steam' : 'zzz', 1, spa ? 0.3 : 0.05); }
  }
  tap(): boolean { if (this.place.home) return true; this.up = 2.2; this.pose = 'glance'; this.c.pet.anim.poke(); this.c.sound('voice', 0.9); this.c.hint('醒了一下，又想睡了'); return false; }
}
/** A spring with very little to slow it down. */
class Pudding extends Play {
  pose: Pose = 'sit'; hint = '戳一下布丁'; say = '坐在布丁椅上晃'; private s = 0; private v = -1.6; private lean = 0; private lv = 0; private next = 2.5; private pokes = 0;
  private spring(dt: number, damp: number): void { const K = T.PUDDING_STIFF; this.v += (-K * this.s - damp * this.v) * dt; this.s = max(-0.2, min(0.24, this.s + this.v * dt)); this.lv += (-K * 0.6 * this.lean - damp * this.lv) * dt; this.lean += this.lv * dt; }
  step(dt: number): void { this.spring(dt, T.PUDDING_DAMP); this.dy = -this.s * this.seat.y; this.dx = -this.lean * this.seat.y; this.next -= dt; if (this.next < 0) { this.next = between(2.6, 5); this.shove(0.7); } }
  private shove(k: number): void { this.v += k; this.lv += (random() < 0.5 ? -1 : 1) * k * 0.45; }
  tap(): boolean { this.shove(T.PUDDING_POKE); this.next = 5; this.c.sound('plop'); this.c.sound('squeak'); this.c.buzz(12); this.c.pet.anim.poke(); if (++this.pokes % 3 === 0) { this.c.sound('voice', 1.1); this.puff('heart', 2); } this.c.hint('抖抖抖'); return false; }
  drag(dx: number, dy: number): void { this.lv += dx * 14; this.v += Math.abs(dy) * 6; }
  animate(): void { const m = this.piece.moving!; m.scale.set(1 + this.s * 0.5, 1 - this.s, 1 + this.s * 0.5); m.rotation.z = this.lean; }
  fade(dt: number): void { this.spring(dt, 5); }
  rest(): void { const m = this.piece.moving!; m.scale.set(1, 1, 1); m.rotation.z = 0; }
}
/** On and off as often as you like. The pet enjoys the warm light. */
class Lamp extends Play {
  pose: Pose = this.place.lit() ? 'gaze' : 'stand'; hint = '點一下蘑菇燈'; private warm = 2;
  get say(): string { return this.place.lit() ? '靠著蘑菇燈取暖' : '等你開燈'; }
  step(dt: number): void { if (!this.place.lit()) return; this.warm -= dt; if (this.warm < 0) { this.warm = between(4, 7); this.puff('heart'); } }
  tap(): boolean { const on = !this.place.lit(); this.place.light(on); this.pose = on ? 'gaze' : 'stand'; this.c.sound('tap'); this.c.pet.anim.poke(); if (on) { this.c.sound('pop'); this.c.sound('voice'); this.warm = 1; } this.c.hint(on ? '亮了，牠靠過來了' : '關燈了，再點一下會亮'); return false; }
}
/** Down with only the ears out, up for a look, and down again. Knock, and it does the other thing at once. */
class Box extends Play {
  pose: Pose = 'hide'; hint = '敲敲箱子看看'; private up = false; private t = 1.8; private lift = 0; private air = 1;
  get say(): string { return this.up ? '從紙箱探出頭來' : '躲在紙箱裡'; }
  private show(up: boolean): void { this.up = up; this.pose = up ? 'peek' : 'hide'; this.turn = up ? 0 : this.seat.turn; this.t = up ? between(T.BOX_PEEK_MIN, T.BOX_PEEK_MAX) : between(T.BOX_HIDE_MIN, T.BOX_HIDE_MAX); this.c.sound('rustle'); }
  step(dt: number): void { this.t -= dt; if (this.t < 0) this.show(!this.up); this.lift += ((this.up ? this.seat.rise : 0) - this.lift) * (1 - exp(-10 * dt)); this.air = min(1, this.air + dt / 0.5); this.dy = this.lift + 4 * this.air * (1 - this.air) * 0.3; }
  tap(): boolean {
    this.c.sound('land'); this.c.buzz(10); if (this.up) { this.show(false); this.c.sound('pop'); this.c.hint('躲回去了'); return false; }
    this.show(true); this.t = 2.4; this.air = 0; this.c.sound('voice', 1.12); this.puff('star', 3, 0.3); this.c.hint('找到了！'); return false;
  }
}
/** A pendulum: every push adds to the swing it already has. */
class Swing extends Play {
  pose: Pose = 'ride'; hint = '手指往前推，盪高一點'; private a = 0.02; private w = 0.5; private joy = false; private high = 0; readonly long = SWING_TOP - this.seat.y;
  get say(): string { return this.joy ? '盪鞦韆盪得好高' : '在盪鞦韆'; }
  /** How far out it will go with what it has now. */
  private get reach(): number { return hypot(this.a, this.w / Math.sqrt(T.SWING_PULL)); }
  private move(dt: number, damp: number): void {
    const before = sign(this.w); this.w += (-T.SWING_PULL * sin(this.a) - damp * this.w) * dt; this.a += this.w * dt; const r = this.reach; if (r > T.SWING_MAX) { this.w *= T.SWING_MAX / r; this.a *= T.SWING_MAX / r; }
    if (before !== sign(this.w) && this.joy) { this.c.sound('whoosh'); if (this.a < 0) { this.puff('note', 2, 0.25); if (random() < 0.5) this.c.sound('voice', 1.15); } } // at the top of each swing
  }
  step(dt: number): void { this.move(dt, T.SWING_DAMP); if (this.reach < 0.16) this.w += sign(this.w || 1) * 0.5 * dt; const joy = this.reach > (this.joy ? T.SWING_JOY * 0.75 : T.SWING_JOY); if (joy !== this.joy) { this.joy = joy; this.pose = joy ? 'whee' : 'ride'; this.c.hint(joy ? '好高！' : this.hint); if (joy && this.high++ === 0) this.puff('heart', 3, 0.3); } this.tip = this.a; this.dy = this.long * (1 - cos(this.a)); this.dz = -this.long * sin(this.a); }
  private push(k: number): void { this.w += sign(this.w || -1) * k; }
  tap(): boolean { this.push(T.SWING_TAP); this.c.sound('whoosh'); this.c.pet.anim.poke(); return false; }
  drag(dx: number, dy: number): void { this.push(hypot(dx, dy) * T.SWING_PUSH); }
  animate(): void { this.piece.moving!.rotation.x = this.a; }
  fade(dt: number): void { this.move(dt, 2.4); this.joy = false; }
  rest(): void { this.piece.moving!.rotation.x = 0; }
}
interface Fruit { o: THREE.Object3D; hang: THREE.Vector3; now: 'on' | 'fall' | 'roll' | 'grow'; t: number; from: THREE.Vector3; v: THREE.Vector3 }
/** Shake it and a yuzu drops, always onto the head below. */
class Tree extends Play {
  private calm: Pose = this.c.pet.species === 'koala' ? 'hug' : 'shade'; pose: Pose = this.calm; hint = '搖一搖樹，柚子會掉下來'; private s = 0; private v = 0; private shaken = 0; private ouch = 0; private hits = 0; private swish = 0; private crown = this.piece.moving!;
  private fruit: Fruit[] = this.piece.loose.map((o, i) => ({ o, hang: new THREE.Vector3(...TREE_FRUIT[i]), now: 'on', t: 0, from: new THREE.Vector3(), v: new THREE.Vector3() }));
  get say(): string { return this.hits ? '被柚子打到頭' : this.calm === 'hug' ? '抱著柚子樹' : '在柚子樹下等柚子'; }
  enter(): void { if (this.c.pet.held) this.c.pet.held.visible = this.calm !== 'hug'; }
  private get head(): THREE.Vector3 { const p = this.c.pet, f = p.brain.nose || (p.species === 'guinea' ? 0.16 : 0.02); return new THREE.Vector3(this.seat.x + sin(this.turn) * f, this.seat.y + p.height * 0.98, this.seat.z + cos(this.turn) * f); }
  private shake(k: number): void {
    this.v += k * 2.4 * (random() < 0.5 ? -1 : 1); this.shaken += k; this.swish -= k; if (this.swish < 0) { this.swish = 0.5; this.c.sound('rustle'); const g = this.piece.group.localToWorld(new THREE.Vector3(0, 1.15, 0.3)); this.c.stage.group.worldToLocal(g); this.c.stage.effects.burst('crumb', g.x, g.y, g.z, 4, 0.5, '#7DB58B'); }
    const next = this.shaken >= T.TREE_SHAKES && !this.fruit.some((f) => f.now === 'fall') ? this.fruit.find((f) => f.now === 'on') : null; if (!next) return; this.shaken = 0; this.piece.group.updateMatrixWorld(true); this.piece.group.attach(next.o); next.now = 'fall'; next.t = 0; next.from.copy(next.o.position); this.c.sound('pop');
  }
  tap(): boolean { this.shake(1); this.c.buzz(10); return false; }
  drag(dx: number, dy: number): void { this.shake(hypot(dx, dy) * 3); }
  private sway(dt: number, damp: number): void { this.v += (-120 * this.s - damp * this.v) * dt; this.s = max(-0.16, min(0.16, this.s + this.v * dt)); }
  step(dt: number): void {
    this.sway(dt, 4); this.shaken = max(0, this.shaken - dt * 0.35); if (this.ouch > 0) { this.ouch -= dt; if (this.ouch <= 0) this.pose = this.calm; }
    for (const f of this.fruit) this.fall(f, dt);
  }
  private fall(f: Fruit, dt: number): void {
    f.t += dt; const p = f.o.position;
    if (f.now === 'fall') { const to = this.head, y = f.from.y - 0.5 * T.FRUIT_GRAVITY * f.t * f.t, u = min(1, (f.from.y - y) / (f.from.y - to.y)); p.set(f.from.x + (to.x - f.from.x) * u, y, f.from.z + (to.z - f.from.z) * u); if (u >= 1) { f.now = 'roll'; f.t = 0; f.v.set((random() < 0.5 ? -1 : 1) * between(0.35, 0.6), 1.25, between(0.35, 0.6)); this.bonk(); } }
    else if (f.now === 'roll') { f.v.y -= T.FRUIT_GRAVITY * dt; p.addScaledVector(f.v, dt); f.o.rotation.z -= f.v.x * dt * 11; f.o.rotation.x += f.v.z * dt * 11; if (p.y < 0.08) { p.y = 0.08; if (f.v.y < -0.8) this.c.sound('bounce'); f.v.y *= -0.35; const k = exp(-3 * dt); f.v.x *= k; f.v.z *= k; } if (f.t > T.FRUIT_BACK - 0.4) f.o.scale.setScalar(max(0.01, (T.FRUIT_BACK - f.t) / 0.4)); if (f.t > T.FRUIT_BACK) this.regrow(f); }
    else if (f.now === 'grow') { const k = min(1, f.t / 0.8); f.o.scale.setScalar(max(0.01, k * (2 - k))); if (k === 1) f.now = 'on'; }
  }
  private regrow(f: Fruit): void { this.crown.add(f.o); f.o.position.copy(f.hang); f.o.rotation.set(0, 0, 0); f.now = 'grow'; f.t = 0; }
  private bonk(): void { const p = this.c.pet; this.hits++; if (this.hits === 1) this.place.used(); this.c.sound('bounce'); this.c.sound('voice', p.species === 'capybara' ? 0.9 : 1.15); this.c.buzz(35); p.anim.poke(); this.puff('star', 4, 0.25); const same = p.species === 'capybara'; if (!same) { this.pose = 'bonk'; this.ouch = 1.4; } this.c.hint(same ? '打到頭了，牠完全不在意' : ['咚！打到頭了', '又一顆！', '牠抬頭看著你'][(this.hits - 1) % 3]); }
  animate(): void { this.crown.rotation.z = this.s; this.crown.rotation.x = this.s * 0.3; }
  fade(dt: number): void { this.sway(dt, 8); for (const f of this.fruit) this.fall(f, dt); }
  rest(): void { for (const f of this.fruit) { this.regrow(f); f.now = 'on'; f.o.scale.setScalar(1); } this.crown.rotation.set(0, 0, 0); if (this.c.pet.held) this.c.pet.held.visible = true; }
}
const PLAY: Record<FurnitureId, new (...a: ConstructorParameters<typeof Play>) => Play> = { donut: Donut, pudding: Pudding, lamp: Lamp, box: Box, swing: Swing, tree: Tree };
export const playOn = (id: FurnitureId, ...a: ConstructorParameters<typeof Play>): Play => new PLAY[id](...a);
