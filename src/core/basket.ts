// The sewing basket: wool earned, pieces and furniture made, and who wears what. Lives inside the same save as everything else.
import { SPECIES, type Species } from '../pets/species';
import { T } from '../tuning';
import { GOOD, needsOf, type GoodId } from './furniture';
import { PIECE, PIECES, WOOL_OF, type PieceId, type Slot, type Stars, type Wool } from './pieces';
import type { Store } from './store';
export type Outfit = Partial<Record<Slot, PieceId>>;
/** Every part may be missing, because older saves have no basket. */
export interface BasketSave { wool?: Partial<Record<Wool, number>>; made?: Partial<Record<GoodId, Stars>>; worn?: Partial<Record<Species, Outfit>> }

export class Basket {
  /** Wool went into the basket. */
  onWool: (w: Wool, n: number) => void = () => {};
  /** A pet's outfit changed. */
  onWear: (s: Species) => void = () => {};
  constructor(private store: Store) {}
  private get data(): BasketSave { return (this.store.data.basket ??= {}); }
  wool(w: Wool): number { return this.data.wool?.[w] ?? 0; }
  stars(id: GoodId): Stars | 0 { return this.data.made?.[id] ?? 0; }
  /** Different wearable pieces made; furniture opens no patterns. */
  get madeCount(): number { return PIECES.filter((p) => this.stars(p)).length; }
  isOpen(id: GoodId): boolean { return this.madeCount >= GOOD[id].after; }
  /** What it costs. Making a piece again, for more stars, only takes one ball of its main colour. */
  cost(id: GoodId): [Wool, number][] { const all = needsOf(id); return this.stars(id) ? [[all[0][0], 1]] : all; }
  canMake(id: GoodId): boolean { return this.isOpen(id) && this.cost(id).every(([s, n]) => this.wool(s) >= n); }

  /** Brushing gives one ball a day per pet; showing off its trick gives more, up to a limit. */
  brushed(s: Species): void { const c = this.store.countOf(s); if (c.combed) return; c.combed = true; this.add(s, T.WOOL_BRUSH); }
  tricked(s: Species, n = 1): void { const c = this.store.countOf(s), got = Math.min(n, T.WOOL_TRICKS_A_DAY - (c.spun ?? 0)); if (got <= 0) return; c.spun = (c.spun ?? 0) + got; this.add(s, got); }
  /** How many more balls this pet can still give today. */
  leftToday(s: Species): number { const l = this.today(s); return l.brush + l.trick; }
  today(s: Species): { brush: number; trick: number } { const c = this.store.page().counts[s]; return { brush: c?.combed ? 0 : T.WOOL_BRUSH, trick: T.WOOL_TRICKS_A_DAY - (c?.spun ?? 0) }; }
  private add(s: Species, n: number): void { const w = (this.data.wool ??= {}), col = WOOL_OF[s]; w[col] = (w[col] ?? 0) + n; this.store.save(); this.onWool(col, n); }

  /** Pays with the wool only now, so walking away half done costs nothing. Keeps the best stars; returns the patterns this has just opened, or null when it could not be made. */
  finish(id: GoodId, stars: Stars): PieceId[] | null {
    if (!this.canMake(id)) return null; const w = this.data.wool!; for (const [s, n] of this.cost(id)) w[s]! -= n;
    const shut = PIECES.filter((p) => !this.isOpen(p)), m = (this.data.made ??= {}); m[id] = Math.max(m[id] ?? 0, stars) as Stars; const page = this.store.pageToday(); if (!(page.made ??= []).includes(id)) page.made.push(id); this.store.save(); return shut.filter((p) => this.isOpen(p));
  }

  outfit(s: Species): Outfit { return this.data.worn?.[s] ?? {}; }
  /** Puts a finished piece on, or takes it off when it is already there. One piece per place. */
  toggle(id: PieceId, s = this.store.active): boolean { if (!this.stars(id)) return false; const all = (this.data.worn ??= {}), o = (all[s] ??= {}), slot = PIECE[id].slot, on = o[slot] !== id; if (on) o[slot] = id; else delete o[slot]; this.store.save(); this.onWear(s); return on; }
  wears(id: PieceId, s = this.store.active): boolean { return this.outfit(s)[PIECE[id].slot] === id; }
  /** Drops anything this version of the game does not know. */
  tidy(): void { const d = this.data; for (const s of SPECIES) { const o = d.worn?.[s]; if (o) for (const k of Object.keys(o) as Slot[]) if (!PIECES.includes(o[k]!) || !this.stars(o[k]!)) delete o[k]; } }
}
