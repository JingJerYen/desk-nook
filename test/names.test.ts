import { describe, expect, it } from 'vitest';
import { nameFits, nameWidth, tidyName } from '../src/core/names';
import { diary, Store, wish } from '../src/core/store';
const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; }, now = () => new Date('2026-12-24T10:00');
describe('names', () => {
  it('counts Chinese characters as two, letters as one, and any emoji as one character', () => { expect([nameWidth('麻糬'), nameWidth('Mochi'), nameWidth('é'), nameWidth('👨‍👩‍👧')]).toEqual([4, 5, 1, 2]); });
  it('allows six Chinese characters or twelve letters', () => { expect(['一二三四五六', '一二三四五六七', 'Marshmallows', 'Marshmallows!'].map(nameFits)).toEqual([true, false, true, false]); });
  it('tidies spaces and invisible characters', () => { expect(tidyName('  小\n 花\u202E\u200B ')).toBe('小 花'); expect(tidyName(' \u200B ')).toBe(''); });
  it('uses the new name in wishes and in the diary, old pages included', () => { const s = new Store(null, now); s.feed(); s.rename('cat', ' 麻糬 '); expect(s.nameOf('cat')).toBe('麻糬'); expect(wish(s).text).toMatch(/^麻糬/); expect(diary(s.page(), s.nameOf)).toEqual(['麻糬吃了 1 份小魚乾。']); expect(s.nameOf('dog')).toBe('饅頭'); });
  it('is still there after a reload', () => { const b = box(); new Store(b, now).rename('koala', 'Kiki'); expect(new Store(b, now).nameOf('koala')).toBe('Kiki'); });
  it('gives the first name back when left empty, and refuses one that is too long', () => { const s = new Store(null, now); s.rename('dog', '布丁'); s.rename('dog', '一二三四五六七'); expect(s.nameOf('dog')).toBe('布丁'); s.rename('dog', '  '); expect(s.nameOf('dog')).toBe('饅頭'); expect(s.data.names).toEqual({}); });
});
