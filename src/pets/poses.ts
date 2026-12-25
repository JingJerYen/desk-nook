// Body language for the signature tricks: each pose says where the parts want to be, the animator glides there.
import type { EyeMode } from './face';
import type { Species } from './species';
export type Pose = 'stand' | 'meddle' | 'stare' | 'swipe' | 'peer' | 'bow' | 'tilt' | 'leap' | 'carry' | 'crouch' | 'soak' | 'glance' | 'hug' | 'perk' | 'nibble' | 'answer' | 'melt' | 'snooze';
/** Radians, added on top of the everyday motion. `watch` is how much the head may follow what it looks at, `tuck` pulls the legs in. */
export interface Shape { lean: number; nod: number; tilt: number; turn: number; armLx: number; armLy: number; armRx: number; armRy: number; reach: number; ears: number; wagSpeed: number; wag: number; squat: number; tuck: number; legLx: number; legRx: number; watch: number; mouth: number; eyes: EyeMode }
export const STAND: Shape = { lean: 0, nod: 0, tilt: 0, turn: 0, armLx: 0, armLy: 0, armRx: 0, armRy: 0, reach: 1, ears: 0, wagSpeed: 1, wag: 1, squat: 0, tuck: 0, legLx: 0, legRx: 0, watch: 1, mouth: 0, eyes: 'open' };

/** Giving in to a long cuddle. `roll` tips the whole pet over sideways and `tip` leans it back, in radians; `mid` is the height of its middle when upright and `rest` when lying down. */
export const FLOP: Record<Species, { roll: number; tip: number; mid: number; rest: number; speed: number }> = {
  cat: { roll: 1.4, tip: 0.35, mid: 0.45, rest: 0.29, speed: 5 }, dog: { roll: 2.2, tip: 0.5, mid: 0.45, rest: 0.33, speed: 6 }, koala: { roll: 0, tip: 0.16, mid: 0.3, rest: 0.3, speed: 3 },
  capybara: { roll: 1.5, tip: 0.2, mid: 0.45, rest: 0.3, speed: 2.4 }, guinea: { roll: 0, tip: 0, mid: 0, rest: 0, speed: 2 },
};
/** Full turns on the spot when called. */
export const TWIRLS: Record<Species, number> = { cat: 1, dog: 2, koala: 0, capybara: 0, guinea: 0 };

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
  // glad you called: the dog and the cat turn circles, the koala wants to be picked up, the capybara nods
  answer: (t, s) => (s === 'koala' ? { armLx: -2, armRx: -2, armLy: -0.2, armRy: 0.2, reach: 1.3, nod: -0.18, tilt: sin(t * 6) * 0.14, mouth: 0.6, eyes: 'happy' } : s === 'capybara' ? { nod: Math.max(0, sin(t * 8)) * 0.34, ears: sin(t * 16) * 0.2, watch: 0.4, eyes: 'happy' } : { armLx: -1, armRx: -1, ears: 0.15, wagSpeed: 1.4, wag: 1.6, mouth: 1, eyes: 'happy' }),
  // petted for a while: the cat kneads the air, the dog kicks, the koala holds on to your finger, the capybara keels over, the guinea pig turns into a puddle
  melt: (t, s) => ({ eyes: 'happy', watch: 0, mouth: 0.4, ...{
    cat: { tilt: -0.3, armLx: -1 + sin(t * 5) * 0.45, armRx: -1 - sin(t * 5) * 0.45, reach: 1.15, legLx: -0.3, legRx: -0.15, wagSpeed: 0.6, wag: 1.4 }, dog: { tilt: -0.35 + sin(t * 3) * 0.06, armLx: -0.9, armRx: -1.1, legLx: -0.4 + sin(t * 26) * 0.5, legRx: -0.2, wagSpeed: 1.2, wag: 2, mouth: 0.9 },
    koala: { nod: 0.16, tilt: 0.2 + sin(t * 1.6) * 0.05, armLx: -0.42, armRx: -0.42, armLy: 0.36, armRy: -0.36, reach: 1.4 }, capybara: { tilt: -0.22, armLx: -0.4, armRx: -0.3, legLx: -0.3, ears: sin(t * 9) * 0.12, mouth: 0.1 }, guinea: { squat: 0.34, nod: 0.05, tuck: 0.5, ears: 0.3, mouth: 0.2 } }[s] }),
  snooze: (t, s) => ({ watch: 0, ...{ cat: { tilt: -0.3, armLx: -0.8, armRx: -0.5, legLx: -0.2, wag: 0.4 }, dog: { tilt: -0.35, armLx: -0.9, armRx: -1.1, legLx: -0.4, legRx: -0.2, wag: 0.4 }, koala: { nod: 0.1, tilt: 0.24, armLx: -0.36, armRx: -0.36, armLy: 0.36, armRy: -0.36, reach: 1.4 }, capybara: { tilt: -0.22, armLx: -0.3, armRx: -0.3, legLx: -0.2 }, guinea: { squat: 0.34, tuck: 0.5, ears: 0.34 } }[s], mouth: Math.max(0, sin(t * 1.9)) * 0.12 }),
  nibble: (t) => ({ nod: 0.3 + sin(t * 13) * 0.08, watch: 0, mouth: Math.abs(sin(t * 13)), ears: sin(t * 13) * 0.06 }),
};
