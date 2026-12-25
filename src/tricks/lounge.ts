// A pet uses a piece of furniture: walks over, hops in, stays a while and hops out again. The same at home and on the desk; plays.ts knows what each piece does.
import * as THREE from 'three';
import type { FurnitureId } from '../core/furniture';
import { seatOf, type Seat } from '../pets/lounging';
import type { Pose } from '../pets/poses';
import { T } from '../tuning';
import { reach, type Furniture } from '../world/furniture';
import type { Ground } from '../world/home';
import { discard } from '../world/toys';
import { playOn, type Place, type Play } from './plays';
import type { Cast, Trick } from './trick';
/** How far from the middle it takes off. The lamp and the tree are not for climbing: there it just sits down beside them. */
const DOOR: Record<FurnitureId, number> = { donut: 0.98, pudding: 0.9, box: 0.84, swing: 0.8, lamp: 0, tree: 0 };
/** Open on every side; into the others it goes from the front. */
const ROUND: FurnitureId[] = ['donut', 'pudding'];
export interface Visit extends Place { /** Found there already, instead of walking over. */ already?: boolean; /** Goes back by itself after this many seconds without a touch. */ stay?: number; /** On its rug again. */ done?(): void; /** The trick's own button. */ swap?(): void; /** It gets up, by itself or because you woke it. */ leaving?(): void }
type Phase = 'go' | 'crouch' | 'hop' | 'stay' | 'out' | 'back';

export class Lounge implements Trick {
  phase: Phase = 'go'; readonly play: Play; private t = 0; private quiet = 0; private seat: Seat; private at: THREE.Vector3; private door: THREE.Vector3; private from = new THREE.Vector3(); private pose: Pose | null = null; private face = { x: 0, z: 0 };
  private grown: number; private pop = 0; private finger: { x: number; y: number; far: number } | null = null; private box: THREE.Box3; private told = false; private shine = 0;
  constructor(private c: Cast, readonly piece: Furniture, private ground: Ground, private o: Visit) {
    const { pet, stage } = c, g = piece.group; this.seat = seatOf(piece.id, pet.species); this.at = this.spot(this.seat.x, this.seat.z, this.seat.y); this.box = reach(g);
    const r = DOOR[piece.id], b = pet.brain, d = Math.hypot(ground.x, ground.z), a = o.home && ROUND.includes(piece.id) && d ? Math.atan2(-ground.x, -ground.z) - ground.turn : 0; this.door = r ? this.spot(Math.sin(a) * r, Math.cos(a) * r) : this.at.clone().setY(0);
    this.play = playOn(piece.id, c, piece, this.seat, o, this.at); this.grown = o.home ? 1 : 0; if (o.home) { stage.table.faceYou(); stage.table.locked = true; } else g.scale.setScalar(0.001);
    if (o.already) { stage.table.reset(); pet.place(this.at.x, this.at.z, ground.turn + this.seat.turn); pet.size = this.seat.size; this.settle(); } else b.act('stand', { goal: { x: this.door.x, z: this.door.z, stop: 0.04, speed: 1.15 }, face: ground });
  }
  /** From the piece's own directions to the stage's. */
  private spot(x: number, z: number, y = 0): THREE.Vector3 { const { sin, cos } = Math, { turn } = this.ground; return new THREE.Vector3(this.ground.x + x * cos(turn) + z * sin(turn), y, this.ground.z - x * sin(turn) + z * cos(turn)); }
  private go(p: Phase): void { this.phase = p; this.t = 0; }
  private look(a: number): { x: number; z: number } { const yaw = this.ground.turn + a; this.face.x = this.at.x + Math.sin(yaw) * 9; this.face.z = this.at.z + Math.cos(yaw) * 9; return this.face; }
  private settle(): void { this.go('stay'); this.quiet = 0; this.pose = null; this.play.enter(); this.c.hint(this.play.hint); }
  /** Where the pet sits, from side to side, and the point between it and its piece. */
  get sits(): number { return this.at.x; }
  get middle(): number { return (this.at.x + this.ground.x) / 2; }
  get away(): boolean { return this.phase === 'out' || this.phase === 'back'; }
  /** Up and back to the rug. On the desk it only gets up when the piece is put away. */
  leave(): void {
    if (this.away || !this.o.home) return; const { pet, sound } = this.c, b = pet.brain; this.o.leaving?.(); this.c.hint(''); if (this.phase !== 'stay' && this.phase !== 'hop') { this.back(); return; }
    this.go('out'); this.from.set(b.x, b.y, b.z); pet.tip = 0; sound('pop'); b.act('leap', { at: { x: b.x, y: b.y, z: b.z }, face: this.c.eye });
  }
  private back(): void { this.go('back'); this.c.pet.size = 1; this.c.pet.brain.act('stand', { goal: { x: 0, z: 0, stop: 0.02, speed: 1.15 }, face: { x: 0, z: 9 } }); }

  step(dt: number): void {
    this.t += dt; const { pet, sound, stage } = this.c, b = pet.brain, { play, seat } = this;
    if (this.grown < 1 && (b.cue.there || this.phase !== 'go')) { if (!this.grown) { sound('pop'); stage.effects.burst('fluff', this.ground.x, 0.5, this.ground.z, 5, 0.5); } this.grown = Math.min(1, this.grown + dt / 0.35); this.pop = 1; }
    if (this.phase === 'go') { if (b.cue.there && !b.hop && (!this.o.home || !stage.table.angle) && this.grown === 1 && this.t > 0.2) { if (DOOR[this.piece.id]) { this.go('crouch'); b.act('crouch', { face: this.ground }); } else this.settle(); } }
    else if (this.phase === 'crouch') { if (this.t > 0.4) { this.go('hop'); this.from.set(b.x, 0, b.z); sound('whoosh'); b.act('leap', { at: { x: b.x, y: 0, z: b.z }, face: this.look(seat.turn) }); } }
    else if (this.phase === 'hop') { if (this.arc(this.from, this.at, T.HOP_IN_TIME, 1, seat.size)) { sound('land'); this.c.buzz(15); pet.anim.land(); this.settle(); } }
    else if (this.phase === 'stay') {
      play.step(dt); if (this.pose !== play.pose || !b.cue.at) { this.pose = play.pose; b.act(play.pose, { at: { x: 0, y: 0, z: 0 }, face: this.look(play.turn) }); } this.look(play.turn); const p = this.spot(seat.x + play.dx, seat.z + play.dz); Object.assign(b.cue.at!, { x: p.x, y: seat.y + play.dy, z: p.z }); pet.tip = play.tip;
      if (!this.finger) this.quiet += dt; if (this.o.home && !this.told && this.quiet > 9) { this.told = true; this.c.hint('點一下地毯，牠就會回來'); } if (this.o.stay && this.quiet > this.o.stay) this.leave();
    } else { play.fade(dt); if (this.phase === 'out') { if (this.arc(this.from, this.door, 0.5, seat.size, 1)) { sound('land'); pet.anim.land(); this.back(); } } else if (b.cue.there && !b.hop && Math.abs(b.yaw) < 0.12) this.o.done?.(); }
  }
  /** Through the air from one point to another; true on landing. */
  private arc(from: THREE.Vector3, to: THREE.Vector3, time: number, small: number, big: number): boolean {
    const u = Math.min(1, this.t / time), at = this.c.pet.brain.cue.at!, rise = Math.max(from.y, to.y) * 0.5 + 0.35; at.x = from.x + (to.x - from.x) * u; at.z = from.z + (to.z - from.z) * u; at.y = from.y + (to.y - from.y) * u + 4 * u * (1 - u) * rise; this.c.pet.size = small + (big - small) * u; return u >= 1;
  }
  animate(dt: number): void {
    this.play.animate(dt); if (this.o.home) return; const to = this.o.lit() ? 1 : 0; if (this.shine !== to) { this.shine += Math.min(Math.abs(to - this.shine), dt / T.LAMP_TIME) * Math.sign(to - this.shine); this.piece.glow(this.shine); this.c.glow(this.ground, this.shine); } if (!this.pop) return; const u = this.grown; this.piece.group.scale.setScalar(Math.max(0.001, u < 1 ? u * (1 + Math.sin(u * Math.PI) * 0.35) : 1)); if (u === 1) this.pop = 0;
  }

  private touches(x: number, y: number): boolean { const r = this.c.ray(x, y); if (this.c.pet.hit(r) !== null) return true; const g = this.piece.group; g.updateMatrix(); return r.applyMatrix4(g.matrix.clone().invert()).intersectsBox(this.box); }
  down(x: number, y: number): boolean { if (this.phase !== 'stay' || !this.touches(x, y)) return false; this.finger = { x, y, far: 0 }; this.quiet = 0; return true; }
  move(x: number, y: number): void { const f = this.finger; if (!f) return; const dx = x - f.x, dy = y - f.y; f.x = x; f.y = y; f.far += Math.hypot(dx, dy); if (f.far > 12 && this.phase === 'stay') this.play.drag(dx / innerWidth, dy / innerHeight); }
  up(): void { const f = this.finger; this.finger = null; if (!f || f.far > 12 || this.phase !== 'stay') return; this.told = false; if (this.play.tap()) this.leave(); }
  press(): void { this.o.swap?.(); }
  say(): string { return this.phase === 'stay' ? this.play.say : this.away ? '玩夠了，要回地毯' : '正要過去玩'; }
  dispose(): void {
    const { pet, stage } = this.c, inside = this.phase !== 'go' && this.phase !== 'crouch'; this.play.rest(); pet.size = 1; pet.tip = 0; stage.table.locked = false; if (pet.held) pet.held.visible = true;
    if (this.o.home) { pet.place(0, 0, 0); return; } if (this.shine) this.c.glow(null, 0); discard(this.piece.group);
    if (inside) { const w = Math.max(0.7, DOOR[this.piece.id]), p = this.spot(0, w); pet.place(p.x, p.z, this.ground.turn); pet.anim.land(); } stage.effects.burst('fluff', this.ground.x, 0.4, this.ground.z, 6, 0.4);
  }
}
