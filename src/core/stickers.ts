// The 28 stickers you can collect, four for each pet: what they are called, how to get them, and which of them the diary
// already proves. Pure rules over the diary's pages, so stickers earned before this page existed are found as well.
import { INFO, SPECIES, type Species } from '../pets/species';
import { T } from '../tuning';
import type { Count, Page } from './store';

/** Moments the daily counts do not show: the first taste of a trick, petted to sleep, the very middle of the pond. */
export type Feat = 'first' | 'dozed' | 'middle';
export type StickerId = `${Species}-${1 | 2 | 3 | 4}`;
/** Where to go to earn it: play its trick, pet it, or feed it. */
export type Way = 'trick' | 'pet' | 'feed';
/** One pet's diary added up: everything so far, and the day being looked at. */
interface Sum { fed: number; tricks: number; best: number; feats: Set<Feat>; day: Count }
export interface Sticker { id: StickerId; who: Species; name: string; way: Way; /** What it is for, given the pet's name. */ how: (name: string) => string; got: (s: Sum) => boolean; /** How far along you are, or a tip. */ near: (s: Sum) => string | null }

const NONE: Count = { feed: 0, fetch: 0, brush: 0, stroke: 0 };
const some = (n: number, text: string) => (n > 0 ? text : null);
type Play = Pick<Sticker, 'name' | 'how' | 'got'> & Partial<Pick<Sticker, 'near'>>;
/** Playing the trick once proves the first one too: that is all older pages can tell. */
const first = (name: string, how: Sticker['how']): Play => ({ name, how, got: (s) => s.tricks > 0 || s.feats.has('first') });
const PLAY: Record<Species, [Play, Play]> = {
  cat: [first('推下去了', (n) => `${n}第一次把東西推下桌`), { name: '頂著杯子', how: (n) => `接住 ${T.CATCHES_TO_WIN} 次，${n}就認輸`, got: (s) => s.tricks > 0, near: () => '東西掉下去時，用手指點圈圈' }],
  dog: [first('跳起來接', (n) => `${n}第一次接到高球`), { name: '連續五球', how: (n) => `${n}連續接到 ${T.STICKER_LEAPS} 球`, got: (s) => s.best >= T.STICKER_LEAPS, near: (s) => some(s.best, `最多連續接到 ${s.best} 球`) }],
  koala: [first('抱著筆筒', (n) => `${n}第一次陪你專心到時間到`), { name: '陪讀', how: (n) => `一天讓${n}陪你專心 ${T.STICKER_FOCUS} 分鐘`, got: (s) => (s.day.best ?? 0) >= T.STICKER_FOCUS, near: (s) => some(s.day.best ?? 0, `今天已經 ${s.day.best} 分鐘了`) }],
  capybara: [first('泡個澡', (n) => `${n}第一次泡馬克杯`), { name: '三顆柚子', how: (n) => `${n}頭上疊到 ${T.YUZU_TO_WIN} 顆柚子`, got: (s) => s.best >= T.YUZU_TO_WIN, near: () => '頭晃到正中間時，再放柚子' }],
  guinea: [first('衝過來了', (n) => `${n}第一次聽到塑膠袋聲衝過來`), { name: '三隻到齊', how: (n) => `一天讓${n}牠們開飯 ${T.STICKER_FEASTS} 次`, got: (s) => (s.day.tricks ?? 0) >= T.STICKER_FEASTS, near: (s) => some(s.day.tricks ?? 0, `今天開飯 ${s.day.tricks} 次了`) }],
  bear: [first('要抱抱', (n) => `${n}第一次抱住你`), { name: '抱到睡著', how: (n) => `讓${n}抱滿 ${T.HUG_MARKS[2]} 秒`, got: (s) => s.best >= T.HUG_MARKS[2], near: (s) => some(s.best, `最久抱了 ${s.best} 秒`) }],
  duck: [first('肚皮滑壘', (n) => `${n}第一次滑進池塘`), { name: '正中間', how: (n) => `${n}剛好滑到池塘正中間`, got: (s) => s.feats.has('middle') }],
};
const CARE: Record<Species, [asleep: string, meal: string]> = { cat: ['翻肚肚', '小魚乾時間'], dog: ['四腳朝天', '帶骨肉'], koala: ['抱葉子睡', '整盆吃掉'], capybara: ['躺平', '西瓜日'], guinea: ['融化了', '紅蘿蔔籃'], bear: ['往後躺', '烤地瓜'], duck: ['打瞌睡', '豌豆'] };
export const STICKERS: Sticker[] = SPECIES.flatMap((who) => {
  const of = (n: 1 | 2 | 3 | 4, way: Way, p: Play): Sticker => ({ near: () => null, ...p, id: `${who}-${n}`, who, way }), [asleep, meal] = CARE[who];
  return [of(1, 'trick', PLAY[who][0]), of(2, 'trick', PLAY[who][1]),
    of(3, 'pet', { name: asleep, how: (n) => `把${n}摸到睡著`, got: (s) => s.feats.has('dozed'), near: () => `一直摸不要停，大約 ${T.DOZE_AFTER} 秒` }),
    of(4, 'feed', { name: meal, how: (n) => `${n}吃完 ${T.STICKER_MEALS} 份${INFO[who].food}`, got: (s) => s.fed >= T.STICKER_MEALS, near: (s) => some(s.fed, `已經吃了 ${s.fed} 份`) })];
});
const BY_ID = new Map(STICKERS.map((s) => [s.id, s]));
export const stickerOf = (id: StickerId): Sticker => BY_ID.get(id)!;

function* sums(pages: Record<string, Page>, who: Species): Generator<[string, Sum]> {
  const s: Sum = { fed: 0, tricks: 0, best: 0, feats: new Set(), day: NONE };
  for (const day of Object.keys(pages).sort()) { const c = pages[day].counts[who]; if (!c) continue; s.fed += c.feed; s.tricks += c.tricks ?? 0; s.best = Math.max(s.best, c.best ?? 0); for (const f of c.did ?? []) s.feats.add(f); s.day = c; yield [day, s]; }
}
/** Every sticker the pages prove, with the day it was first earned. */
export function earned(pages: Record<string, Page>, who: readonly Species[] = SPECIES): Map<StickerId, string> {
  const out = new Map<StickerId, string>(); for (const pet of who) for (const [day, s] of sums(pages, pet)) for (const k of STICKERS) if (k.who === pet && !out.has(k.id) && k.got(s)) out.set(k.id, day); return out;
}
/** How far along a sticker is today. */
export function progress(pages: Record<string, Page>, k: Sticker, today: string): string | null {
  let last: Sum = { fed: 0, tricks: 0, best: 0, feats: new Set(), day: NONE }; for (const [, s] of sums(pages, k.who)) last = s; return k.near({ ...last, day: pages[today]?.counts[k.who] ?? NONE });
}
