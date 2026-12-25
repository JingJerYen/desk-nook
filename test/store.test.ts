import { describe, expect, it } from 'vitest';
import { dayKey, diary, drift, Store, wish } from '../src/core/store';
import { T } from '../src/tuning';
function fakeBox(seed: Record<string, string> = {}) { const m = new Map(Object.entries(seed)); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; }
const at = (s: string) => new Date(s);

describe('needs', () => {
  it('never punishes a long absence', () => { const p = drift({ full: 90, clean: 80, pep: 10, bond: 33 }, 24 * 30); expect(p).toEqual({ full: T.NEED_FLOOR, clean: T.NEED_FLOOR, pep: 100, bond: 33 }); });
  it('does not lift a need that is already under the floor', () => { expect(drift({ full: 10, clean: 90, pep: 50, bond: 0 }, 5).full).toBe(10); });
  it('ignores a clock that went backwards', () => { let now = at('2026-12-24T10:00'); const s = new Store(null, () => now), before = s.pet.full; now = at('2026-12-20T10:00'); s.tick(); expect(s.pet.full).toBe(before); });
});
describe('journal', () => {
  it('gives each sticker once a day and credits the first pet', () => {
    const got: string[] = [], s = new Store(null, () => at('2026-12-24T10:00')); s.onSticker = (t) => got.push(t); s.feed(); s.choose('dog'); s.feed(); s.fetch(); expect(got).toEqual(['feed', 'play']); expect(s.page().done).toEqual({ feed: 'cat', play: 'dog' });
  });
  it('needs real brushing before the brush sticker', () => { const s = new Store(null, () => at('2026-12-24T10:00')); s.brush(T.BRUSH_FOR_STICKER / 2); expect(s.page().done.brush).toBeUndefined(); s.brush(T.BRUSH_FOR_STICKER / 2); expect(s.page().done.brush).toBe('cat'); });
  it('opens a new page at local midnight and keeps the old one', () => { let now = at('2026-12-24T23:59'); const s = new Store(null, () => now); s.feed(); now = at('2026-12-25T00:01'); expect(s.page().done).toEqual({}); expect(s.days).toEqual(['2026-12-24', '2026-12-25']); expect(s.daysTogether).toBe(2); });
  it('writes the day in words', () => { const s = new Store(null, () => at('2026-12-24T10:00')); s.feed(); s.fetch(); s.fetch(); expect(diary(s.page(), s.nameOf)).toEqual(['橘子吃了 1 份小魚乾，追回 2 次球。']); });
});
describe('saving', () => {
  it('comes back after a reload, hours later', () => { const box = fakeBox(); let now = at('2026-12-24T10:00'); const a = new Store(box, () => now); a.choose('koala'); a.feed(); const full = a.pet.full; now = at('2026-12-24T12:00'); const b = new Store(box, () => now); expect(b.active).toBe('koala'); expect(b.pet.full).toBeCloseTo(full - 2 * T.FULL_LOSS_PER_HOUR); });
  it('survives a damaged save', () => { expect(new Store(fakeBox({ 'desk-nook': '{oops' })).active).toBe('cat'); });
  it('uses the local date', () => { expect(dayKey(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05'); });
});
it('asks for the most pressing thing first', () => { const s = new Store(null, () => at('2026-12-24T10:00')); expect(wish(s).task).toBe('feed'); s.feed(); expect(wish(s).task).toBe('brush'); s.brush(5); expect(wish(s).task).toBe('play'); s.fetch(); expect(wish(s).task).toBeNull(); });
