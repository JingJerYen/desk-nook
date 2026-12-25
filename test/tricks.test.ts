import { describe, expect, it } from 'vitest';
import { RustleMeter } from '../src/audio/ear';
import { Store, diary } from '../src/core/store';
import { dye, SESAME } from '../src/pets/coat';
import { Brain, type Surroundings } from '../src/pets/brain';
import { glideTo, nextPond, rate } from '../src/tricks/slide';
import { T } from '../src/tuning';
const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const world: Surroundings = { ball: null, bowl: null, viewer: { x: 0, z: 3 }, roam: 1.5 };
describe('cues', () => {
  it('walks to its mark, faces the right way, and ignores calls meanwhile', () => {
    const b = new Brain('cat', () => {}); b.act('stare', { goal: { x: 1, z: 0.5, stop: 0.03, speed: 1 }, face: { x: 1, z: 5 } }); b.call({ x: 0, z: 3 }); for (let i = 0; i < 400; i++) b.step(1 / 60, world);
    expect(b.mood).toBe('act'); expect(b.cue.there).toBe(true); expect(Math.hypot(b.x - 1, b.z - 0.5)).toBeLessThan(0.08); expect(Math.abs(b.yaw)).toBeLessThan(0.1); b.release(); expect(b.mood).toBe('idle');
  });
  it('goes exactly where a trick holds it', () => { const b = new Brain('capybara', () => {}); b.act('soak', { at: { x: 0.2, y: 0.3, z: -0.1 } }); b.step(1 / 60, world); expect([b.x, b.y, b.z]).toEqual([0.2, 0.3, -0.1]); b.release(); expect(b.y).toBe(0); });
});
describe('focus time', () => {
  it('runs on the clock and survives a reload', () => {
    let now = new Date(2026, 0, 5, 9, 0); const mem = box(), s = new Store(mem, () => now), stars: string[] = []; s.onStar = (p) => stars.push(p); s.choose('koala'); s.startFocus(25); now = new Date(2026, 0, 5, 9, 25);
    const again = new Store(mem, () => now); again.onStar = (p) => stars.push(p); expect(again.focus).not.toBeNull(); expect(again.endFocus()).toEqual({ minutes: 25, full: true }); expect(stars).toEqual(['koala']); expect(again.focus).toBeNull(); expect(diary(again.page(), again.nameOf).join()).toContain('25 分鐘');
  });
  it('credits the koala even if another pet is out, and keeps minutes when stopped early', () => {
    let now = new Date(2026, 0, 5, 9, 0); const s = new Store(null, () => now); s.choose('koala'); s.startFocus(25); s.choose('cat'); now = new Date(2026, 0, 5, 9, 7, 30); expect(s.endFocus()).toEqual({ minutes: 7, full: false }); expect(s.page().stars ?? []).toEqual([]); expect(s.page().counts.koala?.best).toBe(7); expect(s.page().counts.cat).toBeUndefined();
  });
});
describe('signature stickers', () => {
  it('gives one per pet per day and remembers the best try', () => { const s = new Store(null, () => new Date(2026, 0, 5)), got: string[] = []; s.onStar = (p) => got.push(p); s.choose('capybara'); s.trick(3); s.trick(5); s.trick(4); expect(got).toEqual(['capybara']); expect(s.page().counts.capybara?.best).toBe(5); expect(diary(s.page(), s.nameOf).join()).toContain('5 顆柚子'); });
  it('opens saves made before tricks existed', () => { const mem = box(), old = new Store(mem, () => new Date(2026, 0, 5)); old.feed(); const raw = JSON.parse(mem.getItem('desk-nook')!); delete raw.sound; delete raw.focus; mem.setItem('desk-nook', JSON.stringify(raw)); const s = new Store(mem, () => new Date(2026, 0, 5)); expect(s.sound).toBe(true); expect(s.focus).toBeNull(); s.trick(2); expect(s.page().stars).toEqual(['cat']); });
});
describe('the belly slide', () => {
  const o = { x: 0, z: 0 };
  it('goes further the harder you flick, straight along the finger', () => { const slow = glideTo(o, { x: 0, z: -3 }, 0.9, 3), fast = glideTo(o, { x: 0, z: -3 }, 2.4, 3); expect(slow.x).toBeCloseTo(0); expect(slow.z).toBeLessThan(-0.3); expect(fast.z).toBeLessThan(slow.z - 0.5); expect(fast.edge).toBe(false); });
  it('never leaves the desk, wherever it starts', () => { for (let i = 0; i < 200; i++) { const a = i * 0.7, b = i * 1.9, from = { x: Math.cos(a) * 1.2, z: Math.sin(a) * 1.2 }, end = glideTo(from, { x: Math.cos(b), z: Math.sin(b) }, 9, 1.25); expect(Math.hypot(end.x, end.z)).toBeLessThan(1.36); } });
  it('scores the middle best', () => { expect([0, 0.4, 0.8, 1.1].map((k) => rate(k * T.POND_RADIUS))).toEqual([3, 2, 1, 0]); });
  it('puts every pond within reach of some flick, and on screen when it can', () => { for (let i = 0; i < 100; i++) { const from = { x: Math.cos(i) * 0.9, z: Math.sin(i) * 0.9 }, p = nextPond(from, 1.25, (q) => q.z < 0.6), d = Math.hypot(p.x - from.x, p.z - from.z); expect(d).toBeGreaterThan(T.POND_NEAR); expect(d).toBeLessThan(T.POND_FAR); expect(p.z).toBeLessThan(0.6); expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(1); } });
});
describe('listening for a bag', () => {
  const run = (f: (t: number) => [number, number]) => { const m = new RustleMeter(); let s = 0; for (let i = 0; i < 180; i++) s += m.feed(...f(i / 60), 1 / 60) > 0 ? 1 : 0; return s / 180; };
  it('hears crackling', () => expect(run((t) => [t < 0.3 ? 0.02 : 0.2 + 0.18 * Math.abs(Math.sin(t * 41)), 0.12])).toBeGreaterThan(0.6));
  it('still hears it after half a minute of rubbing', () => { const m = new RustleMeter(); let late = 0; for (let i = 0; i < 1800; i++) { const h = m.feed(0.2 + 0.18 * Math.abs(Math.sin(i * 0.68)), 0.12, 1 / 60); if (i > 1500 && h > 0) late++; } expect(late).toBeGreaterThan(180); });
  it('ignores a quiet room, a steady fan and a talking voice', () => { expect(run(() => [0.02, 0.03])).toBe(0); expect(run(() => [0.1, 0.45])).toBe(0); expect(run((t) => [0.1 + 0.08 * Math.abs(Math.sin(t * 9)), 0.55 + 0.2 * Math.sin(t * 9)])).toBeLessThan(0.05); });
});
it('dyes wool without pink seams: nothing comes out brighter than the lightest new wool', () => {
  const lin = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4), seams = Float32Array.from([[0xa4, 0x98, 0x90], [0xf0, 0xc9, 0x9c], [0xc0, 0xa8, 0x98]].flat(), lin), out = dye(seams, SESAME), top = lin(0x8a);
  for (let i = 0; i < out.length; i += 3) expect(out[i]).toBeLessThanOrEqual(top + 1e-3);
});
