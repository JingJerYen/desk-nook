import { describe, expect, it } from 'vitest';
import { givers, PIECE, PIECES, WOOLS } from '../src/core/pieces';
import { diary, Store } from '../src/core/store';
import { SPECIES } from '../src/pets/species';
import { T } from '../src/tuning';
const box = (seed?: string) => { const m = new Map<string, string>(seed ? [['desk-nook', seed]] : []); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const day = (d: number) => new Date(2026, 0, d, 9), rich = (s: Store) => { s.data.basket = { wool: Object.fromEntries(SPECIES.map((p) => [p, 99])) }; };
describe('wool', () => {
  it('comes from a good brushing, once a day', () => { let d = 5; const s = new Store(null, () => day(d)); s.brush(T.BRUSH_FOR_STICKER / 2); expect(s.basket.wool('cat')).toBe(0); s.brush(9); s.brush(9); expect(s.basket.wool('cat')).toBe(1); d = 6; s.brush(9); expect(s.basket.wool('cat')).toBe(2); });
  it('comes from tricks up to a daily limit', () => { let d = 5; const s = new Store(null, () => day(d)), got: number[] = []; s.basket.onWool = (_, n) => got.push(n); for (let i = 0; i < 6; i++) s.trick(3); expect(s.basket.wool('cat')).toBe(T.WOOL_TRICKS_A_DAY); expect(got).toEqual([1, 1, 1]); expect(s.basket.leftToday('cat')).toBe(T.WOOL_BRUSH); d = 6; s.trick(3); expect(s.basket.wool('cat')).toBe(T.WOOL_TRICKS_A_DAY + 1); });
  it('is each pet\'s own, and longer focus gives more', () => { const s = new Store(null, () => day(5)); s.trick(5, 'koala'); expect(s.basket.wool('koala')).toBe(1); const l = new Store(null, () => day(5)); l.trick(25, 'koala'); expect(l.basket.wool('koala')).toBe(3); expect(l.basket.wool('cat')).toBe(0); });
});
describe('two pets, one colour', () => {
  it('pays the bear and the duck into colours that exist already, each with its own daily share', () => { const s = new Store(null, () => day(5)); s.trick(3, 'cat'); s.trick(8, 'bear'); s.trick(8, 'bear'); s.trick(3, 'duck'); expect(s.basket.wool('cat')).toBe(3); expect(s.basket.wool('capybara')).toBe(1); for (let i = 0; i < 9; i++) s.trick(8, 'bear'); expect(s.basket.wool('cat')).toBe(1 + T.WOOL_TRICKS_A_DAY); expect(s.basket.leftToday('cat')).toBe(T.WOOL_BRUSH + T.WOOL_TRICKS_A_DAY - 1); });
  it('leaves no pet without a colour and no colour without a pet', () => { for (const w of WOOLS) expect(givers(w)).toContain(w); expect(WOOLS.flatMap(givers).sort()).toEqual([...SPECIES].sort()); });
});
describe('patterns', () => {
  it('open three first and then as you finish more', () => { const s = new Store(null, () => day(5)), b = s.basket; rich(s); expect(PIECES.filter((p) => b.isOpen(p))).toEqual(['scarf', 'bow', 'egg']); expect(b.finish('scarf', 1)).toEqual([]); expect(b.finish('scarf', 2)).toEqual([]); expect(b.finish('egg', 1)).toEqual(['beanie', 'bell', 'daisy']); });
  it('can all be reached', () => { const s = new Store(null, () => day(5)), b = s.basket; rich(s); for (let i = 0; i < PIECES.length; i++) { const next = PIECES.find((p) => b.isOpen(p) && !b.stars(p)); expect(next).toBeDefined(); expect(b.finish(next!, 1)).not.toBeNull(); } expect(b.madeCount).toBe(PIECES.length); });
  it('past the first three always need more than one pet', () => { for (const p of PIECES) if (PIECE[p].after) expect(Object.keys(PIECE[p].needs).length).toBeGreaterThan(1); });
});
describe('making', () => {
  it('takes the wool only when there is enough', () => { const s = new Store(null, () => day(5)), b = s.basket; s.data.basket = { wool: { cat: 2 } }; expect(b.finish('scarf', 3)).toBeNull(); expect(b.wool('cat')).toBe(2); expect(b.stars('scarf')).toBe(0); s.data.basket.wool!.cat = 4; expect(b.finish('scarf', 3)).toEqual([]); expect(b.wool('cat')).toBe(1); });
  it('keeps the best stars and charges one ball for another go', () => { const s = new Store(null, () => day(5)), b = s.basket; rich(s); b.finish('scarf', 1); b.finish('egg', 1); b.finish('beanie', 3); b.finish('beanie', 1); expect(b.stars('beanie')).toBe(3); expect(b.cost('beanie')).toEqual([['cat', 1]]); });
  it('goes in the diary', () => { const s = new Store(null, () => day(5)); rich(s); s.basket.finish('scarf', 2); expect(diary(s.page(), s.nameOf)).toEqual(['戳好了小圍巾。']); });
});
describe('dressing up', () => {
  it('wears one piece per place, per pet, and only what is made', () => { const s = new Store(null, () => day(5)), b = s.basket; rich(s); expect(b.toggle('egg')).toBe(false); b.finish('egg', 1); b.finish('bow', 1); b.finish('scarf', 1); b.toggle('egg'); b.toggle('scarf'); expect(b.outfit('cat')).toEqual({ head: 'egg', neck: 'scarf' }); b.toggle('bow'); expect(b.outfit('cat').head).toBe('bow'); b.toggle('bow'); expect(b.outfit('cat')).toEqual({ neck: 'scarf' }); expect(b.outfit('dog')).toEqual({}); });
  it('survives a reload, opens old saves, and drops unknown pieces', () => {
    const mem = box(), s = new Store(mem, () => day(5)); rich(s); s.basket.finish('egg', 2); s.basket.toggle('egg'); const again = new Store(mem, () => day(6)); expect(again.basket.wears('egg')).toBe(true);
    const raw = JSON.parse(mem.getItem('desk-nook')!); raw.basket.worn.cat.face = 'monocle'; expect(new Store(box(JSON.stringify(raw)), () => day(6)).basket.outfit('cat')).toEqual({ head: 'egg' }); delete raw.basket; const old = new Store(box(JSON.stringify(raw)), () => day(6)); expect(old.basket.madeCount).toBe(0); old.trick(3); expect(old.basket.wool('cat')).toBe(1);
  });
});
