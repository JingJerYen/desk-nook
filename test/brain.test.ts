import { describe, expect, it } from 'vitest';
import { Brain, type PetEvent, type Surroundings } from '../src/pets/brain';
import { SPECIES, type Species } from '../src/pets/species';
import { T } from '../src/tuning';
import { Ball } from '../src/world/ball';
const around = (o: Partial<Surroundings> = {}): Surroundings => ({ ball: null, bowl: null, viewer: { x: 0, z: 4 }, roam: 1.25, ...o });
function run(b: Brain, seconds: number, w: () => Surroundings, each: () => void = () => {}) { for (let t = 0; t < seconds; t += T.STEP) { b.step(T.STEP, w()); each(); } }
const make = (s: Species = 'cat') => { const log: PetEvent[] = []; return { log, b: new Brain(s, (e) => log.push(e), () => 0.99) }; };

describe('brain', () => {
  it.each(SPECIES)('%s walks to the bowl and finishes eating', (s) => { const { b, log } = make(s); b.settle(-1, -0.5); b.noticeBowl(); run(b, 9, () => around({ bowl: { x: 0.6, z: 0.6, left: 1 } })); expect(log).toContain('ate'); expect(Math.hypot(b.x - 0.6, b.z - 0.6)).toBeLessThan(0.6 + b.nose); });
  it('fetches: picks the ball up, brings it back, drops it facing you', () => { const { b, log } = make('dog'); b.noticeBall(); run(b, 8, () => around({ ball: { x: 0.2, z: -1.1, resting: true, held: false } })); const order = log.filter((e) => e !== 'land'); expect(order).toEqual(['picked', 'dropped', 'fetched']); expect(b.z).toBeGreaterThan(0.6); });
  it('comes when called and faces you', () => { const { b, log } = make(); b.settle(0, -1, 3); b.call({ x: 2, z: 3 }); run(b, 6, () => around({ viewer: { x: 2, z: 3 } })); expect(log).toContain('greeted'); expect(Math.abs(b.yaw - Math.atan2(2 - b.x, 3 - b.z))).toBeLessThan(0.3); });
  it('stays on its rug at home', () => { const b = new Brain('guinea', () => {}); run(b, 60, () => around({ roam: 0 })); expect(Math.hypot(b.x, b.z)).toBe(0); });
  it('never wanders past its radius', () => { const b = new Brain('guinea', () => {}); let far = 0; run(b, 120, () => around(), () => { far = Math.max(far, Math.hypot(b.x, b.z)); b.wake(); }); expect(far).toBeGreaterThan(0.2); expect(far).toBeLessThanOrEqual(1.25); });
  it('dozes off when left alone and wakes when touched', () => { const { b, log } = make('koala'); run(b, T.SLEEP_AFTER + 10, () => around()); expect(b.mood).toBe('sleep'); b.wake(); expect(b.mood).toBe('idle'); expect(log).toContain('woke'); });
  it('still answers when you keep calling', () => { const { b, log } = make('cat'); run(b, 4, () => around(), () => { if (Math.random() < 0.2) b.call({ x: 0, z: 4 }); }); expect(log).toContain('greeted'); });
  it('answers even when it is already next to you', () => { const { b, log } = make('koala'); b.settle(0, 1.1); b.call({ x: 0, z: 4 }); run(b, 0.2, () => around()); expect(b.answering).toBe(true); run(b, 2, () => around()); expect(log).toContain('greeted'); });
  it.each(SPECIES)('%s rolls over when petted, then sleeps, and a tap gets it up', (s) => {
    const { b, log } = make(s), pet = () => b.love(T.STEP); run(b, T.CUDDLE_AFTER - 0.5, () => around(), pet); expect(b.cozy).toBe(false); run(b, 1, () => around(), pet); expect(b.mood).toBe('cuddle'); expect(log).toContain('melted');
    run(b, T.DOZE_AFTER - T.CUDDLE_AFTER, () => around(), pet); expect(b.mood).toBe('sleep'); expect(b.cozy).toBe(true); run(b, 3, () => around(), pet); expect(b.mood).toBe('sleep'); expect(log.filter((e) => e === 'dozed' || e === 'melted')).toEqual(['melted', 'dozed']); b.wake(); expect(b.mood).toBe('idle'); expect(b.cozy).toBe(false);
  });
  it('rolls over in its sleep when petted for a while, without waking', () => { const { b, log } = make('capybara'); b.sleep(); run(b, 2, () => around()); expect(b.cozy).toBe(false); run(b, T.DOZE_AFTER + 0.5, () => around(), () => b.love(T.STEP)); expect(b.mood).toBe('sleep'); expect(b.cozy).toBe(true); expect(log).toEqual(['melted', 'dozed']); });
  it('gets up by itself when the petting stops, and short breaks do not matter', () => { const { b } = make('dog'); let t = 0; run(b, T.CUDDLE_AFTER * 1.6, () => around(), () => { t += T.STEP; if (t % 1 > 0.3) b.love(T.STEP); }); expect(b.mood).toBe('cuddle'); run(b, T.CUDDLE_STAY + 1, () => around()); expect(b.cozy).toBe(false); });
  it('stays put while being petted', () => { const b = new Brain('guinea', () => {}); run(b, T.CUDDLE_AFTER - 0.2, () => around(), () => b.love(T.STEP)); expect(Math.hypot(b.x, b.z)).toBe(0); });
  it('eats first, even when it was lying down', () => { const { b, log } = make('capybara'); run(b, T.CUDDLE_AFTER + 1, () => around(), () => b.love(T.STEP)); b.noticeBowl(); expect(b.cozy).toBe(false); run(b, 6, () => around({ bowl: { x: 0, z: 0.8, left: 1 } })); expect(log).toContain('ate'); });
  it('ignores a call while eating', () => { const { b } = make(); b.noticeBowl(); run(b, 2, () => around({ bowl: { x: 0, z: 0.4, left: 1 } })); expect(b.mood).toBe('eat'); expect(b.call({ x: 0, z: 4 })).toBe(false); expect(b.mood).toBe('eat'); });
});
describe('ball', () => {
  it.each([[0, 0], [0.9, -0.6], [-1.1, 0.2]])('lands near %f, %f from any phone height, then stops inside the fence', (x, z) => {
    for (const height of [1, 3.3, 6]) { const b = new Ball(); let first: number[] | null = null; b.onBounce = () => { first ??= [b.x, b.z]; }; b.toss({ x: 0.3, y: height, z: 4 }, { x, z }); let t = 0; while (b.state === 'flying' && t < 12) { b.step(T.STEP, 1.25); t += T.STEP; } expect(b.state).toBe('resting'); expect(Math.hypot(b.x, b.z)).toBeLessThan(1.3); expect(Math.hypot(first![0] - x, first![1] - z)).toBeLessThan(0.35); }
  });
});
