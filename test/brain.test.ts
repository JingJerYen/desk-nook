import { describe, expect, it } from 'vitest';
import { Brain, type PetEvent, type Surroundings } from '../src/pets/brain';
import { SPECIES, type Species } from '../src/pets/species';
import { T } from '../src/tuning';
import { Ball } from '../src/world/ball';
const around = (o: Partial<Surroundings> = {}): Surroundings => ({ ball: null, bowl: null, viewer: { x: 0, z: 4 }, roam: 1.25, ...o });
function run(b: Brain, seconds: number, w: () => Surroundings, each: () => void = () => {}) { for (let t = 0; t < seconds; t += T.STEP) { b.step(T.STEP, w()); each(); } }
const make = (s: Species = 'cat') => { const log: PetEvent[] = []; return { log, b: new Brain(s, (e) => log.push(e), () => 0.99) }; };

describe('brain', () => {
  it.each(SPECIES)('%s walks to the bowl and finishes eating', (s) => { const { b, log } = make(s); b.settle(-1, -0.5); b.noticeBowl(); run(b, 9, () => around({ bowl: { x: 0.6, z: 0.6, left: 1 } })); expect(log).toContain('ate'); expect(Math.hypot(b.x - 0.6, b.z - 0.6)).toBeLessThan(0.6); });
  it('fetches: picks the ball up, brings it back, drops it facing you', () => { const { b, log } = make('dog'); b.noticeBall(); run(b, 8, () => around({ ball: { x: 0.2, z: -1.1, resting: true, held: false } })); const order = log.filter((e) => e !== 'land'); expect(order).toEqual(['picked', 'dropped', 'fetched']); expect(b.z).toBeGreaterThan(0.6); });
  it('comes when called and faces you', () => { const { b, log } = make(); b.settle(0, -1, 3); b.call({ x: 2, z: 3 }); run(b, 6, () => around({ viewer: { x: 2, z: 3 } })); expect(log).toContain('greeted'); expect(Math.abs(b.yaw - Math.atan2(2 - b.x, 3 - b.z))).toBeLessThan(0.3); });
  it('stays on its rug at home', () => { const b = new Brain('guinea', () => {}); run(b, 60, () => around({ roam: 0 })); expect(Math.hypot(b.x, b.z)).toBe(0); });
  it('never wanders past its radius', () => { const b = new Brain('guinea', () => {}); let far = 0; run(b, 120, () => around(), () => { far = Math.max(far, Math.hypot(b.x, b.z)); b.wake(); }); expect(far).toBeGreaterThan(0.2); expect(far).toBeLessThanOrEqual(1.25); });
  it('dozes off when left alone and wakes when touched', () => { const { b, log } = make('koala'); run(b, T.SLEEP_AFTER + 10, () => around()); expect(b.mood).toBe('sleep'); b.wake(); expect(b.mood).toBe('idle'); expect(log).toContain('woke'); });
  it('ignores a call while eating', () => { const { b } = make(); b.noticeBowl(); run(b, 2, () => around({ bowl: { x: 0, z: 0.4, left: 1 } })); expect(b.mood).toBe('eat'); b.call({ x: 0, z: 4 }); expect(b.mood).toBe('eat'); });
});
describe('ball', () => {
  it.each([[0, 0], [0.9, -0.6], [-1.1, 0.2]])('lands near %f, %f from any phone height, then stops inside the fence', (x, z) => {
    for (const height of [1, 3.3, 6]) { const b = new Ball(); let first: number[] | null = null; b.onBounce = () => { first ??= [b.x, b.z]; }; b.toss({ x: 0.3, y: height, z: 4 }, { x, z }); let t = 0; while (b.state === 'flying' && t < 12) { b.step(T.STEP, 1.25); t += T.STEP; } expect(b.state).toBe('resting'); expect(Math.hypot(b.x, b.z)).toBeLessThan(1.3); expect(Math.hypot(first![0] - x, first![1] - z)).toBeLessThan(0.35); }
  });
});
