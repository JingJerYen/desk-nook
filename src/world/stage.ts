// The patch of desk where everything happens: the pet, its ball and bowl, and the rules between them.
import * as THREE from 'three';
import { slides, type PetEvent, type Surroundings } from '../pets/brain';
import { Pet } from '../pets/pet';
import type { Species } from '../pets/species';
import type { Sfx } from '../audio/names';
import type { Trick } from '../tricks/trick';
import { discard } from './toys';
import { T } from '../tuning';
import { Ball } from './ball';
import { Effects } from './effects';
import { meal, nibble, type Meal } from './meals';
import { shadowCatcher, yarnBall } from './props';
import { FLOOR } from './room';
import { Turntable } from './turntable';

export type StageMode = 'nook' | 'desk' | 'ar';
export class Stage {
  readonly group = new THREE.Group();
  readonly ball = new Ball();
  readonly effects = new Effects();
  /** Only turns at home; on the desk you walk around the pet instead. */
  readonly table = new Turntable();
  pet: Pet | null = null;
  mode: StageMode = 'nook';
  /** While true, the ball hops back to the player's hand after each fetch. */
  playing = false;
  onEvent: (e: PetEvent) => void = () => {};
  onSound: (name: Sfx | 'voice', every?: number, high?: number) => void = () => {};
  /** The signature trick being played, if any. It moves first, then the pet follows its cue. */
  trick: Trick | null = null;
  private ballMesh = yarnBall();
  private catcher = shadowCatcher();
  private dish: (Meal & { x: number; z: number; gone: number }) | null = null;
  private back = 0; private zzz = 0; private brushed = 0;
  /** Something on the desk the pet should watch instead of you. */
  watch: THREE.Vector3 | null = null;
  readonly eye = new THREE.Vector3(0, 1.5, 4); readonly hand = new THREE.Vector3(); private bite = 0; private snore = 0; private heart = 0; private v = new THREE.Vector3();
  private loading = 0;

  constructor() { this.group.add(this.ballMesh, this.catcher, this.effects.group); this.ballMesh.visible = false; this.ball.onBounce = (v) => this.onSound('bounce', 0.06, 0.8 + Math.min(0.5, v * 0.08)); this.table.onReturn = () => { if (!this.pet?.brain.busy) this.pet?.brain.bounce(); }; }

  async setPet(species: Species): Promise<void> {
    if (this.pet?.species === species) return;
    const turn = ++this.loading, p = await Pet.load(species, (e) => this.hear(e)); if (turn !== this.loading) { p.dispose(); return; }
    if (this.pet) { this.group.remove(this.pet.root); this.pet.dispose(); }
    this.pet = p; this.group.add(p.root); this.reset(); p.anim.land(); this.effects.burst('fluff', 0, p.height + 0.05, 0, 4, 0.35);
  }
  /** With the room around the rug, the floor lies lower than the rug and takes the shadows itself. */
  private roomy = false;
  set room(on: boolean) { this.roomy = on; this.catcher.visible = !on && this.mode !== 'desk'; }
  setMode(m: StageMode): void { this.mode = m; this.room = m === 'nook'; this.group.visible = m !== 'ar'; this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.setScalar(1); this.reset(); }
  reset(): void { this.table.reset(); this.playing = false; this.ball.state = 'away'; this.clearDish(); this.pet?.place(0, 0, 0); }

  get roam(): number { return this.mode === 'nook' ? 0 : this.mode === 'desk' ? T.ROAM_VIRTUAL : Math.min(T.ROAM_RADIUS, T.ROAM_MAX_M / this.group.scale.x); }
  get around(): Surroundings {
    const b = this.ball; return { roam: this.roam, viewer: this.mode === 'nook' ? { x: 0, z: 4 } : { x: this.eye.x, z: this.eye.z }, bowl: this.dish && this.dish.gone === 0 ? { x: this.dish.x, z: this.dish.z, left: 1 } : null, ball: b.state === 'flying' || b.state === 'resting' ? { x: b.x, z: b.z, resting: b.state === 'resting', held: false } : null };
  }

  feed(): boolean {
    const p = this.pet; if (!p || this.dish || p.brain.busy) return false;
    const b = p.brain, dx = this.eye.x - b.x, dz = this.eye.z - b.z, d = Math.hypot(dx, dz) || 1, reach = 0.78; let x = b.x + (dx / d) * reach, z = b.z + (dz / d) * reach;
    const far = Math.hypot(x, z), max = this.roam + 0.35; if (far > max) { x *= max / far; z *= max / far; }
    const made = meal(p.species); made.group.position.set(x, 0, z); made.group.rotation.y = Math.atan2(dx, dz); made.group.scale.setScalar(0.01); this.group.add(made.group); this.dish = { ...made, x, z, gone: 0 }; b.noticeBowl(); return true;
  }
  takeBall(on: boolean): void { this.playing = on; if (on && this.ball.state === 'away') this.ball.state = 'hand'; if (!on && this.ball.state === 'hand') this.ball.state = 'away'; }
  /** `side` is how far the flick leans right (radians), `power` its speed in screen heights per second. */
  throwBall(side: number, power: number): void {
    if (this.ball.state !== 'hand') return; this.ball.toss(this.hand, this.landing(side, power)); this.onSound('whoosh'); this.pet?.brain.noticeBall();
  }
  landing(side: number, power: number): { x: number; z: number } {
    const away = Math.atan2(-this.eye.x, -this.eye.z) - side, k = THREE.MathUtils.clamp((power - T.THROW_SLOW) / (T.THROW_FAST - T.THROW_SLOW), 0, 1), r = this.roam * (T.THROW_NEAR + (T.THROW_FAR - T.THROW_NEAR) * k); return { x: Math.sin(away) * r, z: Math.cos(away) * r };
  }
  /** The pet lays the ball at its feet; a moment later it is back in your hand. */
  handBack(): void { const p = this.pet; if (!p) return; const { x, z, yaw } = p.brain; const far = 0.5 + p.brain.nose; this.ball.rest(x + Math.sin(yaw) * far, z + Math.cos(yaw) * far); this.back = T.BALL_RETURN; }
  /** It answers at once, then comes running. False when it is too busy to. */
  call(): boolean { const p = this.pet; if (!p) return true; if (!p.brain.call({ x: this.eye.x, z: this.eye.z })) return false; p.anim.poke(); this.onSound('voice'); this.effects.burst('note', p.pose.x, p.height + 0.12, p.pose.z + 0.15, 2, 0.2); return true; }
  walkTo(x: number, z: number): void { if (Math.hypot(x, z) <= this.roam) this.pet?.brain.walkTo({ x, z }); }
  brush(at: THREE.Vector3, distance: number): void { this.brushed += distance; if (this.brushed > T.BRUSH_FLUFF_EVERY) { this.brushed = 0; this.onSound('brush'); this.effects.burst('fluff', at.x, at.y + 0.05, at.z, 2, 0.08); } }
  poke(): void { const p = this.pet; if (!p) return; this.table.faceYou(); p.brain.wake(); p.anim.poke(); this.onSound('pop'); this.onSound('voice'); p.anim.touched = T.TOUCH_GLOW; this.effects.burst('heart', p.pose.x, p.height + 0.1, p.pose.z + 0.2, 1, 0.12); }

  private hear(e: PetEvent): void {
    const p = this.pet; if (!p) return; const { x, z } = p.brain, h = p.height;
    if (e === 'picked') { this.ball.state = 'mouth'; this.onSound('squeak'); } if (e === 'land') { if (slides(p.species)) this.onSound('brush', 0.3, 1.2); else this.onSound('land', 0.08, p.species === 'guinea' ? 1.3 : 1); } if (e === 'ate' || e === 'greeted' || e === 'woke') this.onSound('voice'); if (e === 'fetched') this.onSound('voice', 0, 1.1);
    if (e === 'dropped') this.handBack();
    if (e === 'ate' && this.dish) { this.dish.gone = 0.001; this.effects.burst('heart', x, h + 0.1, z + 0.2, 4); }
    if (e === 'fetched') this.effects.burst('star', x, h + 0.1, z + 0.2, 5, 0.35);
    if (e === 'melted') { this.table.settle(); this.onSound('voice', 0, 0.92); this.effects.burst('heart', x, h, z + 0.3, 4, 0.35); }
    if (e === 'greeted') this.effects.burst('heart', x, h + 0.1, z + 0.2, 2);
    this.onEvent(e);
  }
  private clearDish(): void { if (!this.dish) return; discard(this.dish.group); this.dish = null; }

  step(dt: number): void {
    this.trick?.step(dt); this.pet?.step(dt, this.around); this.ball.step(dt, this.roam);
    if (this.back > 0) { this.back -= dt; if (this.back <= 0) this.ball.state = this.playing ? 'hand' : 'away'; }
    if (this.dish?.gone) { this.dish.gone += dt; if (this.dish.gone > T.LEFTOVERS + 0.7) this.clearDish(); }
  }
  /** `eye` and `hand` are world positions: the player's viewpoint and where a held ball floats. */
  animate(dt: number, alpha: number, eye: THREE.Vector3, hand: THREE.Vector3): void {
    if (this.mode === 'nook') { this.table.step(dt, this.pet?.brain.mood === 'sleep'); this.group.rotation.y = this.table.angle; }
    this.group.updateMatrixWorld(); this.eye.copy(this.group.worldToLocal(eye)); this.hand.copy(this.group.worldToLocal(hand));
    const p = this.pet, b = this.ball, m = this.ballMesh; m.visible = b.state !== 'away';
    if (b.state === 'flying' || b.state === 'resting') m.position.set(b.prev.x + (b.x - b.prev.x) * alpha, b.prev.y + (b.y - b.prev.y) * alpha, b.prev.z + (b.z - b.prev.z) * alpha);
    if (b.state === 'hand') m.position.lerp(this.hand, 1 - Math.exp(-16 * dt)); m.rotation.set(b.roll, 0, b.roll * 0.3);
    if (p) p.floor = this.roomy ? FLOOR * THREE.MathUtils.smoothstep(Math.hypot(p.pose.x, p.pose.z), 0.5, 0.72) : 0;
    p?.animate(dt, alpha, b.state === 'flying' || b.state === 'resting' ? m.position : this.watch ?? this.eye); this.trick?.animate?.(dt, alpha);
    if (p && b.state === 'mouth') { p.root.updateMatrixWorld(true); m.position.copy(this.group.worldToLocal(p.mouth.getWorldPosition(this.v))); }
    const d = this.dish; if (d && p) { const g = d.group, eating = p.brain.mood === 'eat' ? p.brain.moodTime / T.EAT_TIME : 0; g.scale.setScalar(d.gone ? Math.min(1, Math.max(0.01, 1 - (d.gone - T.LEFTOVERS) * 1.5)) : Math.min(1, g.scale.x + dt * 5)); nibble(d, d.gone ? 1 : eating); this.bite -= dt; if (eating && this.bite < 0) { this.bite = 0.26; this.onSound('munch'); this.effects.burst('crumb', d.x, 0.2, d.z, 2, 0.12, d.crumb); } }
    if (p && p.brain.loved && !p.brain.busy) { this.heart -= dt; if (this.heart < 0) { this.heart = T.LOVE_HEART_EVERY; this.effects.burst('heart', p.pose.x, p.height * (p.brain.cozy ? 0.85 : 1.08), p.pose.z + 0.25, 1, 0.25); } } else this.heart = 0.5;
    if (p?.brain.mood === 'sleep') { this.snore -= dt; if (this.snore < 0) { this.snore = 4.2; this.onSound('snore'); } this.zzz -= dt; if (this.zzz < 0) { this.zzz = 1.5; this.effects.burst('zzz', p.pose.x + 0.3, p.height, p.pose.z + 0.1, 1, 0.04); } }
    this.effects.update(dt);
  }
}
