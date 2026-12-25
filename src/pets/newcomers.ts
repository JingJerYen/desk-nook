// Two pets on the way, sculpted but not in the game yet: a teddy bear in homemade clothes and a duckling. Same rules as shapes.ts.
import type { ClothLook } from './cloth';
import { box, cone, ell } from './sdf';
import type { Recipe } from './shapes';
const M = { mir: true }, H = { bone: 'head' as const }, E = { bone: 'ear' as const, mir: true }, A = { bone: 'arm' as const, mir: true }, L = { bone: 'leg' as const, mir: true };

export type BearWear = Omit<ClothLook, 'leg'>;
export const BEAR_WEAR: Record<'garden' | 'autumn', BearWear> = {
  garden: { cord: '#b98a50', vest: '#f1e7d0', sleeve: '#8f9f58', plaid: ['#eadcc0', '#a8492f', '#3d3436'], button: '#2b2426' },
  autumn: { cord: '#5f7355', vest: '#f3dfb4', sleeve: '#dd9a3c', plaid: ['#efe3c8', '#4f7d8c', '#8a3d33'], button: '#6b4328' },
};
/** A well-loved teddy in curly sand fleece. Someone sewed its clothes from leftovers: corduroy trousers, a plaid shirt that matches its soles, a vest and odd sleeves. Its arms are always held out for a hug. */
export const bear = (wear: BearWear = BEAR_WEAR.garden): Recipe => {
  const K = '#b8946a', D = '#8f6c49', T = '#c8a67c';
  return {
    fleece: true,
    parts: [
      ell([0, .19, -.04], [.25, .19, .22], K), ell([0, .09, -.03], [.215, .09, .19], K), ell([0, .33, -.03], [.2, .16, .175], K, { k: .03 }), ell([0, .365, -.035], [.224, .118, .2], K, { k: .012 }), ell([0, .285, -.035], [.262, .026, .232], K, { k: .022 }),
      ell([0, .68, .01], [.295, .25, .25], K, { ...H, k: .03 }), ell([.13, .6, .07], [.17, .15, .16], K, { ...M, ...H, k: .08 }), ell([0, .59, .24], [.125, .098, .135], K, { ...H, k: .06 }),
      cone([.21, .845, .005], [.262, .878, .012], .086, .078, K, { ...E, sz: .6, k: .02 }),
      cone([.17, .4, -.01], [.35, .385, .04], .083, .09, K, { ...A, k: .02 }), ell([.425, .385, .055], [.086, .09, .082], K, { ...A, k: .02 }),
      cone([.125, .125, .03], [.205, .118, .27], .118, .102, K, { ...L, k: .035 }), ell([.222, .125, .345], [.105, .112, .07], K, { ...L, k: .015 }),
      ell([0, .15, -.255], [.06, .056, .055], K, { bone: 'tail1', k: .03 }),
    ],
    paints: [{ shape: ell([.262, .862, .062], [.05, .036, .03], '', M), col: D, soft: .02 }, { shape: ell([0, .585, .32], [.11, .085, .1]), col: T, soft: .04 }],
    outfit: {
      look: { ...wear, leg: [[.125, .125, .03], [.205, .118, .27]] }, buttons: [[0, .4], [0, .315]], buttonSize: .025,
      sewn: [
        ['cord', ell([0, .2, -.04], [.3, .2, .27])], ['cord', box([0, .06, -.03], [.25, .1, .24], .01)], ['cord', cone([.125, .125, .03], [.205, .118, .262], .14, .125, '', M)],
        ['vest', box([0, .385, -.03], [.3, .123, .26], .01)], ['plaid', cone([0, .47, .12], [0, .24, .21], .075, .125)], ['cord', box([0, .16, .1], [.11, .104, .22], .01)],
        ['sleeve', cone([.225, .402, 0], [.335, .387, .035], .102, .115, '', M)], ['wool', ell([.44, .385, .058], [.1, .12, .11], '', M)],
        ['wool', ell([0, .69, .02], [.33, .262, .3])], ['wool', ell([.13, .61, .08], [.205, .17, .2], '', M)], ['wool', ell([.228, .125, .365], [.135, .14, .085], '', M)], ['wool', ell([0, .15, -.27], [.066, .062, .06])],
        ['plaid', ell([.23, .125, .415], [.074, .08, .04], '', M)],
      ],
    },
    face: { eyes: { x: .128, y: .695, r: .034, yaw: .3, iris: '#5a3420' }, nose: { y: .635, r: [.044, .034, .026], col: '#1f191b', wedge: true }, mouth: { y: .567, w: .034 }, blush: [.215, .6, .152] },
    pivots: { head: [0, .46, 0], ear: [.225, .855, 0], tail1: [0, .15, -.22], tail2: [0, .15, -.28], arm: [.18, .4, 0], leg: [.125, .125, .04] },
  };
};

/** Lying flat on its tummy with its chin on the desk, wings and webbed feet spread out. Butter yellow with a cocoa cap and back, like a wild duckling. A plump loaf. */
export const duck = (): Recipe => {
  const Y = '#ffdf86', B = '#b88d59', O = '#f29a4c', U = '#e07f3a';
  const chin = .15, top = .505, wing = .45;
  const bill = [ell([0, chin + .004, .48], [.15, .03, .11], O, { ...H, k: .012, sharp: 6 }), ell([0, chin - .006, .56], [.1, .02, .055], O, { ...H, k: .03, sharp: 6 }), ell([.125, chin + .016, .5], [.042, .021, .055], O, { ...M, ...H, k: .025, sharp: 6 }), ell([0, chin - .04, .48], [.112, .026, .1], U, { ...H, k: .006, sharp: 6 })];
  const feet = [ell([.19, .05, -.52], [.07, .03, .12], O, { ...L, k: .014, sharp: 5 }), ...[[.13, -.62], [.205, -.645], [.275, -.605]].map(([x, z]) => ell([x, .048, z], [.035, .028, .05], O, { ...L, k: .03, sharp: 5 }))];
  return {
    bald: [...bill, ...feet],
    parts: [
      ell([0, .2, -.17], [.32, .205, .36], Y),
      ell([0, .25, .21], [.29, .25, .26], Y, { ...H, k: .1 }), ell([.15, .155, .27], [.18, .14, .165], Y, { ...M, ...H, k: .08 }), ...bill,
      cone([-.01, top - .03, .19], [-.032, top + .04, .18], .036, .016, B, { bone: 'ear', k: .04 }), cone([.015, top - .03, .18], [.055, top + .025, .16], .034, .015, B, { bone: 'ear', k: .04 }),
      cone([.27, .16, -.1], [wing, .055, -.04], .07, .045, Y, { ...A, sz: 2, k: .04 }), cone([0, .25, -.47], [0, .37, -.6], .09, .026, Y, { bone: 'tail1', k: .06 }), ...feet,
    ],
    paints: [
      { shape: ell([0, top + .03, .09], [.19, .12, .22]), col: B, soft: .03 }, { shape: ell([0, .43, -.24], [.19, .09, .22]), col: B, soft: .035 }, { shape: ell([wing + .035, .05, -.04], [.07, .08, .14], '', M), col: B, soft: .025 },
    ],
    face: { eyes: { x: .165, y: .262, r: .037, yaw: .42 }, mouth: { y: chin - .024, w: .034, bill: true }, blush: [.25, .175, .39] },
    pivots: { head: [0, .2, .03], ear: [0, top - .03, .19], tail1: [0, .25, -.44], tail2: [0, .32, -.54], arm: [.27, .17, -.1], leg: [.19, .06, -.42] },
  };
};
