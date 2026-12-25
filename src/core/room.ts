// What stands where in the nook, which photo hangs on the wall and whether the lamp is on. Lives inside the same save as everything else.
import { FURNITURE, SPOTS, spotsFor, type FurnitureId, type SpotId } from './furniture';
import type { Store } from './store';
import { T } from '../tuning';
/** Dark outside, by the phone's own clock. */
export const isNight = (d = new Date()): boolean => d.getHours() >= T.NIGHT_FROM || d.getHours() < T.NIGHT_TO;
/** Every part may be missing, because older saves have no room. `hung` is a photo's id; `known` means the player has sent a pet to a piece before. */
export interface RoomSave { at?: Partial<Record<SpotId, FurnitureId>>; hung?: number; lit?: boolean; known?: boolean }

export class RoomPlan {
  /** A piece, the photo or the lamp changed. */
  onChange: () => void = () => {};
  constructor(private store: Store) {}
  private get data(): RoomSave { return (this.store.data.room ??= {}); }
  private changed(): void { this.store.save(); this.onChange(); }
  at(spot: SpotId): FurnitureId | null { return this.data.at?.[spot] ?? null; }
  where(id: FurnitureId): SpotId | null { return SPOTS.find((s) => this.at(s) === id) ?? null; }
  get any(): boolean { return SPOTS.some((s) => this.at(s)); }
  /** Where this piece could go now: the free places, or, when there are none, every place that suits it. */
  open(id: FurnitureId): SpotId[] { const all = spotsFor(id).filter((s) => this.at(s) !== id), free = all.filter((s) => !this.at(s)); return free.length ? free : all; }
  /** Whether the piece that stands there can take the place this one leaves. */
  swaps(id: FurnitureId, spot: SpotId): boolean { const was = this.where(id), other = this.at(spot); return !!was && !!other && other !== id && spotsFor(other).includes(was); }
  /** A piece stands in one place only, and one place holds one piece: whatever was there changes places with it, or goes back in the drawer. */
  put(id: FurnitureId, spot: SpotId): boolean {
    if (!this.store.basket.stars(id) || !spotsFor(id).includes(spot)) return false; const at = (this.data.at ??= {}), was = this.where(id), other = this.swaps(id, spot) ? at[spot] : undefined; if (was) delete at[was];
    at[spot] = id; if (was && other) at[was] = other; this.changed(); return true;
  }
  take(id: FurnitureId): void { const s = this.where(id); if (!s) return; delete this.data.at![s]; this.changed(); }
  get hung(): number | null { return this.data.hung ?? null; }
  hang(photo: number | null): void { if (photo === null) delete this.data.hung; else this.data.hung = photo; this.changed(); }
  get lit(): boolean { return this.data.lit ?? true; }
  set lit(on: boolean) { this.data.lit = on; this.changed(); }
  get known(): boolean { return !!this.data.known; }
  set known(on: boolean) { this.data.known = on; this.store.save(); }
  /** Drops anything this version of the game does not know, and pieces that were never made. */
  tidy(): void { const at = this.data.at; if (!at) return; for (const s of Object.keys(at) as SpotId[]) { const id = at[s]!; if (!SPOTS.includes(s) || !FURNITURE.includes(id) || !this.store.basket.stars(id) || !spotsFor(id).includes(s)) delete at[s]; } }
}
