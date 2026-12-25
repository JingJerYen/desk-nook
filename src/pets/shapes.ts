// Pets as sculpting recipes; the bear and the duck have a file of their own. Front is +z, feet at y = 0, about 1 unit tall.
import { box, cone, ell, type Paint, type Shape, type V3 } from './sdf';
import type { ClothLook, Fabric } from './cloth';
import { bear, duck } from './bear-duck';
import type { Species } from './species';

export interface Face {
  eyes: { x: number; y: number; z?: number; r: number; yaw: number; sleepy?: boolean; iris?: string };
  nose?: { y: number; r: V3; col: string; wedge?: boolean };
  nostril?: [number, number];
  mouth: { y: number; w: number; /** A bill is its own mouth, so no smile is drawn. */ bill?: boolean };
  blush: V3;
  brow?: { x: number; y: number; col: string };
  whiskers?: boolean;
}
/** Clothes sewn onto the body: fabrics are laid down in order, later ones on top. Buttons sit on the front at x, y. */
export interface Outfit { look: ClothLook; sewn: [Fabric, Shape][]; buttons: [number, number][]; buttonSize: number }
/** `bald` marks smooth felt without a coat, such as a bill. */
export interface Recipe { parts: Shape[]; paints: Paint[]; bald?: Shape[]; fleece?: boolean; outfit?: Outfit; face: Face; pivots: { head: V3; ear: V3; tail1: V3; tail2: V3; arm: V3; leg: V3 } }
const M = { mir: true };
const H = { bone: 'head' as const }, E = { bone: 'ear' as const, mir: true }, A = { bone: 'arm' as const, mir: true }, L = { bone: 'leg' as const, mir: true };

const cat = (): Recipe => {
  const O = '#f0a04b', W = '#fff6e8', D = '#cf7526', P = '#f4a6a0';
  return {
    parts: [
      ell([0, .25, -.03], [.235, .25, .215], O),
      ell([0, .64, .04], [.375, .30, .31], O, { ...H, k: .07 }), ell([.17, .56, .16], [.17, .14, .14], O, { ...M, ...H, k: .09 }),
      cone([.215, .84, .02], [.285, 1.03, 0], .115, .028, O, { ...E, sz: .62, k: .05 }), ell([.052, .545, .315], [.072, .056, .055], W, { ...M, ...H, k: .035 }),
      cone([.105, .24, .13], [.115, .06, .19], .07, .072, O, { ...A, k: .04 }), ell([.2, .075, .06], [.105, .075, .14], O, { ...L, k: .05 }),
      cone([.1, .1, -.2], [.36, .1, -.26], .06, .06, O, { bone: 'tail1', k: .05 }), cone([.36, .1, -.26], [.47, .27, -.2], .06, .062, O, { bone: 'tail2', k: .04 }), cone([.47, .27, -.2], [.42, .42, -.14], .062, .058, O, { bone: 'tail2', k: .04 }),
    ],
    paints: [
      { shape: ell([0, .23, .2], [.135, .2, .13]), col: W }, { shape: ell([0, .5, .38], [.17, .115, .2]), col: W }, { shape: cone([0, .6, .38], [0, .78, .36], .05, .01), col: W },
      { shape: ell([.115, .03, .22], [.1, .08, .12], '', M), col: W }, { shape: ell([.42, .46, -.14], [.1, .1, .1]), col: W }, { shape: cone([.235, .85, .1], [.283, .985, .075], .058, .014, '', M), col: P },
      ...[0, .085].map((x, i) => ({ shape: cone([x, .845 - i * .01, .27 - i * .02], [x * 1.25, .975, .1], .018, .022, '', M), col: D })),
      ...[.57, .635].map((y) => ({ shape: cone([.31, y, .2], [.45, y + .015, .05], .013, .02, '', M), col: D })),
      ...[.2, .3].map((y) => ({ shape: cone([.19, y, .03], [.3, y + .02, -.14], .014, .02, '', M), col: D })),
      { shape: ell([.45, .2, -.22], [.12, .024, .12]), col: D }, { shape: ell([.45, .3, -.2], [.12, .024, .12]), col: D },
    ],
    face: { eyes: { x: .158, y: .635, r: .052, yaw: .32 }, nose: { y: .578, r: [.027, .018, .016], col: '#e88b86' }, mouth: { y: .545, w: .045 }, blush: [.245, .555, .262], whiskers: true },
    pivots: { head: [0, .42, 0], ear: [.2, .82, .02], tail1: [.1, .1, -.2], tail2: [.36, .1, -.26], arm: [.1, .27, .1], leg: [.18, .1, 0] },
  };
};

const dog = (): Recipe => {
  const B = '#b9794a', W = '#fff4e4', K = '#7d4a2c';
  return {
    parts: [
      ell([0, .25, -.04], [.235, .25, .225], W),
      ell([0, .64, .02], [.345, .30, .30], W, { ...H, k: .07 }), ell([.15, .555, .14], [.16, .135, .14], W, { ...M, ...H, k: .09 }), ell([0, .545, .30], [.135, .1, .115], W, { ...H, k: .05 }),
      cone([.29, .82, -.02], [.43, .52, .06], .085, .115, K, { ...E, sz: .55, k: .03, sharp: 4 }),
      cone([.105, .24, .13], [.115, .065, .19], .075, .078, W, { ...A, k: .04 }), ell([.205, .08, .06], [.11, .08, .145], W, { ...L, k: .05 }),
      cone([0, .2, -.24], [.06, .31, -.31], .06, .05, W, { bone: 'tail1', k: .05 }), cone([.06, .31, -.31], [.12, .42, -.34], .05, .04, W, { bone: 'tail2', k: .04 }),
    ],
    paints: [
      { shape: ell([.24, .72, .12], [.215, .24, .3]), col: B }, { shape: ell([-.3, .8, -.05], [.2, .2, .24]), col: B }, { shape: ell([.1, .3, -.24], [.26, .2, .2]), col: B },
      { shape: ell([.13, .43, -.35], [.07, .06, .07]), col: B }, { shape: ell([.115, 0, .22], [.12, .045, .13], '', M), col: W },
    ],
    face: { eyes: { x: .142, y: .655, r: .05, yaw: .32 }, nose: { y: .6, r: [.05, .036, .03], col: '#2f2422' }, mouth: { y: .54, w: .055 }, blush: [.235, .565, .235], brow: { x: .14, y: .755, col: K } },
    pivots: { head: [0, .42, 0], ear: [.28, .82, -.01], tail1: [0, .2, -.22], tail2: [.06, .31, -.31], arm: [.1, .27, .1], leg: [.18, .1, 0] },
  };
};

const koala = (): Recipe => {
  const G = '#a3aec4', W = '#f6f3ee', P = '#e9b9b7';
  return {
    parts: [
      ell([0, .26, -.03], [.25, .265, .225], G),
      ell([0, .645, .03], [.36, .29, .295], G, { ...H, k: .07 }), ell([.16, .56, .14], [.165, .14, .14], G, { ...M, ...H, k: .09 }), ell([.375, .80, -.02], [.165, .16, .085], G, { ...E, k: .035 }),
      cone([.2, .34, .08], [.13, .25, .23], .078, .07, G, { ...A, k: .035 }), ell([.185, .085, .13], [.1, .09, .14], G, { ...L, k: .045 }), ell([0, .12, -.22], [.07, .06, .06], G, { bone: 'tail1', k: .05 }),
    ],
    paints: [
      { shape: ell([0, .3, .24], [.15, .17, .17]), col: W }, { shape: ell([.385, .795, .075], [.105, .1, .07], '', M), col: W, soft: .02 }, { shape: ell([.385, .785, .085], [.06, .058, .06], '', M), col: P, soft: .03, a: .7 },
      { shape: ell([0, .475, .3], [.12, .055, .14]), col: W, soft: .02 }, { shape: ell([.185, .06, .27], [.05, .045, .05], '', M), col: P },
    ],
    face: { eyes: { x: .172, y: .665, r: .045, yaw: .32 }, nose: { y: .625, r: [.062, .088, .045], col: '#3a3a44' }, mouth: { y: .512, w: .035 }, blush: [.25, .57, .22] },
    pivots: { head: [0, .42, 0], ear: [.29, .77, -.01], tail1: [0, .12, -.2], tail2: [0, .12, -.25], arm: [.2, .35, .06], leg: [.18, .1, .04] },
  };
};

const capybara = (): Recipe => {
  const B = '#b98556', C = '#d6ad7c', D = '#6d4630', N = '#5a3b2c';
  return {
    parts: [
      ell([0, .265, -.07], [.285, .265, .3], B),
      box([0, .635, 0], [.29, .215, .25], .18, B, { ...H, k: .09 }), box([0, .585, .22], [.225, .165, .17], .125, B, { ...H, k: .07 }), ell([.225, .845, -.08], [.052, .05, .034], B, { ...E, k: .03 }),
      cone([.125, .2, .15], [.13, .055, .19], .075, .07, B, { ...A, k: .04 }), ell([.245, .075, .03], [.095, .075, .15], B, { ...L, k: .05 }), ell([0, .16, -.36], [.05, .05, .05], B, { bone: 'tail1', k: .05 }),
    ],
    paints: [
      { shape: ell([0, .2, .22], [.17, .2, .15]), col: C, soft: .05 }, { shape: ell([0, .5, .38], [.215, .105, .14]), col: C, soft: .03 }, { shape: ell([0, .69, .36], [.13, .046, .12]), col: N },
      { shape: ell([.13, 0, .24], [.1, .05, .1], '', M), col: D, soft: .02 }, { shape: ell([.25, 0, .12], [.1, .045, .1], '', M), col: D, soft: .02 }, { shape: ell([.225, .848, -.04], [.03, .028, .03], '', M), col: D },
    ],
    face: { eyes: { x: .222, y: .742, r: .043, yaw: .66, sleepy: true }, nostril: [.062, .692], mouth: { y: .54, w: .055 }, blush: [.262, .645, .17] },
    pivots: { head: [0, .43, -.02], ear: [.215, .82, -.08], tail1: [0, .16, -.3], tail2: [0, .16, -.38], arm: [.12, .23, .12], leg: [.22, .1, -.02] },
  };
};

const guinea = (): Recipe => {
  const W = '#fff7ea', O = '#e19a4e', K = '#4a3a36', P = '#eeb0a4';
  return {
    parts: [
      ell([0, .27, -.13], [.27, .265, .33], W), ell([0, .34, .16], [.255, .245, .24], W, { ...H, k: .12 }), ell([0, .27, .34], [.14, .115, .1], W, { ...H, k: .08 }),
      ell([0, .585, .17], [.06, .055, .07], O, { ...H, k: .03, sharp: 4 }), ell([0, .625, .2], [.03, .035, .035], O, { ...H, k: .03, sharp: 4 }),
      cone([.215, .505, .08], [.32, .42, .1], .06, .075, K, { ...E, sz: .5, k: .025, sharp: 4 }),
      ell([.13, .045, .24], [.062, .045, .085], P, { ...A, k: .025, sharp: 4 }), ell([.17, .045, -.22], [.065, .045, .1], P, { ...L, k: .025, sharp: 4 }),
    ],
    paints: [{ shape: ell([.24, .42, .2], [.195, .21, .22]), col: O }, { shape: ell([-.24, .42, .2], [.195, .21, .22]), col: K }, { shape: ell([0, .36, -.36], [.5, .5, .17]), col: O }, { shape: ell([-.2, .42, -.14], [.17, .2, .12]), col: K }],
    face: { eyes: { x: .17, y: .385, z: .325, r: .043, yaw: .45 }, nose: { y: .325, r: [.03, .02, .016], col: '#e58f88' }, mouth: { y: .285, w: .034 }, blush: [.215, .3, .29] },
    pivots: { head: [0, .28, .02], ear: [.2, .5, .08], tail1: [0, .2, -.4], tail2: [0, .2, -.45], arm: [.13, .09, .2], leg: [.17, .09, -.2] },
  };
};
export const RECIPES: Record<Species, () => Recipe> = { cat, dog, koala, capybara, guinea, bear, duck };
