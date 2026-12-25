// Two pets on the way, sculpted but not in the game yet: a teddy bear and a duckling. Same rules as shapes.ts.
import { box, cone, ell } from './sdf';
import type { Recipe } from './shapes';
const M = { mir: true }, H = { bone: 'head' as const }, E = { bone: 'ear' as const, mir: true }, A = { bone: 'arm' as const, mir: true }, L = { bone: 'leg' as const, mir: true };

/** Wool for the bear: coat, lighter snout and tummy, felt soles and inner ears, and the one patch it was mended with. */
export interface BearWool { coat: string; light: string; felt: string; patch: string }
export const BEAR_WOOLS: Record<'caramel' | 'cocoa' | 'chestnut', BearWool> = {
  caramel: { coat: '#b57a48', light: '#d3a06c', felt: '#8a5636', patch: '#6f9bb8' }, cocoa: { coat: '#80573f', light: '#a97d5c', felt: '#d2a583', patch: '#d98a7a' }, chestnut: { coat: '#a05c40', light: '#c98f6a', felt: '#e3bd94', patch: '#7fa886' },
};
/** An old-fashioned teddy bear: long snout, arms held out, legs stuck out in front so the felt soles show, and a mended tummy. */
export const bear = ({ coat: K, light: T, felt: F, patch: P }: BearWool = BEAR_WOOLS.caramel): Recipe => {
  const soles = ell([.215, .125, .345], [.066, .072, .034], F, M), patch = box([-.072, .335, .19], [.046, .044, .1], .012);
  return {
    bald: [soles, patch],
    parts: [
      ell([0, .265, -.04], [.245, .265, .22], K),
      ell([0, .645, 0], [.315, .285, .275], K, { ...H, k: .06 }), ell([.14, .56, .08], [.16, .14, .15], K, { ...M, ...H, k: .08 }), ell([0, .56, .27], [.122, .098, .15], T, { ...H, k: .05, sharp: 4 }),
      ell([.268, .855, -.03], [.108, .106, .055], K, { ...E, k: .025 }),
      cone([.2, .37, .02], [.325, .215, .1], .078, .084, K, { ...A, k: .035 }), cone([.13, .11, .06], [.205, .115, .24], .1, .098, K, { ...L, k: .04 }), ell([.21, .122, .3], [.096, .102, .05], K, { ...L, k: .03 }),
      ell([0, .14, -.25], [.06, .056, .055], K, { bone: 'tail1', k: .04 }),
    ],
    paints: [
      { shape: ell([0, .27, .2], [.14, .165, .12]), col: T, soft: .04 }, { shape: ell([.27, .852, .03], [.062, .06, .045], '', M), col: F, soft: .018 }, { shape: soles, col: F, soft: .008 }, { shape: patch, col: P, soft: .007 },
    ],
    face: { eyes: { x: .135, y: .672, r: .04, yaw: .3 }, nose: { y: .607, r: [.044, .031, .024], col: '#4a2f25' }, mouth: { y: .548, w: .044 }, blush: [.225, .575, .17] },
    pivots: { head: [0, .43, 0], ear: [.255, .79, -.03], tail1: [0, .14, -.22], tail2: [0, .14, -.28], arm: [.2, .38, .02], leg: [.14, .11, .06] },
  };
};

/** Butter yellow with a cocoa cap and back, like a wild duckling, a wide bill, webbed feet and a curl on top. */
export const duck = (): Recipe => {
  const Y = '#ffdf86', C = '#fff4cf', B = '#b88d59', O = '#f29a4c', U = '#e07f3a';
  const bill = [ell([0, .598, .318], [.122, .036, .112], O, { ...H, k: .014, sharp: 6 }), ell([0, .604, .4], [.088, .026, .05], O, { ...H, k: .03, sharp: 6 }), ell([0, .558, .3], [.088, .026, .088], U, { ...H, k: .008, sharp: 6 })];
  const feet = [ell([.125, .032, .14], [.07, .03, .12], O, { ...L, k: .014, sharp: 5 }), ...[[.06, .235], [.125, .262], [.188, .228]].map(([x, z]) => ell([x, .03, z], [.034, .028, .05], O, { ...L, k: .03, sharp: 5 }))];
  return {
    bald: [...bill, ...feet],
    parts: [
      ell([0, .27, -.06], [.295, .24, .31], Y), ell([0, .25, .11], [.225, .2, .17], C, { k: .08 }),
      ell([0, .635, .02], [.315, .28, .285], Y, { ...H, k: .08 }), ell([.14, .56, .1], [.18, .15, .165], Y, { ...M, ...H, k: .08 }), ...bill,
      cone([-.01, .895, .03], [-.03, .965, .02], .036, .016, B, { bone: 'ear', k: .025 }), cone([.02, .895, .02], [.055, .95, .0], .034, .015, B, { bone: 'ear', k: .025 }),
      cone([.262, .345, -.03], [.335, .185, -.12], .078, .04, Y, { ...A, sz: 1.8, k: .035 }), cone([0, .32, -.32], [0, .45, -.45], .1, .026, Y, { bone: 'tail1', k: .06 }), ...feet,
    ],
    paints: [
      { shape: ell([0, .93, -.08], [.2, .13, .24]), col: B, soft: .03 }, { shape: ell([0, .49, -.32], [.2, .15, .21]), col: B, soft: .035 }, { shape: ell([.36, .2, -.13], [.075, .09, .13], '', M), col: B, soft: .025 },
    ],
    face: { eyes: { x: .165, y: .668, r: .04, yaw: .42 }, nostril: [.036, .628], mouth: { y: .572, w: .034 }, blush: [.238, .575, .195] },
    pivots: { head: [0, .43, 0], ear: [0, .89, .02], tail1: [0, .32, -.29], tail2: [0, .4, -.4], arm: [.262, .37, -.02], leg: [.125, .08, .06] },
  };
};
