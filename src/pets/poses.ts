// Body language for the signature tricks: each pose says where the parts want to be, the animator glides there.
import type { EyeMode } from './face';
import { LOUNGING, type LoungePose } from './lounging';
import type { Species } from './species';
export type Pose = 'stand' | 'perch' | 'meddle' | 'stare' | 'swipe' | 'peer' | 'bow' | 'tilt' | 'leap' | 'carry' | 'crouch' | 'soak' | 'glance' | 'hug' | 'perk' | 'nibble' | 'answer' | 'melt' | 'snooze' | 'open' | 'embrace' | 'nestle' | 'glide' | 'aim' | LoungePose;
/** Radians, added on top of the everyday motion. `watch` is how much the head may follow what it looks at, `tuck` pulls the legs in, `flop` tips the whole pet over the way it lies when petted. */
export interface Shape { lean: number; nod: number; tilt: number; turn: number; armLx: number; armLy: number; armRx: number; armRy: number; reach: number; ears: number; wagSpeed: number; wag: number; squat: number; tuck: number; legLx: number; legRx: number; flop: number; watch: number; mouth: number; eyes: EyeMode }
/** Arms held out to the sides instead of hanging down: raising them turns the shoulder another way. */
export const armsOut = (s: Species): boolean => s === 'bear' || s === 'duck';
export const STAND: Shape = { lean: 0, nod: 0, tilt: 0, turn: 0, armLx: 0, armLy: 0, armRx: 0, armRy: 0, reach: 1, ears: 0, wagSpeed: 1, wag: 1, squat: 0, tuck: 0, legLx: 0, legRx: 0, flop: 0, watch: 1, mouth: 0, eyes: 'open' };

/** Giving in to a long cuddle. `roll` tips the whole pet over sideways and `tip` leans it back, in radians; `turn` swings it round afterwards so you see its side, `mid` is the height of its middle when upright and `rest` when lying down. */
export const FLOP: Record<Species, { roll: number; tip: number; turn?: number; mid: number; rest: number; speed: number }> = {
  cat: { roll: 1.4, tip: 0.35, mid: 0.45, rest: 0.29, speed: 5 }, dog: { roll: 2.2, tip: 0.5, mid: 0.45, rest: 0.33, speed: 6 }, koala: { roll: 0, tip: 0.16, mid: 0.3, rest: 0.3, speed: 3 },
  capybara: { roll: 1.5, tip: 0.2, mid: 0.45, rest: 0.3, speed: 2.4 }, guinea: { roll: 0, tip: 0, mid: 0, rest: 0, speed: 2 },
  bear: { roll: 0, tip: 0.8, mid: 0.36, rest: 0.29, speed: 4 }, duck: { roll: 2.35, tip: 0.05, turn: -0.4, mid: 0.22, rest: 0.25, speed: 5 },
};
/** Full turns on the spot when called. */
export const TWIRLS: Record<Species, number> = { cat: 1, dog: 2, koala: 0, capybara: 0, guinea: 0, bear: 0, duck: 1 };

/** The moment within a swipe when the paw meets the thing. */
export const SWIPE_HIT = 0.5, SWIPE_TIME = 0.85;
const { sin } = Math;
export const POSES: Record<Pose, (t: number, s: Species) => Partial<Shape>> = {
  // the bear: arms wide and bobbing, then closing around your finger
  open: (t) => ({ armLx: -0.25 + sin(t * 5) * 0.16, armRx: -0.25 + sin(t * 5) * 0.16, armLy: -0.2, armRy: 0.2, reach: 1.1, nod: -0.08, tilt: sin(t * 2.5) * 0.1, ears: sin(t * 5) * 0.08, mouth: 0.5 }),
  embrace: (t) => { const k = Math.min(1, t / 1.4); return { armLy: -1.12 * k, armRy: 1.12 * k, armLx: 0.12 * k, armRx: 0.12 * k, reach: 1 + 0.22 * k, nod: -0.06 * k, tilt: 0.12 * k + sin(t * 1.3) * 0.05, watch: 1 - 0.4 * k, ears: 0.1, eyes: t > 0.5 ? 'happy' : 'open' }; },
  nestle: (t) => ({ armLy: -1.16, armRy: 1.16, armLx: 0.16, armRx: 0.16, reach: 1.24, nod: 0.02, tilt: 0.24 + sin(t * 0.9) * 0.03, lean: 0.03, squat: 0.05, watch: 0.5, ears: 0.14, wag: 0, eyes: 'closed' }),
  // the duck: chin up, wings back, feet trailing; and wound up before you let go
  glide: (t) => ({ nod: -0.2, armLx: -0.35, armRx: -0.35, armLy: 0.75, armRy: -0.75, legLx: 0.25 + sin(t * 20) * 0.12, legRx: 0.25 - sin(t * 20) * 0.12, watch: 0, eyes: 'happy' }),
  aim: (t) => ({ nod: 0.03, squat: 0.1, legLx: Math.max(0, sin(t * 16)) * 0.5, legRx: Math.max(0, -sin(t * 16)) * 0.5, wagSpeed: 3, wag: 2, watch: 0 }),
  stand: () => ({}),
  perch: () => ({ lean: -0.3, nod: 0.12, wag: 1.6 }), // chest up on the cushion, for one that otherwise lies flat
  stare: () => ({ ears: -0.08, wagSpeed: 0.7, wag: 1.5 }),
  // paw up, a held breath, then the slap
  swipe: (t) => (t < SWIPE_HIT - 0.08 ? { armRx: -1.9, armRy: 0.35, reach: 1.35, tilt: -0.1, ears: -0.1, wag: 2 } : t < SWIPE_HIT + 0.14 ? { armRx: -0.75, armRy: -0.35, reach: 1.7, lean: 0.16, nod: 0.12, watch: 0.3, ears: -0.1 } : {}),
  // leaning over your work with one arm out; the face stays in view
  meddle: (t, s) => ({ lean: s === 'duck' ? -0.24 : 0.1, nod: -0.06, tilt: 0.2 + sin(t * 5) * 0.03, ears: 0.12, wagSpeed: 1.8, wag: 1.8, watch: 0.5 }),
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
  // glad you called: the dog and the cat turn circles, the koala wants to be picked up, the capybara nods, the bear waves both arms, the duck flaps and spins on its belly
  answer: (t, s) => (s === 'koala' ? { armLx: -2, armRx: -2, armLy: -0.2, armRy: 0.2, reach: 1.3, nod: -0.18, tilt: sin(t * 6) * 0.14, mouth: 0.6, eyes: 'happy' } : s === 'capybara' ? { nod: Math.max(0, sin(t * 8)) * 0.34, ears: sin(t * 16) * 0.2, watch: 0.4, eyes: 'happy' } : s === 'bear' ? { armLx: -0.65 + sin(t * 13) * 0.3, armRx: -0.65 - sin(t * 13) * 0.3, tilt: sin(t * 6.5) * 0.12, mouth: 1, eyes: 'happy' } : s === 'duck' ? { armLx: -0.55 + sin(t * 24) * 0.5, armRx: -0.55 + sin(t * 24) * 0.5, nod: -0.2, wagSpeed: 2, wag: 2, eyes: 'happy' } : { armLx: -1, armRx: -1, ears: 0.15, wagSpeed: 1.4, wag: 1.6, mouth: 1, eyes: 'happy' }),
  // petted for a while: the cat kneads the air, the dog kicks, the koala holds on to your finger, the capybara keels over, the guinea pig turns into a puddle, the bear drops onto its back, the duck paddles upside down
  melt: (t, s) => ({ eyes: 'happy', watch: 0, mouth: 0.4, ...{
    cat: { tilt: -0.3, armLx: -1 + sin(t * 5) * 0.45, armRx: -1 - sin(t * 5) * 0.45, reach: 1.15, legLx: -0.3, legRx: -0.15, wagSpeed: 0.6, wag: 1.4 }, dog: { tilt: -0.35 + sin(t * 3) * 0.06, armLx: -0.9, armRx: -1.1, legLx: -0.4 + sin(t * 26) * 0.5, legRx: -0.2, wagSpeed: 1.2, wag: 2, mouth: 0.9 },
    koala: { nod: 0.16, tilt: 0.2 + sin(t * 1.6) * 0.05, armLx: -0.42, armRx: -0.42, armLy: 0.36, armRy: -0.36, reach: 1.4 }, capybara: { tilt: -0.22, armLx: -0.4, armRx: -0.3, legLx: -0.3, ears: sin(t * 9) * 0.12, mouth: 0.1 }, guinea: { squat: 0.34, nod: 0.05, tuck: 0.5, ears: 0.3, mouth: 0.2 },
    bear: { nod: 0.42, tilt: sin(t * 2) * 0.08, armLx: -0.3 + sin(t * 3.2) * 0.22, armRx: -0.3 - sin(t * 3.2) * 0.22, legLx: sin(t * 4) * 0.14, legRx: -sin(t * 4) * 0.14 }, duck: { nod: -0.1, armLx: -0.3 + sin(t * 4) * 0.15, armRx: -0.3 + sin(t * 4) * 0.15, legLx: sin(t * 10) * 0.45, legRx: -sin(t * 10) * 0.45 } }[s] }),
  snooze: (t, s) => ({ watch: 0, ...{ cat: { tilt: -0.3, armLx: -0.8, armRx: -0.5, legLx: -0.2, wag: 0.4 }, dog: { tilt: -0.35, armLx: -0.9, armRx: -1.1, legLx: -0.4, legRx: -0.2, wag: 0.4 }, koala: { nod: 0.1, tilt: 0.24, armLx: -0.36, armRx: -0.36, armLy: 0.36, armRy: -0.36, reach: 1.4 }, capybara: { tilt: -0.22, armLx: -0.3, armRx: -0.3, legLx: -0.2 }, guinea: { squat: 0.34, tuck: 0.5, ears: 0.34 }, bear: { nod: 0.38, tilt: 0.16, armLx: -0.2, armRx: -0.2 }, duck: { armLx: -0.2, armRx: -0.2, legLx: Math.max(0, sin(t * 1.1) - 0.8) * 2 } }[s], mouth: Math.max(0, sin(t * 1.9)) * 0.12 }),
  ...LOUNGING,
  nibble: (t) => ({ nod: 0.3 + sin(t * 13) * 0.08, watch: 0, mouth: Math.abs(sin(t * 13)), ears: sin(t * 13) * 0.06 }),
};
