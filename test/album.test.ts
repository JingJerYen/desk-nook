import { describe, expect, it } from 'vitest';
import { caption } from '../src/core/caption';
import { byDay, crop, type Shot } from '../src/core/photos';
import { clockWords, dayWords, few, spaceWords } from '../src/core/words';
const at = (h: number, m = 0) => new Date(2026, 11, 25, h, m), shot = (id: number, day: string): Shot => ({ id, day, pet: 'cat', say: '', w: 1, h: 1, focus: [0.5, 0.5], bytes: 1, small: null });

describe('saying it', () => {
  it('says the day, and the year only when it is another one', () => { expect(dayWords('2026-12-25', 2026)).toBe('12 月 25 日　星期五'); expect(dayWords('2025-01-05', 2026)).toBe('2025 年 1 月 5 日　星期日'); });
  it('says the time the way people do', () => { expect(clockWords(at(15, 20))).toBe('下午 3 點 20 分'); expect(clockWords(at(0, 5))).toBe('半夜 12 點 5 分'); expect(clockWords(at(12))).toBe('中午 12 點'); expect(clockWords(at(8))).toBe('早上 8 點'); expect(clockWords(at(23, 59))).toBe('晚上 11 點 59 分'); });
  it('says how much room is used', () => { expect(spaceWords(3_600_000)).toBe('用了 3.6 MB'); expect(spaceWords(20_000)).toBe('用不到 0.1 MB'); expect(spaceWords(152_400_000)).toBe('用了 152 MB'); expect(few(3)).toBe('三'); expect(few(12)).toBe(' 12 '); });
});
describe('photos', () => {
  it('are grouped by day and keep their order', () => { const d = byDay([shot(5, 'b'), shot(4, 'b'), shot(1, 'a')]); expect(d.map(([k, l]) => [k, l.map((s) => s.id)])).toEqual([['b', [5, 4]], ['a', [1]]]); });
  it('are cropped around the pet without leaving the picture', () => {
    expect(crop(400, 900, 1, [0.5, 0.5])).toEqual([0, 250, 400, 400]); expect(crop(400, 900, 1, [0.5, 0.95])).toEqual([0, 500, 400, 400]); expect(crop(900, 400, 1, [0, 0.5])).toEqual([0, 0, 400, 400]);
    for (const f of [0, 0.3, 1] as const) { const [x, y, w, h] = crop(1080, 2340, 1 / 1.13, [f, f]); expect(w / h).toBeCloseTo(1 / 1.13); expect(x >= 0 && y >= 0 && x + w <= 1080 && y + h <= 2340).toBe(true); }
  });
});
describe('captions', () => {
  const now = { mood: 'idle' as const, cozy: false, outfit: {} };
  it('say what the pet is doing, a trick before anything else', () => { expect(caption('泡泡', 'capybara', { ...now, doing: '頂了三顆柚子', outfit: { head: 'egg' } })).toBe('泡泡頂了三顆柚子'); expect(caption('橘子', 'cat', { ...now, mood: 'eat' })).toBe('橘子在吃小魚乾'); expect(caption('橘子', 'cat', { ...now, mood: 'sleep' })).toBe('橘子睡著了'); expect(caption('小熊', 'bear', { ...now, mood: 'cuddle', cozy: true })).toBe('小熊被摸到往後躺平'); });
  it('fall back on what it wears, then on where it is', () => { expect(caption('小熊', 'bear', { ...now, outfit: { head: 'strawberry', neck: 'scarf' } })).toBe('小熊戴著草莓帽'); expect(caption('橘子', 'cat', { ...now, outfit: { neck: 'scarf' } })).toBe('橘子圍著小圍巾'); expect(caption('橘子', 'cat', { ...now, outfit: { head: 'egg' } })).toBe('橘子頂著荷包蛋'); expect(caption('橘子', 'cat', now)).toBe('橘子在桌上'); });
});
