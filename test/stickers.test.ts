import { describe, expect, it } from 'vitest';
import { earned, progress, STICKERS, stickerOf, type StickerId } from '../src/core/stickers';
import { diary, Store, type Count, type Page } from '../src/core/store';
import { SPECIES } from '../src/pets/species';
import { T } from '../src/tuning';
const count = (c: Partial<Count>): Count => ({ feed: 0, fetch: 0, brush: 0, stroke: 0, ...c }), page = (counts: Page['counts']): Page => ({ done: {}, counts }), at = (s: string) => new Date(s);
const box = (save: object) => { const m = new Map([['desk-nook', JSON.stringify(save)]]); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), read: () => JSON.parse(m.get('desk-nook')!) }; };

describe('the collection', () => {
  it('has four stickers for each pet, all with their own name', () => { expect(STICKERS).toHaveLength(28); for (const s of SPECIES) expect(STICKERS.filter((k) => k.who === s).map((k) => k.id)).toEqual([1, 2, 3, 4].map((n) => `${s}-${n}`)); expect(new Set(STICKERS.map((k) => k.name)).size).toBe(28); });
  it('says what each is for, with the name you gave the pet', () => { for (const k of STICKERS) expect(k.how('阿福')).toMatch(/阿福|牠們/); expect(stickerOf('capybara-2').how('泡泡')).toBe('泡泡頭上疊到 3 顆柚子'); expect(stickerOf('koala-2').how('尤加')).toBe('一天讓尤加陪你專心 50 分鐘'); });
});
describe('what old diary pages prove', () => {
  it('finds the day each was earned', () => {
    const got = earned({ '2026-12-02': page({ dog: count({ tricks: 2, best: 4, feed: 6 }) }), '2026-12-01': page({ cat: count({ tricks: 1, best: 3 }), koala: count({ best: 30 }) }), '2026-12-05': page({ dog: count({ tricks: 1, best: 5, feed: 4 }), koala: count({ tricks: 1, best: 50 }) }) });
    expect(Object.fromEntries(got)).toEqual({ 'cat-1': '2026-12-01', 'cat-2': '2026-12-01', 'dog-1': '2026-12-02', 'dog-2': '2026-12-05', 'dog-4': '2026-12-05', 'koala-1': '2026-12-05', 'koala-2': '2026-12-05' });
  });
  it('does not add up what must happen in one day', () => { const day = page({ koala: count({ best: 30 }), guinea: count({ tricks: 2 }) }); expect([...earned({ a: day, b: day }).keys()]).toEqual(['guinea-1']); });
  it('hands them over quietly when the game starts', () => { const b = box({ v: 1, active: 'cat', met: '2026-12-01', at: at('2026-12-06T10:00').getTime(), pets: {}, pages: { '2026-12-01': page({ bear: count({ tricks: 3, best: 30 }) }) } }), s = new Store(b, () => at('2026-12-06T10:00')); expect(s.stickers).toEqual({ 'bear-1': '2026-12-01', 'bear-2': '2026-12-01' }); expect(b.read().stickers).toEqual(s.stickers); });
});
describe('earning', () => {
  const play = () => { const got: StickerId[] = [], s = new Store(null, () => at('2026-12-25T10:00')); s.onPrize = (id) => got.push(id); return { s, got }; };
  it('tells about each only once', () => { const { s, got } = play(); s.feat('first'); s.feat('first'); expect(got).toEqual(['cat-1']); s.trick(3); expect(got).toEqual(['cat-1', 'cat-2']); s.trick(3); s.feat('dozed'); expect(got).toEqual(['cat-1', 'cat-2', 'cat-3']); expect(s.stickers['cat-3']).toBe('2026-12-25'); });
  it('counts meals over many days', () => { let now = at('2026-12-25T10:00'); const got: StickerId[] = [], s = new Store(null, () => now); s.onPrize = (id) => got.push(id); s.choose('duck'); for (let i = 0; i < T.STICKER_MEALS; i++) { expect(got).toEqual([]); now = new Date(now.getTime() + 864e5); s.feed(); } expect(got).toEqual(['duck-4']); });
  it('counts focus time that was cut short towards the fifty minutes', () => { let now = at('2026-12-25T10:00'); const got: StickerId[] = [], s = new Store(null, () => now); s.onPrize = (id) => got.push(id); s.choose('koala'); for (const m of [25, 20]) { s.startFocus(25); now = new Date(now.getTime() + m * 60_000); s.endFocus(); } expect(got).toEqual(['koala-1']); s.startFocus(25); now = new Date(now.getTime() + 5 * 60_000); s.endFocus(); expect(got).toEqual(['koala-1', 'koala-2']); });
  it('never takes one back', () => { const { s } = play(); s.feat('dozed'); s.data.pages = {}; s.feed(); expect(s.stickers['cat-3']).toBe('2026-12-25'); });
  it('gives the middle of the pond its own', () => { const { s, got } = play(); s.choose('duck'); s.feat('first'); s.feat('middle'); expect(got).toEqual(['duck-1', 'duck-2']); });
  it('writes in the diary that it fell asleep', () => { const { s } = play(); s.melted(); s.feat('dozed'); expect(diary(s.page(), s.nameOf)).toEqual(['橘子被摸到翻肚子，就這樣睡著。']); });
});
describe('how far along you are', () => {
  const near = (id: StickerId, pages: Record<string, Page>) => progress(pages, stickerOf(id), 'today');
  it('counts today for daily goals and everything for the others', () => {
    expect(near('koala-2', { today: page({ koala: count({ best: 25 }) }) })).toBe('今天已經 25 分鐘了'); expect(near('koala-2', { '2026': page({ koala: count({ best: 25 }) }) })).toBeNull();
    expect(near('dog-4', { '1': page({ dog: count({ feed: 3 }) }), '2': page({ dog: count({ feed: 1 }) }) })).toBe('已經吃了 4 份'); expect(near('bear-2', { '1': page({ bear: count({ best: 16 }) }) })).toBe('最久抱了 16 秒'); expect(near('cat-3', {})).toBe('一直摸不要停，大約 12 秒'); expect(near('dog-2', {})).toBeNull();
  });
});
