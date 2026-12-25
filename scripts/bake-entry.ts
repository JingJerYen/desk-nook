// Bake step proper: mesh each pet, mask fur away from the face, resolve face positions, pack to binary.
import { dist, ell, field, polygonise, surfaceZ } from '../src/pets/sdf';
import { RECIPES, type Recipe } from '../src/pets/shapes';
import { SPECIES } from '../src/pets/species';
import { encodePet, type PetMeta } from '../src/pets/format';
const RES = 78;
/** One pet from its recipe to the packed file. */
export function bake(name: string, r: Recipe) {
  const f = field(r.parts), { eyes, nose, nostril, mouth, blush, brow } = r.face, Z = (x: number, y: number) => surfaceZ(f, Math.abs(x), y);
  r.paints.push({ shape: ell(blush, [.055, .036, .07], '', { mir: true }), col: '#f08a80', soft: .03, a: .5 });
  const m = polygonise(r.parts, r.paints, RES), eyeZ = eyes.z ?? Z(eyes.x, eyes.y) - eyes.r * (eyes.sleepy ? .16 : .3);
  const bare = [[eyes.x, eyes.y, eyeZ, eyes.r * (eyes.sleepy ? 1.25 : 1), eyes.r * (eyes.sleepy ? 2.3 : 1.9)], [0, mouth.y, Z(0, mouth.y), mouth.w * .75, mouth.w + .035]];
  if (nose) bare.push([0, nose.y, Z(0, nose.y), nose.r[0] * .8, nose.r[0] * .8 + .05]);
  if (nostril) bare.push([nostril[0], nostril[1], Z(...nostril), .03, .07]);
  const fur = Array.from({ length: m.pos.length / 3 }, (_, i) => bare.reduce((k, [x, y, z, a, b]) => {
    const q = Math.hypot(Math.abs(m.pos[i * 3]) - x, m.pos[i * 3 + 1] - y, (m.pos[i * 3 + 2] - z) * .5), t = Math.min(1, Math.max(0, (q - a) / (b - a)));
    return Math.min(k, t * t * (3 - 2 * t));
  }, Math.min(1, ...(r.bald ?? []).map((s) => Math.max(0, (dist(s, m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]) - .012) / .02)))));
  const smile = (mouth.bill ? [] : [1, -1]).map((s) => [[0, .012], [s * mouth.w * .3, -mouth.w * .22], [s * mouth.w * .75, -mouth.w * .2], [s * mouth.w, mouth.w * .12]].map(([x, y]) => [x, mouth.y + y, Z(x, mouth.y + y) + .005] as [number, number, number]));
  const meta: PetMeta = {
    pivots: r.pivots, eyes: { ...eyes, z: eyeZ }, nose: nose && { ...nose, z: Z(0, nose.y) }, nostril: nostril && [nostril[0], nostril[1], Z(...nostril)],
    mouth: { y: mouth.y, w: mouth.w, z: Z(0, mouth.y - .012), smile }, brow: brow && { ...brow, z: Z(brow.x, brow.y) }, whiskers: r.face.whiskers ? [0, 1].map((q) => [.19, .565 - q * .035, Z(.19, .565 - q * .035)]) : undefined,
  };
  return { name, meta, bin: encodePet(m, fur), verts: m.pos.length / 3, tris: m.idx.length / 3 };
}
export function* bakeAll() { for (const name of SPECIES) yield bake(name, RECIPES[name]()); }
