// Turns what the brain is doing into bone poses: breathing, squash and stretch, glances, wags, blinks.
import * as THREE from 'three';
import { T } from '../tuning';
import type { Brain } from './brain';
import type { Face } from './face';
import type { BoneRig } from './rig';

const SPRING_STEP = 1 / 120; // a stiff spring blows up if it is stepped at a slow phone's frame rate
const { sin, max, min, abs } = Math;
const ease = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));

export class Animator {
  private t = Math.random() * 10;
  private squash = 0; private squashV = 0;
  private yaw = 0; private pitch = 0; private tilt = 0;
  private blinkIn = 2; private blink = -1;
  private flick = 0;
  /** Seconds of "being touched" glow left, and which way the hand leans. */
  touched = 0; lean = 0;
  readonly sway = new THREE.Vector3();
  private lastY = 0;
  constructor(private rig: BoneRig, private face: Face, private body: THREE.Object3D) {}

  land(): void { this.squashV -= T.LAND_SQUASH; }
  poke(): void { this.squashV -= T.LAND_SQUASH * 0.6; }

  /** `look` is the direction to whatever the pet watches, in the pet's own space. */
  update(dt: number, b: Brain, height: number, look: THREE.Vector3 | null): void {
    this.t += dt; this.touched = max(0, this.touched - dt);
    const asleep = b.mood === 'sleep', eating = b.mood === 'eat', happy = b.mood === 'happy', calm = asleep ? 0.45 : 1, { bone } = this.rig, t = this.t;

    for (let rest = dt; rest > 1e-5; rest -= SPRING_STEP) { const h = min(rest, SPRING_STEP); this.squashV += (-T.SPRING_STIFF * this.squash - T.SPRING_DAMP * this.squashV) * h; this.squash += this.squashV * h; }
    const air = b.hop ? sin(b.hop.t * Math.PI) * 0.09 : 0, breath = sin(t * T.BREATH_RATE * calm) * T.BREATH_SIZE * (asleep ? 2.4 : 1);
    const sy = 1 + this.squash + air + breath - (asleep ? 0.1 : 0); this.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    this.body.position.y = height; this.body.rotation.y = happy ? sin(min(1, b.moodTime / T.HAPPY_TIME) * Math.PI) * 0.5 : 0;

    let yaw = 0, pitch = 0;
    if (look && !asleep && !eating) { yaw = THREE.MathUtils.clamp(Math.atan2(look.x, look.z), -T.LOOK_YAW_MAX, T.LOOK_YAW_MAX); pitch = THREE.MathUtils.clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)), -T.LOOK_PITCH_MAX, T.LOOK_PITCH_MAX); }
    if (eating) pitch = 0.42 + sin(t * 11) * 0.13; if (asleep) pitch = 0.3;
    this.yaw = ease(this.yaw, yaw, T.LOOK_SPEED, dt); this.pitch = ease(this.pitch, pitch, T.LOOK_SPEED, dt); this.tilt = ease(this.tilt, this.touched > 0 ? this.lean * 0.28 : asleep ? 0.16 : 0, 8, dt);
    bone.head.rotation.set(this.pitch, this.yaw, this.tilt); bone.body.rotation.set(b.hop ? 0.1 : 0, 0, -this.tilt * 0.3);

    this.flick = max(0, this.flick - dt * 3); if (Math.random() < dt * 0.25) this.flick = 1;
    const ear = sin(this.flick * 14) * this.flick * 0.22 + this.squash * 1.1 - air * 1.6; bone.earL.rotation.z = ear - (this.touched > 0 ? 0.12 : 0); bone.earR.rotation.z = -ear + (this.touched > 0 ? 0.12 : 0);
    const joy = happy || this.touched > 0 || b.mood === 'carry' || b.mood === 'greet', dogish = b.species === 'dog', speed = joy ? (dogish ? 17 : 6) : dogish ? 5 : 1.7, amp = (joy ? 0.5 : 0.24) * calm;
    bone.tail1.rotation.y = sin(t * speed) * amp; bone.tail2.rotation.set(0, sin(t * speed - 0.8) * amp * 0.8, sin(t * speed * 0.7) * amp * 0.4);
    const paddle = b.hop ? sin(b.hop.t * Math.PI) * 0.5 : 0, wave = b.mood === 'greet' && !b.hop ? 1 : happy ? 0.8 : 0;
    bone.armL.rotation.set(-paddle - wave * (0.9 + sin(t * 13) * 0.25), 0, 0); bone.armR.rotation.set(-paddle - (happy ? wave * 0.9 : 0), 0, 0); bone.legL.rotation.x = bone.legR.rotation.x = paddle * 0.6;

    this.blinkIn -= dt; if (this.blinkIn < 0 && this.blink < 0) { this.blink = 0; this.blinkIn = T.BLINK_MIN + Math.random() * (T.BLINK_MAX - T.BLINK_MIN); }
    if (this.blink >= 0) { this.blink += dt / T.BLINK_TIME; if (this.blink > 1) this.blink = -1; }
    this.face.setEyes(asleep ? 'closed' : happy || this.touched > 0 ? 'happy' : 'open'); this.face.setBlink(this.blink >= 0 ? sin(this.blink * Math.PI) : 0);
    this.face.setMouth(eating ? abs(sin(t * 11)) : happy ? 1 : this.touched > 0 ? 0.5 : 0);

    const vy = (height - this.lastY) / max(dt, 1e-3); this.lastY = height;
    this.sway.y = ease(this.sway.y, THREE.MathUtils.clamp(-vy, -2, 2) * T.FUR_SWAY, 14, dt); this.sway.x = ease(this.sway.x, (this.touched > 0 ? this.lean : sin(t * 0.9) * 0.15) * T.FUR_SWAY, 9, dt);
  }
}
