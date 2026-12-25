import { describe, expect, it } from 'vitest';
import { Turntable } from '../src/world/turntable';
import { T } from '../src/tuning';
const run = (t: Turntable, seconds: number, asleep = false) => { for (let i = 0; i < seconds * 60; i++) t.step(1 / 60, asleep); };
const swipe = (t: Turntable, px: number, idle: number) => { t.grab(); for (let i = 0; i < 20; i++) t.drag(px / 20, 1 / 60, 400); t.release(idle); };
describe('turntable', () => {
  it('shows the back within one swipe across the screen', () => { const t = new Turntable(); swipe(t, 300, 1); expect(Math.abs(t.angle)).toBeGreaterThan(2.6); });
  it('follows the finger: right turns its front to the right', () => { const t = new Turntable(); swipe(t, 60, 1); expect(t.angle).toBeGreaterThan(0.3); });
  it('stays where it was put, then turns back to you', () => { const t = new Turntable(); let hops = 0; t.onReturn = () => hops++; swipe(t, 200, 1); const a = t.angle; run(t, T.SPIN_STAY - 0.2); expect(t.angle).toBeCloseTo(a, 3); run(t, T.SPIN_BACK_TIME + 0.4); expect(t.angle).toBe(0); expect(hops).toBe(1); });
  it('glides on after a flick, but not for long', () => { const t = new Turntable(); swipe(t, 60, 0); const a = t.angle; run(t, 1); expect(t.angle).toBeGreaterThan(a + 0.1); const c = t.angle; run(t, 0.5); expect(Math.abs(t.angle - c)).toBeLessThan(0.1); });
  it('waits as long as a finger holds it', () => { const t = new Turntable(); t.grab(); t.drag(200, 0.1, 400); const a = t.angle; run(t, 20); expect(t.angle).toBe(a); });
  it('lets a sleeping pet lie, and turns once it wakes', () => { const t = new Turntable(); swipe(t, 200, 1); const a = t.angle; run(t, 20, true); expect(t.angle).toBeCloseTo(a, 3); t.faceYou(); run(t, 2); expect(t.angle).toBe(0); });
  it('can be caught again while turning back', () => { const t = new Turntable(); swipe(t, 200, 1); t.faceYou(); run(t, 0.2); t.grab(); const a = t.angle; run(t, 1); expect(t.angle).toBe(a); expect(a).not.toBe(0); });
});
