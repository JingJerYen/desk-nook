// Saved progress: needs that drift gently with real time, and one journal page per day. No graphics.
import { INFO, SPECIES, type Species } from '../pets/species';
import { T } from '../tuning';
import { Basket, type BasketSave } from './basket';
import { nameFits, tidyName } from './names';
import { GOOD, USED, type FurnitureId, type GoodId } from './furniture';
import { RoomPlan, type RoomSave } from './room';
import { earned, type Feat, type StickerId } from './stickers';

export type Need = 'full' | 'clean' | 'pep' | 'bond';
export type Task = 'feed' | 'brush' | 'play';
export const TASKS: Task[] = ['feed', 'brush', 'play'];
export type PetState = Record<Need, number>;
/** `tricks` and what follows came later, so pages saved before then lack them. `combed` and `spun` are the wool given that day, `did` holds moments worth a sticker, `used` the furniture it was on. */
export interface Count { feed: number; fetch: number; brush: number; stroke: number; tricks?: number; best?: number; melted?: boolean; combed?: boolean; spun?: number; did?: Feat[]; used?: FurnitureId[] }
/** Focus time runs on the clock, not on frames, so it survives a locked screen or a reload. */
export interface Focus { start: number; end: number; peeks: number }
export interface Page { done: Partial<Record<Task, Species>>; counts: Partial<Record<Species, Count>>; stars?: Species[]; made?: GoodId[] }
export interface Save { v: 1; active: Species; met: string; at: number; pets: Record<Species, PetState>; pages: Record<string, Page>; sound?: boolean; music?: boolean; turned?: boolean; focus?: Focus | null; basket?: BasketSave; room?: RoomSave; names?: Partial<Record<Species, string>>; /** Collected, with the day each was earned. Never taken back. */ stickers?: Partial<Record<StickerId, string>> }
const KEY = 'desk-nook';
const top = (v: number) => Math.min(100, Math.max(0, v));

export const dayKey = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const freshPage = (): Page => ({ done: {}, counts: {} });
export function freshSave(now: Date): Save {
  const pets = Object.fromEntries(SPECIES.map((s, i) => [s, { full: 46 + i * 3, clean: 52 + i * 5, pep: 88 - i * 4, bond: 6 }])) as Record<Species, PetState>;
  return { v: 1, active: 'cat', met: dayKey(now), at: now.getTime(), pets, pages: {} };
}
/** Needs fall while you are away, but never past a floor: missing a week costs nothing. Rest refills energy. */
export function drift(p: PetState, hours: number): PetState {
  const fall = (v: number, rate: number) => Math.max(Math.min(v, T.NEED_FLOOR), v - rate * hours);
  return { full: fall(p.full, T.FULL_LOSS_PER_HOUR), clean: fall(p.clean, T.CLEAN_LOSS_PER_HOUR), pep: top(p.pep + T.PEP_GAIN_PER_HOUR * hours), bond: p.bond };
}

export class Store {
  data: Save;
  readonly basket = new Basket(this); readonly room = new RoomPlan(this);
  onChange: () => void = () => {};
  /** Fires once per task per day, the first time it is done. */
  onSticker: (t: Task) => void = () => {};
  /** The first time a pet shows its signature trick that day. */
  onStar: (s: Species) => void = () => {};
  /** A sticker for the collection, once ever. */
  onPrize: (id: StickerId) => void = () => {};
  constructor(private box: Pick<Storage, 'getItem' | 'setItem'> | null, private clock: () => Date = () => new Date()) {
    this.data = freshSave(clock());
    try { const raw = JSON.parse(box?.getItem(KEY) ?? 'null') as Save | null; if (raw?.v === 1 && SPECIES.includes(raw.active)) this.data = { ...this.data, ...raw, pets: { ...this.data.pets, ...raw.pets } }; } catch { /* unreadable save: start fresh rather than crash */ }
    this.basket.tidy(); this.room.tidy(); this.collect(true); this.tick();
  }
  get today(): string { return dayKey(this.clock()); }
  get active(): Species { return this.data.active; }
  get pet(): PetState { return this.data.pets[this.data.active]; }
  page(day = this.today): Page { return this.data.pages[day] ?? freshPage(); }
  get daysTogether(): number { const [y, m, d] = this.data.met.split('-').map(Number), n = this.clock(); return Math.max(1, Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(y, m - 1, d).getTime()) / 864e5) + 1); }
  /** Days that have a page, plus today, oldest first. */
  get days(): string[] { return [...new Set([...Object.keys(this.data.pages), this.today])].sort(); }

  tick(): void { const now = this.clock().getTime(), h = Math.max(0, now - this.data.at) / 36e5; for (const s of SPECIES) this.data.pets[s] = drift(this.data.pets[s], h); this.data.at = now; this.save(); }
  choose(s: Species): void { this.data.active = s; this.save(); }
  /** The name you gave it, or the one it came with. Always ask here, so a new name shows up everywhere. */
  nameOf = (s: Species): string => this.data.names?.[s] || INFO[s].defaultName;
  /** An empty name brings back the one it came with. */
  rename(s: Species, raw: string): void { const name = tidyName(raw); if (!nameFits(name)) return; const names = (this.data.names ??= {}); if (!name || name === INFO[s].defaultName) delete names[s]; else names[s] = name; this.save(); }
  feed(): void { const c = this.count(); c.feed++; this.gain({ full: T.GAIN_FEED, bond: 2 }); this.finish('feed'); this.collect(); }
  fetch(): void { const c = this.count(); c.fetch++; this.gain({ pep: -T.COST_FETCH, bond: T.GAIN_FETCH / 5 }); this.finish('play'); }
  brush(distance: number): void { const c = this.count(); c.brush += distance; this.gain({ clean: distance * T.GAIN_BRUSH_PER_UNIT, bond: distance * 0.3 }, false); if (c.brush >= T.BRUSH_FOR_STICKER) { this.finish('brush'); this.basket.brushed(this.active); } else this.onChange(); }
  stroke(seconds: number): void { const c = this.count(); c.stroke += seconds; this.gain({ bond: (seconds * T.GAIN_STROKE_PER_SECOND) / 5 }, false); }

  /** Petted until it rolled over. */
  melted(): void { this.count().melted = true; this.save(); }
  /** A moment that may be worth a sticker. Once a day is enough. */
  feat(f: Feat, who = this.active): void { const did = (this.count(who).did ??= []); if (did.includes(f)) return; did.push(f); this.save(); this.collect(); }
  /** It has used a piece of furniture. The first time each day makes you a little closer. */
  used(id: FurnitureId): void { const all = (this.count().used ??= []); if (all.includes(id)) return; all.push(id); this.gain({ bond: 2 }); }
  get stickers(): Partial<Record<StickerId, string>> { return (this.data.stickers ??= {}); }
  /** Looks for stickers that have just been earned. Quietly at the start, when it only catches up with older pages. */
  private collect(quiet = false): void { const have = this.stickers, fresh = [...earned(this.data.pages)].filter(([id]) => !have[id]); if (!fresh.length) return; for (const [id, day] of fresh) have[id] = day; this.save(); if (!quiet) for (const [id] of fresh) this.onPrize(id); }

  /** `score` is whatever that pet counts: catches, yuzu, rounds of hay, minutes. The diary keeps the best; minutes add up. */
  trick(score: number, who = this.active): void {
    const c = this.count(who), page = this.data.pages[this.today], stars = (page.stars ??= []), first = !stars.includes(who); c.tricks = (c.tricks ?? 0) + 1; c.best = who === 'koala' ? (c.best ?? 0) + score : Math.max(c.best ?? 0, score);
    const p = this.data.pets[who]; p.bond = top(p.bond + T.GAIN_TRICK); if (first) stars.push(who); this.save(); if (first) this.onStar(who); this.basket.tricked(who, who === 'koala' ? Math.max(1, Math.round(score / 10)) : 1); this.collect();
  }
  get sound(): boolean { return this.data.sound ?? true; }
  set sound(on: boolean) { this.data.sound = on; this.save(); }
  /** Has ever turned a pet around, so the hint about it can go. */
  get turned(): boolean { return !!this.data.turned; }
  set turned(on: boolean) { this.data.turned = on; this.save(); }
  get music(): boolean { return this.data.music ?? true; }
  set music(on: boolean) { this.data.music = on; this.save(); }
  get focus(): Focus | null { return this.data.focus ?? null; }
  startFocus(minutes: number): void { const start = this.clock().getTime(); this.data.focus = { start, end: start + minutes * 60_000, peeks: 0 }; this.save(); }
  peeked(): void { if (this.data.focus) { this.data.focus.peeks++; this.save(); } }
  /** Ends focus time. Whole minutes count even when stopped early; only a full stretch earns the sticker. */
  endFocus(): { minutes: number; full: boolean } | null {
    const f = this.data.focus; if (!f) return null; const now = this.clock().getTime(), full = now >= f.end, minutes = Math.floor((Math.min(now, f.end) - f.start) / 60_000); this.data.focus = null;
    if (full) this.trick(minutes, 'koala'); else { if (minutes) { const c = this.count('koala'); c.best = (c.best ?? 0) + minutes; } this.save(); this.collect(); } return { minutes, full };
  }

  pageToday(): Page { return (this.data.pages[this.today] ??= freshPage()); }
  countOf(who: Species): Count { return (this.pageToday().counts[who] ??= { feed: 0, fetch: 0, brush: 0, stroke: 0 }); }
  private count(who = this.active): Count { return this.countOf(who); }
  private gain(g: Partial<PetState>, keep = true): void { const p = this.pet; for (const [k, v] of Object.entries(g) as [Need, number][]) p[k] = top(p[k] + v); if (keep) this.save(); }
  private finish(t: Task): void { const p = this.pageToday(), first = !p.done[t]; p.done[t] ??= this.active; this.save(); if (first) this.onSticker(t); }
  save(): void { try { this.box?.setItem(KEY, JSON.stringify(this.data)); } catch { /* storage full or blocked: keep playing */ } this.onChange(); }
}

/** What the pet would like right now, in its own words. */
export function wish(s: Store): { text: string; task: Task | null } {
  const { food } = INFO[s.active], name = s.nameOf(s.active), p = s.pet, done = s.page().done;
  if (p.pep < T.TIRED_BELOW) return { text: `${name}有點睏`, task: null };
  if (p.full < T.WISH_BELOW) return { text: `${name}想吃${food}`, task: 'feed' };
  if (p.clean < T.WISH_BELOW) return { text: `${name}想梳梳毛`, task: 'brush' };
  if (!done.play) return { text: `${name}想玩球`, task: 'play' };
  return { text: `${name}想待在你旁邊`, task: null };
}
const TRICK_LINE: Record<Species, (n: number) => string> = {
  cat: (n) => `推了 ${n} 次東西下桌，被你接住三次才認輸`, dog: (n) => `跳起來連續接到 ${n} 顆球`, koala: (n) => `抱著筆筒陪你專心 ${n} 分鐘`, capybara: (n) => `泡了熱水澡，頭上疊了 ${n} 顆柚子`, guinea: () => '聽到塑膠袋聲，帶著芝麻和米粒衝過來',
  bear: (n) => `抱著你的手指 ${n} 秒，抱到睡著`, duck: (n) => `用肚子滑進池塘 ${n} 次`,
};
export const MELT_LINE: Record<Species, string> = { cat: '被摸到翻肚子', dog: '被摸到翻肚子踢腿', koala: '抱著你的手指不放', capybara: '舒服到整隻倒下來', guinea: '被摸到融化成一灘', bear: '被摸到往後躺平', duck: '被摸到翻過來踢腳' };
/** The diary sentence that writes itself from what happened that day. */
export function diary(page: Page, nameOf: (s: Species) => string): string[] {
  const made = page.made?.length ? [`戳好了${page.made.map((p) => GOOD[p].name).join('、')}。`] : [];
  return [...SPECIES.flatMap((s) => {
    const c = page.counts[s]; if (!c) return []; const { food } = INFO[s], name = nameOf(s), bits: string[] = [];
    if (c.feed) bits.push(`吃了 ${c.feed} 份${food}`); if (c.fetch) bits.push(`追回 ${c.fetch} 次球`); if (c.brush >= T.BRUSH_FOR_STICKER) bits.push('梳得蓬蓬的'); if (c.melted) bits.push(MELT_LINE[s] + (c.did?.includes('dozed') ? '，就這樣睡著' : '')); else if (c.stroke > 8) bits.push('被摸到瞇起眼睛'); if (c.best) bits.push(TRICK_LINE[s](c.best)); for (const id of c.used ?? []) bits.push(USED[id]);
    return bits.length ? [`${name}${bits.join('，')}。`] : [];
  }), ...made];
}
