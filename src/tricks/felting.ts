// Felting on the mat: draws what the bench decides. A cloud of wool, the needle under your finger, and a nosy paw.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GOOD, isFurniture, type GoodId } from '../core/furniture';
import { PIECE, type Stars } from '../core/pieces';
import { Bench, type Tuft } from '../craft/bench';
import { findSpots, type SpotOn } from '../craft/spots';
import { ball, felt, glossy, paint, put, solid, type Felt } from '../pets/felt';
import { slides } from '../pets/brain';
import { FLAT } from '../pets/fit';
import type { Pose } from '../pets/poses';
import { isLow, type Species } from '../pets/species';
import { strip } from '../pets/wardrobe';
import { makePiece } from '../pets/wearables';
import { furniture } from '../world/furniture';
import { T } from '../tuning';
import type { Cast, Trick } from './trick';
const ARM: Record<Species, [string, string]> = { cat: ['#f0a04b', '#fff6e8'], dog: ['#fff4e4', '#fff4e4'], koala: ['#a3aec4', '#a3aec4'], capybara: ['#b98556', '#6d4630'], guinea: ['#fff7ea', '#eeb0a4'], bear: ['#8f9f58', '#b8946a'], duck: ['#ffdf86', '#b88d59'] };
const PALE = new THREE.Color('#ffffff'), TAN = new THREE.Color('#EFA877'); // loose wool looks paler than the piece, except on white
const TOP = 0.17, PET_Z = -0.78; // mat height, where the pet sits
/** Where the reaching arm begins, from the seat. The bear and the duck hold theirs out to the side, so it takes that arm's place. */
const SHOULDER = [-0.12, 0.34, 0.16], ASIDE: Partial<Record<Species, number[]>> = { bear: [-0.17, 0.41, 0.02], duck: [-0.3, 0.42, -0.02] };
/** How each kind of piece lies on the mat: height above it and lean towards the player. */
const LIE = { head: [0.07, 0.42], face: [0.12, -0.75], neck: [0.12, 0.28], back: [0.16, -0.62], bow: [0.14, -0.7], floor: [0.02, 0.12] } as const;
export class Felting implements Trick {
  readonly bench: Bench; phase: 'work' | 'done' = 'work'; private set = new THREE.Group(); private holder = new THREE.Group(); private piece: Felt & { move?(t: number, joy: number): void }; private spots: SpotOn[];
  private lumps: { f: Felt; tuft: Tuft | null; wob: number }[] = []; private needle = new THREE.Group(); private arm = new THREE.Group(); private forearm: THREE.Group; private armOut = 0; private stabT = 1; private bump = 0; private seat: { x: number; y: number; z: number }; private shoulder = new THREE.Vector3(); private firm = 0; private t = 0; private sulk = 0; private told = 0; private v = new THREE.Vector3(); private to = new THREE.Vector3();
  constructor(private c: Cast, readonly id: GoodId, private onTick: (firm: number, neat: number) => void, private onDone: (stars: Stars) => void) {
    const { species, brain } = c.pet, [sx, sy, sz] = ASIDE[species] ?? SHOULDER; this.seat = { x: 0, y: isLow(species) ? 0.25 : 0, z: PET_Z - brain.nose }; this.shoulder.set(sx, sy, this.seat.z + sz); // the low ones need a cushion to see over the mat
    const st = c.stage, pad = solid(new RoundedBoxGeometry(1.16, TOP, 0.92, 4, 0.05), new THREE.MeshStandardMaterial({ color: '#C99F72', roughness: 0.95 })); pad.receiveShadow = true; pad.position.set(0, TOP / 2, 0.06); this.set.add(pad, this.holder); st.group.add(this.set);
    this.piece = isFurniture(id) ? furniture(id) : makePiece(id, FLAT); const lies = isFurniture(id) ? 'floor' : id === 'bow' ? 'bow' : PIECE[id].slot, [up, lean] = LIE[lies], box = new THREE.Box3().setFromObject(this.piece.group), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), big = Math.min(T.CRAFT_SIZE, 0.92 / size.x, 0.8 / Math.max(size.y, size.z)); // fit the mat whatever the shape
    this.piece.group.position.sub(new THREE.Vector3(mid.x, lies === 'head' || lies === 'floor' ? 0 : mid.y, mid.z)); const tilt = new THREE.Group(); tilt.rotation.x = lean; tilt.scale.setScalar(big); tilt.add(this.piece.group); this.holder.add(tilt); this.holder.position.set(0, TOP + up, 0.08);
    this.spots = findSpots(tilt, this.v.set(0, 0.62, 0.78), 10, st.group); this.bench = new Bench(this.spots.length, GOOD[id].hard, (e, t) => this.hear(e, t));
    for (let i = 0; i < 3; i++) { const f = felt([paint(ball(0.062, 0.055, 0.062, 14), '#ffffff')], 0.046, 9); f.group.visible = false; this.set.add(f.group); this.lumps.push({ f, tuft: null, wob: i }); }
    const steel = glossy('#C9D2D6', 0.25), wood = glossy('#F2B632', 0.5), pin = solid(new THREE.CylinderGeometry(0.0075, 0.002, 0.26, 8).translate(0, 0.13, 0), steel), grip = solid(new THREE.CapsuleGeometry(0.03, 0.17, 6, 14).translate(0, 0.35, 0), wood), cap = solid(ball(0.034).translate(0, 0.46, 0), glossy('#E2594E', 0.5)); this.needle.add(pin, grip, cap); this.needle.rotation.set(0.32, 0, -0.62); this.needle.position.set(0.52, TOP + 0.1, 0.42); this.set.add(this.needle);
    const [fur, tip] = ARM[c.pet.species], hand = felt([paint(ball(0.1, 0.066, 0.112), tip), ...[-1, 0, 1].map((k) => put(paint(ball(0.036, 0.034, 0.034, 10), tip), [k * 0.056, 0, 0.088])), ...[-1, 0, 1].map((k) => put(paint(ball(0.013, 0.006, 0.013, 8), '#f4a6a0', 0.1), [k * 0.056, 0.036, 0.1]))], 0.02); this.forearm = felt([paint(ball(0.068, 0.06, 0.5).translate(0, 0, -0.5), fur)], 0.02).group; this.arm.add(hand.group, this.forearm); this.arm.visible = false; this.set.add(this.arm);
    c.pet.place(0, this.seat.z, 0); if (this.seat.y) { const cushion = felt([paint(ball(0.4, 0.15, 0.36, 22), '#7DB58B')], 0.03); cushion.group.position.set(0, 0.14, this.seat.z); this.set.add(cushion.group); } this.sit('stand'); st.watch = this.needle.position; this.piece.loosen(T.CRAFT_LOOSE); c.hint('戳鼓起來的毛球，每顆戳三下'); onTick(0, 1);
  }
  private sit(pose: Pose): void { this.c.pet.brain.act(pose === 'stand' && slides(this.c.pet.species) ? 'perch' : pose, { face: { x: 0, z: 3 }, at: this.seat }); }
  /** Where a tuft sits right now; the piece shrinks and grows a little as it firms up. */
  private where(t: Tuft, out: THREE.Vector3): THREE.Vector3 { return out.copy(this.spots[t.spot].at).sub(this.holder.position).multiply(this.holder.scale).add(this.holder.position); }
  private hear(e: string, t?: Tuft): void {
    if (e === 'spawn' && t) { const l = this.lumps.find((q) => !q.tuft); if (l) { l.tuft = t; const s = this.spots[t.spot]; l.f.group.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.MeshStandardMaterial).color.copy(s.color).lerp(s.color.g > 0.7 && s.color.b > 0.5 ? TAN : PALE, 0.5); }); } this.c.sound('brush', 1.3); }
    if (e === 'puffed') { this.c.sound('rustle', 1.2); this.c.hint('放太久，毛又鬆開了'); this.fluff(t!, 3); }
    if (e === 'reach') { this.sit('meddle'); if (this.told < 2) { this.told++; this.c.hint('牠的手來了，先別戳那一顆'); } } if (e === 'rest') this.c.sound('land', 0.9); if (e === 'left' && this.sulk <= 0) this.sit('stand');
    if (e === 'done') this.finish();
  }
  private fluff(t: Tuft, n: number): void { const p = this.where(t, this.v); this.c.stage.effects.burst('fluff', p.x, p.y + 0.05, p.z, n, 0.08); }
  private finish(): void { this.phase = 'done'; this.t = 0; this.c.stage.watch = null; this.needle.visible = false; const s = this.bench.stars; this.c.sound('finish'); this.c.buzz(30); this.c.stage.effects.burst('star', 0, TOP + 0.45, 0.2, 4 + s * 3, 0.4); if (this.seat.y) this.sit('perk'); else { this.c.pet.brain.release(); this.c.pet.brain.cheer(); } this.c.hint(''); this.onDone(s); }

  step(dt: number): void {
    this.t += dt; if (this.phase === 'done') return; this.bench.step(dt); if (this.sulk > 0) { this.sulk -= dt; if (this.sulk <= 0) this.sit('stand'); } this.onTick(this.bench.firm, this.bench.neat);
  }
  /** The tuft nearest the finger, if any is near enough. */
  private aim(x: number, y: number): Tuft | null { let best: Tuft | null = null, near: number = T.TUFT_PX; for (const t of this.bench.tufts) { const s = this.c.screen(this.where(t, this.v)); if (!s) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < near) { near = d; best = t; } } return best; }
  down(x: number, y: number): boolean {
    if (this.phase === 'done') return true; const t = this.aim(x, y), hit = this.bench.stab(t), p = this.c.pet; this.stabT = 0; if (t) this.where(t, this.needle.position); else { this.c.sound('tap', 0.8); return true; }
    if (hit === 'paw') { this.c.sound('voice', 1.15); this.c.buzz(60); this.sulk = 1.1; p.anim.poke(); this.sit('tilt'); this.c.stage.effects.burst('drop', p.pose.x + 0.2, p.height + 0.05, p.pose.z + 0.2, 2, 0.1); this.c.hint('戳到牠的手了！'); return true; }
    this.bump = 1; this.c.buzz(8); this.c.sound('land', 1.25 + (1 - Math.max(0, t.puff)) * 0.35); if (hit === 'flat') { this.c.sound('pop', 0.95 + this.bench.firm * 0.3); this.fluff(t, 2); if (!this.bench.ended && this.told && this.bench.paw.state === 'away') this.c.hint('戳得好，表面越來越平了'); } return true;
  }

  animate(dt: number): void {
    const done = this.phase === 'done', b = this.bench, ease = (k: number) => 1 - Math.exp(-k * dt); this.firm += (b.firm - this.firm) * ease(5); this.bump *= Math.exp(-9 * dt); const loose = done ? 0 : T.CRAFT_LOOSE * (1 - this.firm); this.piece.loosen(loose); this.piece.move?.(this.t, done ? 0.5 : 0);
    const s = (done ? 1 + Math.sin(Math.min(1, this.t * 1.6) * Math.PI) * 0.18 : 0.9 + 0.1 * this.firm), sq = this.bump * 0.05; this.holder.scale.set(s * (1 + sq), s * (1 - sq * 1.6), s * (1 + sq)); if (done) { this.holder.position.y += (TOP + 0.24 - this.holder.position.y) * ease(4); this.holder.rotation.y = Math.sin(this.t * 0.9) * 0.55; }
    for (const l of this.lumps) { const t = l.tuft; if (t && !b.tufts.includes(t)) l.tuft = null; const k = l.f.group; if (l.tuft) this.where(l.tuft, k.position); const want = l.tuft ? l.tuft.grow * (0.45 + 0.75 * l.tuft.puff) * (1 + Math.min(1, l.tuft.age / 4) * 0.18) : 0; l.wob += dt * (l.tuft && l.tuft.age > 2.2 ? 15 : 6); const now = k.scale.x + (want - k.scale.x) * ease(22); k.visible = now > 0.06; k.scale.set(now, now * (1 + Math.sin(l.wob) * 0.07), now); l.f.loosen(l.tuft ? 0.1 + 0.35 * l.tuft.puff : 0); }
    this.stabT += dt; const u = this.stabT, dip = u < 0.05 ? u / 0.05 : Math.max(0, 1 - (u - 0.05) / 0.16); this.needle.children.forEach((o) => { o.position.y = 0.11 * (1 - dip) - 0.02; });
    const p = b.paw, out = done || p.state === 'away' ? 0 : p.state === 'reach' ? Math.min(1, p.t / T.PAW_REACH) * (p.feint ? 0.62 : 1) : p.state === 'rest' ? 1 : Math.max(0, 1 - p.t / T.PAW_BACK); this.armOut += (out - this.armOut) * ease(p.state === 'back' ? 16 : 13); this.arm.visible = this.armOut > 0.03; this.c.pet.anim.armAway = this.arm.visible && ASIDE[this.c.pet.species] ? 1 : 0;
    if (this.arm.visible && p.state !== 'away') { const to = this.where(p.tuft, this.to), k = this.armOut; this.arm.position.lerpVectors(this.shoulder, to, k); this.arm.position.z += 0.05 * k; this.arm.position.y += 0.07 + 0.06 * k + Math.sin(k * Math.PI) * 0.16 + (p.state === 'rest' ? Math.sin(p.t * 16) * 0.012 : 0); const d = this.arm.position.distanceTo(this.shoulder); this.v.copy(this.arm.position).multiplyScalar(2).sub(this.shoulder); this.arm.parent!.updateMatrixWorld(); this.arm.lookAt(this.arm.parent!.localToWorld(this.v)); this.forearm.scale.z = Math.max(0.05, d); }
  }
  dispose(): void { this.c.stage.watch = null; this.c.pet.anim.armAway = 0; this.set.removeFromParent(); strip(this.set); this.c.pet.brain.release(); this.c.pet.place(0, 0, 0); }
}
