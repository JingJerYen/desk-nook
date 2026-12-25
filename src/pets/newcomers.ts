// Two pets on the way, sculpted but not in the game yet: a teddy bear and a duckling. Same rules as shapes.ts.
import { box, cone, ell } from './sdf';
import type { Recipe } from './shapes';
const M = { mir: true }, H = { bone: 'head' as const }, E = { bone: 'ear' as const, mir: true }, A = { bone: 'arm' as const, mir: true }, L = { bone: 'leg' as const, mir: true };

/** An old-fashioned teddy bear: long snout, arms held out, legs stuck out in front so the felt soles show, and a mended tummy. */
export const bear = (): Recipe => {
  const K = '#b57a48', T = '#d3a06c', F = '#8a5636', P = '#6f9bb8';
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

/** Lying flat on its tummy with its chin on the desk, wings and webbed feet spread out. Butter yellow with a cocoa cap and back, like a wild duckling. `flat` runs from 0, a plump loaf, to 1, a puddle. */
export const duck = (flat = 0): Recipe => {
  const Y = '#ffdf86', B = '#b88d59', O = '#f29a4c', U = '#e07f3a', at = (loaf: number, puddle: number) => loaf + (puddle - loaf) * flat;
  const chin = at(.15, .115), top = at(.505, .375), wing = at(.45, .53);
  const bill = [ell([0, chin + .004, .48], [.15, .03, .11], O, { ...H, k: .012, sharp: 6 }), ell([0, chin - .006, .56], [.1, .02, .055], O, { ...H, k: .03, sharp: 6 }), ell([.125, chin + .016, .5], [.042, .021, .055], O, { ...M, ...H, k: .025, sharp: 6 }), ell([0, chin - .04, .48], [.112, .026, .1], U, { ...H, k: .006, sharp: 6 })];
  const feet = [ell([.19, .05, -.52], [.07, .03, .12], O, { ...L, k: .014, sharp: 5 }), ...[[.13, -.62], [.205, -.645], [.275, -.605]].map(([x, z]) => ell([x, .048, z], [.035, .028, .05], O, { ...L, k: .03, sharp: 5 }))];
  return {
    bald: [...bill, ...feet],
    parts: [
      ell([0, at(.2, .13), -.17], [at(.32, .385), at(.205, .135), at(.36, .39)], Y),
      ell([0, at(.25, .19), .21], [at(.29, .315), at(.25, .175), .26], Y, { ...H, k: .1 }), ell([.15, at(.155, .115), .27], [at(.18, .21), at(.14, .115), .165], Y, { ...M, ...H, k: .08 }), ...bill,
      cone([-.01, top - .03, .19], [-.032, top + .04, .18], .036, .016, B, { bone: 'ear', k: .04 }), cone([.015, top - .03, .18], [.055, top + .025, .16], .034, .015, B, { bone: 'ear', k: .04 }),
      cone([.27, at(.16, .11), -.1], [wing, .055, -.04], .07, .045, Y, { ...A, sz: 2, k: .04 }), cone([0, at(.25, .16), -.47], [0, at(.37, .27), -.6], .09, .026, Y, { bone: 'tail1', k: .06 }), ...feet,
    ],
    paints: [
      { shape: ell([0, top + .03, .09], [.19, .12, .22]), col: B, soft: .03 }, { shape: ell([0, at(.43, .29), -.24], [.19, .09, .22]), col: B, soft: .035 }, { shape: ell([wing + .035, .05, -.04], [.07, .08, .14], '', M), col: B, soft: .025 },
    ],
    face: { eyes: { x: .165, y: at(.262, .2), r: .037, yaw: .42 }, mouth: { y: chin - .024, w: .034, bill: true }, blush: [.25, at(.175, .13), .39] },
    pivots: { head: [0, at(.2, .13), .03], ear: [0, top - .03, .19], tail1: [0, at(.25, .16), -.44], tail2: [0, at(.32, .23), -.54], arm: [.27, at(.17, .12), -.1], leg: [.19, .06, -.42] },
  };
};
