import { describe, expect, it } from 'vitest';
import { FURNISHING, FURNITURE, needsOf, spotsFor } from '../src/core/furniture';
import { WOOLS } from '../src/core/pieces';
import { diary, Store } from '../src/core/store';
const box = (seed?: string) => { const m = new Map<string, string>(seed ? [['desk-nook', seed]] : []); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const fresh = (mem: ReturnType<typeof box> | null = null) => { const s = new Store(mem, () => new Date(2026, 0, 5, 9)); s.data.basket = { wool: Object.fromEntries(WOOLS.map((w) => [w, 99])), ...s.data.basket }; return s; };
describe('furniture', () => {
  it('takes only the five colours of wool, cheapest piece first', () => { const sum = FURNITURE.map((id) => needsOf(id).reduce((n, [w, k]) => { expect(WOOLS).toContain(w); return n + k; }, 0)); expect(sum).toEqual([...sum].sort((a, b) => a - b)); });
  it('is made like a wearable piece, but opens no patterns', () => { const s = fresh(), b = s.basket; expect(b.finish('box', 2)).toEqual([]); expect(b.finish('donut', 3)).toEqual([]); expect(b.stars('box')).toBe(2); expect(b.madeCount).toBe(0); expect(b.isOpen('beanie')).toBe(false); expect(b.wool('capybara')).toBe(99 - 6 - 4); expect(diary(s.page(), s.nameOf)).toEqual(['戳好了紙箱、甜甜圈床。']); });
  it('takes as much of each colour whenever it takes more than three', () => { for (const id of FURNITURE) { const n = needsOf(id).map(([, k]) => k); if (n.length > 3) expect(new Set(n).size).toBe(1); } });
  it('can all stand somewhere', () => { for (const id of FURNITURE) { expect(spotsFor(id).length).toBeGreaterThan(1); expect(FURNISHING[id].after).toBe(0); } });
});
describe('the nook', () => {
  it('only takes what has been made, and each piece in one place', () => { const s = fresh(), r = s.room; expect(r.put('box', 'left')).toBe(false); s.basket.finish('box', 1); expect(r.any).toBe(false); expect(r.put('box', 'left')).toBe(true); r.put('box', 'front'); expect([r.at('left'), r.at('front'), r.where('box')]).toEqual([null, 'box', 'front']); r.take('box'); expect(r.any).toBe(false); });
  it('swaps when a place is taken, and keeps tall ones out of the front', () => { const s = fresh(), r = s.room; for (const id of FURNITURE) s.basket.finish(id, 1); expect(r.put('tree', 'front')).toBe(false); r.put('tree', 'left'); r.put('swing', 'right'); expect(r.open('box')).toEqual(['front']); r.put('box', 'front'); expect(r.open('lamp')).toEqual(['left', 'right', 'front']); expect(r.open('tree')).toEqual(['right']); r.put('lamp', 'left'); expect(r.where('tree')).toBeNull(); expect(r.open('tree')).toEqual(['left', 'right']); });
  it('lets two pieces change places when both may stand there', () => { const s = fresh(), r = s.room; for (const id of FURNITURE) s.basket.finish(id, 1); r.put('lamp', 'left'); r.put('tree', 'right'); r.put('box', 'front'); expect([r.swaps('box', 'left'), r.swaps('box', 'right'), r.swaps('donut', 'left')]).toEqual([true, false, false]); r.put('box', 'left'); expect([r.at('left'), r.at('front')]).toEqual(['box', 'lamp']); r.put('lamp', 'right'); expect([r.at('right'), r.at('front'), r.where('tree')]).toEqual(['lamp', null, null]); });
  it('comes back after a reload and drops what it does not know', () => {
    const mem = box(), s = fresh(mem); s.basket.finish('lamp', 1); s.room.put('lamp', 'left'); s.room.lit = false; s.room.hang(1767600000000); const a = fresh(mem); expect([a.room.at('left'), a.room.lit, a.room.hung]).toEqual(['lamp', false, 1767600000000]);
    const raw = JSON.parse(mem.getItem('desk-nook')!); raw.room.at = { left: 'throne', right: 'box', roof: 'lamp' }; const b = fresh(box(JSON.stringify(raw))); expect(b.room.any).toBe(false); expect(b.data.room!.at).toEqual({}); delete raw.room; expect(fresh(box(JSON.stringify(raw))).room.any).toBe(false);
  });
  it('writes a line in the diary, once a day for each piece', () => { const s = fresh(), bond = s.pet.bond; s.used('swing'); s.used('swing'); s.used('box'); expect(diary(s.page(), s.nameOf)).toEqual(['橘子盪了鞦韆，躲進紙箱。']); expect(s.pet.bond).toBe(bond + 4); });
});
