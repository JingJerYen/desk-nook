// Where clothes sit on each body: top of the head, beside an ear, round the neck, on the back. Rest-pose coordinates.
import type { PetMeta } from './format';
import type { Species } from './species';
type V3 = [number, number, number];
export interface Fit {
  /** Hats: spot, forward tilt, size. `tuft` is how far a lock of hair stands up there. */
  top: { at: V3; tilt: number; size: number; tuft?: number };
  /** The bow's spot by one ear, and how it leans. */
  side: { at: V3; turn: V3; size: number };
  /** Round the neck: middle, tilt, ring radius; `swing` turns the knot aside, `hang` is the room below it, 1 being plenty, and `oval` flattens the ring for a neck that is wider than it is deep. */
  neck: { at: V3; tilt: number; r: number; swing: number; hang: number; oval?: number };
  back: { at: V3; tilt: number; size: number };
  eyes: { x: number; y: number; z: number; r: number; yaw: number };
}
const BODY: Record<Species, Omit<Fit, 'eyes'>> = {
  cat: { top: { at: [0, 0.945, 0.05], tilt: 0.05, size: 0.95 }, side: { at: [0.2, 0.885, 0.2], turn: [-0.3, 0.3, -0.32], size: 1.2 }, neck: { at: [0, 0.385, 0.015], tilt: 0.12, r: 0.225, swing: -0.42, hang: 1 }, back: { at: [0, 0.4, -0.2], tilt: 0, size: 1 } },
  dog: { top: { at: [0, 0.945, 0.03], tilt: 0.03, size: 1 }, side: { at: [0.17, 0.905, 0.17], turn: [-0.3, 0.3, -0.32], size: 1.2 }, neck: { at: [0, 0.38, 0.01], tilt: 0.12, r: 0.23, swing: -0.42, hang: 1 }, back: { at: [0, 0.4, -0.22], tilt: 0, size: 1 } },
  koala: { top: { at: [0, 0.94, 0.04], tilt: 0.05, size: 1 }, side: { at: [0.18, 0.895, 0.19], turn: [-0.3, 0.3, -0.32], size: 1.2 }, neck: { at: [0, 0.4, 0.01], tilt: 0.1, r: 0.24, swing: -0.45, hang: 0.8 }, back: { at: [0, 0.42, -0.21], tilt: 0, size: 1 } },
  capybara: { top: { at: [0, 0.86, 0], tilt: 0, size: 1 }, side: { at: [0.17, 0.865, 0.16], turn: [-0.25, 0.25, -0.3], size: 1.2 }, neck: { at: [0, 0.4, 0], tilt: 0.05, r: 0.262, swing: -0.45, hang: 1 }, back: { at: [0, 0.45, -0.28], tilt: 0.1, size: 1 } },
  guinea: { top: { at: [0, 0.575, 0.14], tilt: -0.04, size: 0.86, tuft: 0.07 }, side: { at: [0.13, 0.575, 0.24], turn: [-0.35, 0.25, -0.32], size: 1 }, neck: { at: [0, 0.3, 0.035], tilt: 0.98, r: 0.272, swing: 1.15, hang: 0.45 }, back: { at: [0, 0.48, -0.2], tilt: -0.5, size: 0.7 } },
  bear: { top: { at: [0, 0.905, 0.03], tilt: 0.04, size: 1 }, side: { at: [0.165, 0.885, 0.165], turn: [-0.3, 0.3, -0.32], size: 1.2 }, neck: { at: [0, 0.425, 0.005], tilt: 0.1, r: 0.235, swing: -0.42, hang: 0.9 }, back: { at: [0, 0.42, -0.245], tilt: 0, size: 1 } },
  duck: { top: { at: [0, 0.495, 0.17], tilt: -0.04, size: 0.92, tuft: 0.07 }, side: { at: [0.15, 0.47, 0.29], turn: [-0.35, 0.3, -0.35], size: 1.05 }, neck: { at: [0, 0.2, 0.075], tilt: 1.12, r: 0.29, swing: 1.8, hang: 0.45, oval: 0.86 }, back: { at: [0, 0.385, -0.2], tilt: -0.6, size: 0.75 } },
};
export const fitFor = (s: Species, meta: PetMeta): Fit => ({ ...BODY[s], eyes: meta.eyes });
/** Laid out on the felting mat, worn by nobody. */
export const FLAT: Fit = { top: { at: [0, 0, 0], tilt: 0, size: 1 }, side: { at: [0, 0, 0], turn: [0, 0, 0], size: 1.5 }, neck: { at: [0, 0, 0], tilt: 0, r: 0.2, swing: 0, hang: 1 }, back: { at: [0, 0, 0], tilt: 0, size: 1 }, eyes: { x: 0.158, y: 0, z: 0, r: 0.05, yaw: 0.1 } };
