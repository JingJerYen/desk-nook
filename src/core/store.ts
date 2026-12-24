// Saved progress: needs that drift gently with real time, and one journal page per day. No graphics.
import { INFO, SPECIES, type Species } from '../pets/species';
import { T } from '../tuning';

export type Need = 'full' | 'clean' | 'pep' | 'bond';
export type Task = 'feed' | 'brush' | 'play';
export const TASKS: Task[] = ['feed', 'brush', 'play'];
export type PetState = Record<Need, number>;
export interface Count { feed: number; fetch: number; brush: number; stroke: number }
export interface Page { done: Partial<Record<Task, Species>>; counts: Partial<Record<Species, Count>> }
export interface Save { v: 1; active: Species; met: string; at: number; pets: Record<Species, PetState>; pages: Record<string, Page> }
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
  onChange: () => void = () => {};
  /** Fires once per task per day, the first time it is done. */
  onSticker: (t: Task) => void = () => {};
  constructor(private box: Pick<Storage, 'getItem' | 'setItem'> | null, private clock: () => Date = () => new Date()) {
    this.data = freshSave(clock());
    try { const raw = JSON.parse(box?.getItem(KEY) ?? 'null') as Save | null; if (raw?.v === 1 && SPECIES.includes(raw.active)) this.data = { ...this.data, ...raw, pets: { ...this.data.pets, ...raw.pets } }; } catch { /* unreadable save: start fresh rather than crash */ }
    this.tick();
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
  feed(): void { const c = this.count(); c.feed++; this.gain({ full: T.GAIN_FEED, bond: 2 }); this.finish('feed'); }
  fetch(): void { const c = this.count(); c.fetch++; this.gain({ pep: -T.COST_FETCH, bond: T.GAIN_FETCH / 5 }); this.finish('play'); }
  brush(distance: number): void { const c = this.count(); c.brush += distance; this.gain({ clean: distance * T.GAIN_BRUSH_PER_UNIT, bond: distance * 0.3 }, false); if (c.brush >= T.BRUSH_FOR_STICKER) this.finish('brush'); else this.onChange(); }
  stroke(seconds: number): void { const c = this.count(); c.stroke += seconds; this.gain({ bond: (seconds * T.GAIN_STROKE_PER_SECOND) / 5 }, false); }

  private count(): Count { const p = (this.data.pages[this.today] ??= freshPage()); return (p.counts[this.active] ??= { feed: 0, fetch: 0, brush: 0, stroke: 0 }); }
  private gain(g: Partial<PetState>, keep = true): void { const p = this.pet; for (const [k, v] of Object.entries(g) as [Need, number][]) p[k] = top(p[k] + v); if (keep) this.save(); }
  private finish(t: Task): void { const p = (this.data.pages[this.today] ??= freshPage()), first = !p.done[t]; p.done[t] ??= this.active; this.save(); if (first) this.onSticker(t); }
  save(): void { try { this.box?.setItem(KEY, JSON.stringify(this.data)); } catch { /* storage full or blocked: keep playing */ } this.onChange(); }
}

/** What the pet would like right now, in its own words. */
export function wish(s: Store): { text: string; task: Task | null } {
  const { name, food } = INFO[s.active], p = s.pet, done = s.page().done;
  if (p.pep < T.TIRED_BELOW) return { text: `${name}有點睏`, task: null };
  if (p.full < T.WISH_BELOW) return { text: `${name}想吃${food}`, task: 'feed' };
  if (p.clean < T.WISH_BELOW) return { text: `${name}想梳梳毛`, task: 'brush' };
  if (!done.play) return { text: `${name}想玩球`, task: 'play' };
  return { text: `${name}想待在你旁邊`, task: null };
}
/** The diary sentence that writes itself from what happened that day. */
export function diary(page: Page): string[] {
  return SPECIES.flatMap((s) => {
    const c = page.counts[s]; if (!c) return []; const { name, food } = INFO[s], bits: string[] = [];
    if (c.feed) bits.push(`吃了 ${c.feed} 份${food}`); if (c.fetch) bits.push(`追回 ${c.fetch} 次球`); if (c.brush >= T.BRUSH_FOR_STICKER) bits.push('梳得蓬蓬的'); if (c.stroke > 8) bits.push('被摸到瞇起眼睛');
    return bits.length ? [`${name}${bits.join('，')}。`] : [];
  });
}
