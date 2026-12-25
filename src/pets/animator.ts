// Turns what the brain is doing into bone poses: breathing, squash and stretch, glances, wags, blinks.
import * as THREE from 'three';
import { T } from '../tuning';
import { slides, type Brain } from './brain';
import type { Face } from './face';
import { armsOut, FLOP, POSES, STAND, TWIRLS, type Pose, type Shape } from './poses';
import type { BoneRig } from './rig';

const SPRING_STEP = 1 / 120; // a stiff spring blows up if it is stepped at a slow phone's frame rate
const { sin, max, min, abs } = Math;
/** Which pose the mood calls for, and how long it has lasted. */
const posing = (b: Brain): [Pose, number] => (b.mood === 'act' ? [b.cue.pose, b.cue.time] : [b.answering ? 'answer' : b.mood === 'cuddle' ? 'melt' : b.cozy ? 'snooze' : 'stand', b.moodTime]);
const ease = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));

export class Animator {
  private t = Math.random() * 10;
  private squash = 0; private squashV = 0;
  private yaw = 0; private pitch = 0; private tilt = 0;
  private blinkIn = 2; private blink = -1;
  private flick = 0; private wagAt = 0;
  /** Seconds of "being touched" glow left, and which way the hand leans. */
  touched = 0; lean = 0;
  /** Extra sideways sway of the head, set by a trick (the bath's balancing act). */
  roll = 0;
  /** 1 while its right arm is somewhere else: the felting mat draws the one that reaches over. */
  armAway = 0;
  private shape: Shape = { ...STAND };
  readonly sway = new THREE.Vector3();
  private lastY = 0; private flop = 0; private side = 1; private lastHop: Brain['hop'] = null; private middle = new THREE.Vector3();
  constructor(private rig: BoneRig, private face: Face, private body: THREE.Object3D) {}

  land(): void { this.squashV -= T.LAND_SQUASH; }
  poke(): void { this.squashV -= T.LAND_SQUASH * 0.6; }

  private glide(b: Brain, dt: number): Shape {
    const s = this.shape, [pose, time] = posing(b), to: Shape = { ...STAND, ...POSES[pose](time, b.species) }, k = 1 - Math.exp(-(pose === 'swipe' ? 26 : pose === 'melt' && time < 0.8 ? 6 : 11) * dt);
    for (const key of Object.keys(STAND) as (keyof Shape)[]) if (key !== 'eyes') s[key] += (to[key] - s[key]) * k; s.eyes = to.eyes; return s;
  }

  /** `look` is the direction to whatever the pet watches, in the pet's own space. */
  update(dt: number, b: Brain, height: number, look: THREE.Vector3 | null): void {
    this.t += dt; this.touched = max(0, this.touched - dt);
    const asleep = b.mood === 'sleep', eating = b.mood === 'eat', happy = b.mood === 'happy', calm = asleep ? 0.45 : 1, { bone } = this.rig, t = this.t, s = this.glide(b, dt);

    for (let rest = dt; rest > 1e-5; rest -= SPRING_STEP) { const h = min(rest, SPRING_STEP); this.squashV += (-T.SPRING_STIFF * this.squash - T.SPRING_DAMP * this.squashV) * h; this.squash += this.squashV * h; }
    const slide = slides(b.species), push = b.hop && !b.hop.lift ? sin(b.hop.t * Math.PI) : 0, air = b.hop ? sin(b.hop.t * Math.PI) * (slide ? -0.05 : 0.09) : 0, breath = sin(t * T.BREATH_RATE * calm) * T.BREATH_SIZE * (asleep ? 2.4 : 1);
    const sy = 1 + this.squash + air + breath - (asleep ? 0.1 : 0) - s.squat; this.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    if (b.hop !== this.lastHop) { this.lastHop = b.hop; if (b.hop) this.side = -this.side; } const waddle = b.species === 'bear' && b.hop ? this.side * sin(b.hop.t * Math.PI) * T.WADDLE : 0; // it rocks from foot to foot
    const f = FLOP[b.species], turned = min(1, b.moodTime / (T.GREET_TIME * 0.7)), over = (this.flop = ease(this.flop, b.cozy ? 1 : s.flop, f.speed, dt)), { body, middle } = this;
    body.rotation.set(-f.tip * over, happy ? sin(min(1, b.moodTime / T.HAPPY_TIME) * Math.PI) * 0.5 : b.answering ? turned * turned * (3 - 2 * turned) * Math.PI * 2 * TWIRLS[b.species] : (f.turn ?? 0) * over, f.roll * over + waddle);
    middle.set(0, f.mid, 0).multiply(body.scale).applyEuler(body.rotation); body.position.set(-middle.x, height + (f.mid + (f.rest - f.mid) * over) * sy - middle.y, -middle.z); // tips over around its middle, so it lies where it stood

    let yaw = 0, pitch = 0;
    if (look && !asleep && !eating) { yaw = THREE.MathUtils.clamp(Math.atan2(look.x, look.z), -T.LOOK_YAW_MAX, T.LOOK_YAW_MAX); pitch = THREE.MathUtils.clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)), -T.LOOK_PITCH_MAX, T.LOOK_PITCH_MAX); }
    if (eating) pitch = 0.42 + sin(t * 11) * 0.13; if (asleep) pitch = 0.3; if (slide && (eating || asleep)) pitch *= eating ? 0.2 : 0; // its chin is on the desk already
    this.yaw = ease(this.yaw, yaw * s.watch, T.LOOK_SPEED, dt); this.pitch = ease(this.pitch, pitch * s.watch, T.LOOK_SPEED, dt); this.tilt = ease(this.tilt, this.touched > 0 ? this.lean * 0.28 : asleep ? 0.16 : 0, 8, dt);
    bone.head.rotation.set(this.pitch + s.nod, this.yaw + s.turn, this.tilt + s.tilt + this.roll - waddle * 0.6); bone.body.rotation.set((b.hop && !slide ? 0.1 : 0) + s.lean, 0, -this.tilt * 0.3 - this.roll * 0.25);

    this.flick = max(0, this.flick - dt * 3); if (Math.random() < dt * 0.25) this.flick = 1;
    const ear = sin(this.flick * 14) * this.flick * 0.22 + this.squash * 1.1 - air * 1.6 - s.ears; bone.earL.rotation.z = ear - (this.touched > 0 ? 0.12 : 0); bone.earR.rotation.z = -ear + (this.touched > 0 ? 0.12 : 0);
    const joy = happy || this.touched > 0 || b.mood === 'carry' || b.mood === 'greet', dogish = b.species === 'dog', speed = (joy ? (dogish ? 17 : 6) : dogish ? 5 : 1.7) * s.wagSpeed, amp = (joy ? 0.5 : 0.24) * calm * s.wag;
    this.wagAt += dt * speed; const w = this.wagAt; bone.tail1.rotation.y = sin(w) * amp; bone.tail2.rotation.set(0, sin(w - 0.8) * amp * 0.8, sin(w * 0.7) * amp * 0.4); // a running phase, so a change of pace never makes the tail jump
    const paddle = b.hop ? sin(b.hop.t * Math.PI) * 0.5 : 0, wave = happy ? 0.8 : 0;
    const upL = -paddle - wave * (0.9 + sin(t * 13) * 0.25) + s.armLx, upR = -paddle - (happy ? wave * 0.9 : 0) + s.armRx;
    if (armsOut(b.species)) { bone.armL.rotation.set(0, s.armLy, -upL * 0.8); bone.armR.rotation.set(0, s.armRy, upR * 0.8); } else { bone.armL.rotation.set(upL, s.armLy, 0); bone.armR.rotation.set(upR, s.armRy, 0); }
    bone.armL.scale.setScalar(s.reach); bone.armR.scale.setScalar(this.armAway ? 0.01 : s.reach); bone.legL.scale.setScalar(1 - s.tuck); bone.legR.scale.setScalar(1 - s.tuck); const kick = push * sin(t * 22) * 0.6; bone.legL.rotation.x = (slide ? max(0, kick) : paddle * 0.6) + s.legLx; bone.legR.rotation.x = (slide ? max(0, -kick) : paddle * 0.6) + s.legRx;

    this.blinkIn -= dt; if (this.blinkIn < 0 && this.blink < 0) { this.blink = 0; this.blinkIn = T.BLINK_MIN + Math.random() * (T.BLINK_MAX - T.BLINK_MIN); }
    if (this.blink >= 0) { this.blink += dt / T.BLINK_TIME; if (this.blink > 1) this.blink = -1; }
    this.face.setEyes(asleep ? 'closed' : happy || this.touched > 0 ? 'happy' : s.eyes); this.face.setBlink(this.blink >= 0 ? sin(this.blink * Math.PI) : 0);
    this.face.setMouth(eating ? abs(sin(t * 11)) : happy ? 1 : Math.max(this.touched > 0 ? 0.5 : 0, s.mouth));

    const vy = (height - this.lastY) / max(dt, 1e-3); this.lastY = height;
    this.sway.y = ease(this.sway.y, THREE.MathUtils.clamp(-vy, -2, 2) * T.FUR_SWAY, 14, dt); this.sway.x = ease(this.sway.x, (this.touched > 0 ? this.lean : sin(t * 0.9) * 0.15) * T.FUR_SWAY, 9, dt);
  }
}
