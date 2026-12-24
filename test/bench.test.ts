import { describe, expect, it } from 'vitest';
import { Bench, type Tuft } from '../src/craft/bench';
import { PIECE, PIECES } from '../src/core/pieces';
import { T } from '../src/tuning';
const dice = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647, dt = 1 / 60;
/** Someone who taps `rate` times a second, starting `react` seconds after a tuft shows, and minds the paw or not. */
function play(hard: number, rate: number, careful: boolean, seed = 7, react = 0.35) {
  const b = new Bench(8, hard, () => {}, dice(seed)); let t = 0, next = 0; const seen = new Map<Tuft, number>();
  for (; !b.ended && t < 180; t += dt) { b.step(dt); for (const f of b.tufts) if (!seen.has(f)) seen.set(f, t); if (t < next) continue; const ok = b.tufts.filter((f) => t - seen.get(f)! > react && !(careful && b.paw.state === 'rest' && b.paw.tuft === f)).sort((x, y) => y.age - x.age)[0]; if (ok) { b.stab(ok); next = t + 1 / rate; } }
  return { b, t };
}
describe('felting', () => {
  it('ends once every tuft is flat', () => { const { b, t } = play(0, 4, true); expect(b.ended).toBe(true); expect(b.firm).toBeCloseTo(1); expect(t).toBeLessThan(40); });
  it('gives a careful player three stars on every piece', () => { for (const id of PIECES) for (const seed of [3, 9, 27]) { const { b } = play(PIECE[id].hard, 4.5, true, seed); expect(b.stars, `${id} ${seed}`).toBe(3); } });
  it('does not hand three stars to someone who stabs the paw', () => { for (const hard of [0.5, 1]) for (const seed of [3, 9, 27]) { const { b } = play(hard, 4.5, false, seed); expect(b.pawHits).toBeGreaterThan(0); expect(b.stars).toBeLessThan(3); } });
  it('is harder on the hardest piece for a slow hand', () => { const avg = (h: number) => [1, 2, 3, 4, 5].reduce((s, k) => s + play(h, 1.7, true, k, 0.9).b.neat, 0) / 5; expect(avg(1)).toBeLessThan(avg(0)); });
  it('always lets you finish, however messy', () => { const { b } = play(1, 1.6, false, 5, 1); expect(b.ended).toBe(true); expect(b.stars).toBeGreaterThanOrEqual(1); });
  it('undoes a tuft when the paw is stabbed, and pulls the paw back', () => {
    const b = new Bench(8, 0, () => {}, dice()); while (b.paw.state !== 'rest') b.step(dt); const f = b.paw.tuft, before = b.neat; f.puff = 1; expect(b.stab(f)).toBe('paw'); expect(b.neat).toBeCloseTo(before - T.NEAT_COST_PAW); expect(b.paw.state).toBe('back'); expect(b.stab(f)).toBe('stab');
  });
  it('ignores stabs at nothing', () => { const b = new Bench(8, 0); expect(b.stab(null)).toBe('miss'); expect(b.neat).toBe(1); });
});
