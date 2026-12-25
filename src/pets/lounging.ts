// How each pet uses each piece of furniture: where it sits, seen from the piece, and what its body does there.
import type { FurnitureId } from '../core/furniture';
import type { Shape } from './poses';
import type { Species } from './species';
export type LoungePose = 'nest' | 'sit' | 'gaze' | 'hide' | 'peek' | 'ride' | 'whee' | 'shade' | 'bonk';
/** From the middle of the piece, which looks towards +z. `turn` is the way the pet faces, `size` how far it curls up, `rise` how much higher it stands to look over an edge. */
export interface Seat { x: number; y: number; z: number; turn: number; size: number; rise: number }
const { sin, max } = Math, LOW: Species[] = ['guinea', 'duck'], low = (s: Species): boolean => LOW.includes(s);
type By<V> = Record<Species, V>;
const seat = (x: number, y: number, z: number, turn = 0, size = 1, rise = 0): Seat => ({ x, y, z, turn, size, rise });
const SEAT: Record<FurnitureId, (s: Species) => Seat> = {
  donut: (s) => ({ cat: seat(0, 0.17, -0.02, 0.3), dog: seat(0.02, 0.17, 0.02), koala: seat(0, 0.16, 0.06), capybara: seat(0, 0.2, 0), guinea: seat(0, 0.16, 0.02), bear: seat(0, 0.22, -0.02), duck: seat(0, 0.2, 0) })[s],
  pudding: (s) => seat(0, low(s) ? 0.42 : 0.4, s === 'bear' ? -0.1 : low(s) ? -0.04 : -0.02),
  lamp: (s) => seat(-0.82, 0, low(s) ? 0.3 : 0.24, 0.5),
  box: (s) => (s === 'duck' ? seat(-0.06, 0.12, -0.13, 0.85, 0.82, 0.17) : s === 'guinea' ? seat(-0.06, 0.05, -0.13, 0.85, 0.82, 0.24) : s === 'cat' || s === 'dog' ? seat(-0.07, 0.05, -0.15, 0.8, 0.79, 0.06) : seat(-0.05, 0.05, -0.1, 0.8, 0.84, 0.03)), // the nose fits into a corner while it hides
  swing: (s) => seat(0, 0.335, s === 'bear' ? -0.06 : 0),
  tree: (s) => (s === 'koala' ? seat(-0.44, 0.02, 0.1, 1.15) : seat(-0.3, 0.02, low(s) ? 0.55 : 0.6, 0.25)),
};
export const seatOf = (id: FurnitureId, s: Species): Seat => SEAT[id](s);

type Pose = (t: number, s: Species) => Partial<Shape>;
/** One bed, seven ways: head on the rim, paws everywhere, hugging a leaf, as if in a hot spring, only a face, stuck, and like an egg in a nest. */
const NEST: By<(t: number) => Partial<Shape>> = {
  cat: () => ({ lean: 0.26, nod: -0.02, tilt: 0.24, squat: 0.16, eyes: 'closed', armLx: -0.9, armRx: -0.9, wag: 0, reach: 1.1 }), dog: (t) => ({ lean: 0.32, nod: -0.16, tilt: -0.16, squat: 0.08, eyes: 'happy', armLx: -1.25, armRx: -1.25, armLy: -0.2, armRy: 0.2, reach: 1.25, ears: 0.1, mouth: 0.7 + sin(t * 2.2) * 0.2 }),
  koala: () => ({ lean: 0.34, nod: 0.22, tilt: 0.12, eyes: 'closed', armLx: -0.7, armRx: -0.7, armLy: -0.3, armRy: 0.3, reach: 1.35 }), capybara: () => ({ squat: 0.12, nod: 0.05, eyes: 'closed' }), guinea: () => ({ squat: 0.3, tuck: 0.6, eyes: 'closed' }),
  bear: (t) => ({ flop: 1, nod: 0.42, tilt: sin(t * 1.2) * 0.05, armLx: -0.3, armRx: -0.3, legLx: sin(t * 2) * 0.08, legRx: -sin(t * 2) * 0.08, mouth: 0.4, eyes: 'happy' }), duck: () => ({ nod: -0.05, eyes: 'closed' }),
};
/** On the pudding the cat kneads, the bear and the dog kick their legs, and the rest simply enjoy it. */
const SIT: By<(t: number) => Partial<Shape>> = {
  cat: (t) => ({ armLx: -0.45 + sin(t * 5) * 0.3, armRx: -0.45 - sin(t * 5) * 0.3, lean: 0.06 }), dog: (t) => ({ mouth: 0.8, wagSpeed: 1.4, wag: 1.8, legLx: -0.25 + sin(t * 4) * 0.2, legRx: -0.25 - sin(t * 4) * 0.2 }), koala: (t) => ({ tilt: sin(t * 1.4) * 0.14, nod: 0.06 }),
  capybara: () => ({ nod: 0.02, ears: 0.1, mouth: 0.3 }), guinea: (t) => ({ ears: 0.15, squat: 0.06, mouth: max(0, sin(t * 3)) * 0.4 }), bear: (t) => ({ legLx: -0.2 + sin(t * 4) * 0.25, legRx: -0.2 - sin(t * 4) * 0.25, armLx: -0.15, armRx: -0.15 }), duck: (t) => ({ wag: 1.8, wagSpeed: 2, armLx: -0.15 + sin(t * 3) * 0.12, armRx: -0.15 + sin(t * 3) * 0.12 }),
};
export const LOUNGING: Record<LoungePose, Pose> = {
  nest: (t, s) => ({ watch: 0, ...NEST[s](t) }),
  sit: (t, s) => ({ eyes: 'happy', watch: 0.3, mouth: 0.3, ...SIT[s](t) }),
  // warm light: the cat keeps trying to touch it, the koala dozes off in it, everybody else looks up
  gaze: (t, s) => ({ nod: -0.14, mouth: 0.4, ears: 0.15, watch: 0, wag: 1.2, ...(s === 'cat' ? { armRx: -1.25 - max(0, sin(t * 2.4)) * 0.5, armRy: 0.25, reach: 1.25, mouth: 0 } : s === 'koala' || s === 'capybara' ? { eyes: 'closed', nod: 0.04, tilt: 0.1, mouth: 0 } : {}) }),
  // in the box: down with only the ears out, then both paws on the edge
  hide: (t, s) => ({ squat: low(s) ? 0.2 : 0.4, tuck: 0.95, nod: 0.06, watch: 0, wag: 0.2, ears: sin(t * 9) * max(0, sin(t * 1.3)) * 0.2, armLx: -0.3, armRx: -0.3 }),
  peek: (t, s) => ({ tuck: 0.95, lean: 0.12, nod: -0.06, tilt: 0.12, ears: 0.05, watch: 0.7, turn: t < 0.5 ? 0.35 : t < 1 ? -0.35 : 0, armLx: -1.75, armRx: -1.75, armLy: -0.12, armRy: 0.12, reach: 1.3, ...(s === 'bear' || s === 'duck' ? { armLx: -0.2, armRx: -0.2, armLy: -0.7, armRy: 0.7 } : {}) }),
  ride: (t, s) => ({ armLx: -0.9, armRx: -0.9, armLy: 0.5, armRy: -0.5, reach: 1.2, ears: 0.1, legLx: -0.4 + sin(t * 2) * 0.1, legRx: -0.4 - sin(t * 2) * 0.1, mouth: 0.3, watch: 0.5, ...(s === 'bear' || s === 'duck' ? { armLx: -0.25, armRx: -0.25, armLy: -0.15, armRy: 0.15 } : {}) }),
  whee: (t, s) => ({ armLx: -1.5 + sin(t * 9) * 0.12, armRx: -1.5 - sin(t * 9) * 0.12, armLy: 0.3, armRy: -0.3, reach: 1.25, ears: 0.4, legLx: s === 'duck' ? 0 : -0.65, legRx: s === 'duck' ? 0 : -0.65, mouth: 1, eyes: 'happy', watch: 0, ...(s === 'bear' || s === 'duck' ? { armLx: -0.7 + sin(t * 12) * 0.15, armRx: -0.7 + sin(t * 12) * 0.15, armLy: 0, armRy: 0 } : {}) }),
  // under the tree: looking up at the fruit; and then one comes down
  shade: (t) => ({ nod: -0.26, tilt: sin(t * 1.1) * 0.12, watch: 0.2, ears: 0.05, wag: 1.3 }),
  bonk: (t) => ({ squat: 0.12, nod: 0.12, tilt: sin(t * 12) * 0.12 * max(0, 1 - t), ears: 0.3, eyes: t < 0.8 ? 'closed' : 'open', mouth: t < 0.5 ? 0.8 : 0, watch: 0 }),
};
