// Two pets on the way, sculpted but not in the game yet: a Formosan black bear cub and a duckling. Same rules as shapes.ts.
import { cone, ell } from './sdf';
import type { Recipe } from './shapes';
const M = { mir: true }, H = { bone: 'head' as const }, E = { bone: 'ear' as const, mir: true }, A = { bone: 'arm' as const, mir: true }, L = { bone: 'leg' as const, mir: true };

/** Plum-black wool, a shaggy ruff on the cheeks, tan eyebrows, and the white V that Formosan black bears wear on the chest. */
export const bear = (): Recipe => {
  const K = '#625a6c', V = '#fff3d6', T = '#dcb98f', N = '#4a4353';
  return {
    parts: [
      ell([0, .26, -.03], [.262, .268, .235], K),
      ell([0, .64, .02], [.345, .275, .29], K, { ...H, k: .07 }), ell([.235, .545, .06], [.165, .15, .15], K, { ...M, ...H, k: .07 }), ell([0, .56, .27], [.125, .095, .115], T, { ...H, k: .045, sharp: 4 }),
      ell([.285, .865, -.03], [.112, .108, .062], K, { ...E, k: .035 }),
      cone([.18, .31, .09], [.17, .12, .2], .078, .082, K, { ...A, k: .04 }), ell([.2, .085, .13], [.108, .092, .15], K, { ...L, k: .045 }), ell([0, .15, -.25], [.062, .056, .055], K, { bone: 'tail1', k: .05 }),
    ],
    paints: [
      { shape: cone([.02, .245, .24], [.17, .385, .17], .036, .026, '', M), col: V }, { shape: ell([.288, .862, .035], [.066, .062, .05], '', M), col: T, soft: .025 }, { shape: ell([.13, .775, .27], [.04, .024, .07], '', M), col: T, soft: .014 },
      { shape: ell([.2, .07, .29], [.056, .05, .05], '', M), col: T }, { shape: ell([.17, .06, .24], [.09, .05, .09], '', M), col: N, soft: .03 },
    ],
    face: { eyes: { x: .152, y: .665, r: .047, yaw: .32 }, nose: { y: .608, r: [.043, .03, .026], col: '#2c2430' }, mouth: { y: .553, w: .042 }, blush: [.25, .57, .19] },
    pivots: { head: [0, .42, 0], ear: [.27, .8, -.03], tail1: [0, .15, -.22], tail2: [0, .15, -.28], arm: [.18, .33, .07], leg: [.18, .1, .04] },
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
    face: { eyes: { x: .17, y: .672, r: .05, yaw: .42 }, nostril: [.036, .628], mouth: { y: .572, w: .034 }, blush: [.238, .575, .195] },
    pivots: { head: [0, .43, 0], ear: [0, .89, .02], tail1: [0, .32, -.29], tail2: [0, .4, -.4], arm: [.262, .37, -.02], leg: [.125, .08, .06] },
  };
};
