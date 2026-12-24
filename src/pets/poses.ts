// Body language for the signature tricks: each pose says where the parts want to be, the animator glides there.
import type { EyeMode } from './face';
import type { Species } from './species';
export type Pose = 'stand' | 'meddle' | 'stare' | 'swipe' | 'peer' | 'bow' | 'tilt' | 'leap' | 'carry' | 'crouch' | 'soak' | 'glance' | 'hug' | 'perk' | 'nibble';
/** Radians, added on top of the everyday motion. `watch` is how much the head may follow what it looks at, `tuck` pulls the legs in. */
export interface Shape { lean: number; nod: number; tilt: number; turn: number; armLx: number; armLy: number; armRx: number; armRy: number; reach: number; ears: number; wagSpeed: number; wag: number; squat: number; tuck: number; watch: number; mouth: number; eyes: EyeMode }
export const STAND: Shape = { lean: 0, nod: 0, tilt: 0, turn: 0, armLx: 0, armLy: 0, armRx: 0, armRy: 0, reach: 1, ears: 0, wagSpeed: 1, wag: 1, squat: 0, tuck: 0, watch: 1, mouth: 0, eyes: 'open' };

/** The moment within a swipe when the paw meets the thing. */
export const SWIPE_HIT = 0.5, SWIPE_TIME = 0.85;
const { sin } = Math;
export const POSES: Record<Pose, (t: number, s: Species) => Partial<Shape>> = {
  stand: () => ({}),
  stare: () => ({ ears: -0.08, wagSpeed: 0.7, wag: 1.5 }),
  // paw up, a held breath, then the slap
  swipe: (t) => (t < SWIPE_HIT - 0.08 ? { armRx: -1.9, armRy: 0.35, reach: 1.35, tilt: -0.1, ears: -0.1, wag: 2 } : t < SWIPE_HIT + 0.14 ? { armRx: -0.75, armRy: -0.35, reach: 1.7, lean: 0.16, nod: 0.12, watch: 0.3, ears: -0.1 } : {}),
  // leaning over your work with one arm out; the face stays in view
  meddle: (t) => ({ lean: 0.1, nod: -0.06, tilt: 0.2 + sin(t * 5) * 0.03, ears: 0.12, wagSpeed: 1.8, wag: 1.8, watch: 0.5 }),
  peer: () => ({ lean: 0.24, nod: 0.38, watch: 0, ears: 0.1, wag: 1.6 }),
  bow: (t) => ({ lean: 0.34, nod: -0.34, squat: 0.1, armLx: -0.7, armRx: -0.7, wagSpeed: 1.5, wag: 2, mouth: 0.7 + sin(t * 9) * 0.2 }),
  tilt: () => ({ tilt: 0.42, ears: 0.12, wag: 0.4 }),
  leap: () => ({ lean: -0.42, nod: -0.25, armLx: -1.2, armRx: -1.2, ears: 0.35, mouth: 1, watch: 0.4 }),
  carry: () => ({ nod: -0.12, wagSpeed: 3, wag: 2.2, eyes: 'happy' }),
  crouch: () => ({ squat: 0.2, nod: -0.1, armLx: -0.2, armRx: -0.2 }),
  soak: () => ({ eyes: 'closed', watch: 0.15, ears: -0.05, wag: 0, tuck: 0.55 }),
  glance: () => ({ watch: 0.6, wag: 0, tuck: 0.55 }), // one look out of the bath, legs still tucked in
  hug: (t) => ({ eyes: 'closed', watch: 0, turn: -0.62, nod: 0.06, tilt: 0.14 + sin(t * 0.5) * 0.02, armLx: -0.55, armRx: -0.55, armLy: 0.32, armRy: -0.32, reach: 1.75, wag: 0, squat: 0.03 }),
  perk: (t) => ({ lean: -0.3, nod: 0.1, ears: 0.3, armLx: -0.5, armRx: -0.5, mouth: Math.max(0, sin(t * 12)) * 0.8 }),
  nibble: (t) => ({ nod: 0.3 + sin(t * 13) * 0.08, watch: 0, mouth: Math.abs(sin(t * 13)), ears: sin(t * 13) * 0.06 }),
};
