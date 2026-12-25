// Life at home: which way the view looks, who goes to which piece of furniture, and what a tap in the room means.
import * as THREE from 'three';
import { SPOTS, type SpotId } from './core/furniture';
import { isNight } from './core/room';
import type { Store } from './core/store';
import type { Director } from './tricks/director';
import { Lounge } from './tricks/lounge';
import { between } from './tricks/trick';
import { T } from './tuning';
import { groundOf, type Home } from './world/home';
import type { Stage } from './world/stage';
import type { Look, View } from './world/view';
/** What the screen shows right now: the nook, the pet being dressed, or the floor being arranged. `drawer` is how much of it the drawer covers. */
export interface Showing { side: 'nook' | 'wear' | 'floor'; drawer: number }

export class Household {
  private at: SpotId | null = null; private next: SpotId | null = null; private quiet = 0; private patience = between(T.VISIT_AFTER_MIN, T.VISIT_AFTER_MAX); private now = ''; private cut = true;
  constructor(private store: Store, private view: View, private stage: Stage, private director: Director, private home: Home, private go: { hint(t: string): void; photo(id: number): void; pick(spot: SpotId): void }) {}
  private get visit(): Lounge | null { const t = this.director.trick; return t instanceof Lounge ? t : null; }
  private get focusing(): boolean { return this.store.active === 'koala' && !!this.store.focus; }

  /** The next look is taken at once instead of gliding there. */
  jump(): void { this.cut = true; this.now = ''; }
  private look(s: Showing): Look {
    const any = this.store.room.any || !!this.store.room.hung, v = this.visit, low = Math.min(T.ROOM_BELOW_PX, innerHeight * T.ROOM_BELOW_PART); if (s.side === 'wear') return { wide: T.NOOK_WIDTH, side: 0, above: T.DRESS_ABOVE_PX, below: s.drawer }; if (s.side === 'floor') return { wide: T.ARRANGE_WIDTH, side: 0, above: T.ARRANGE_ABOVE_PX, below: s.drawer + T.ARRANGE_FLOOR_PX };
    if (v && !v.away) { const near = T.VISIT_WIDTH / 2 - T.VISIT_EDGE; return { wide: T.VISIT_WIDTH, side: Math.max(v.sits - near, Math.min(v.sits + near, T.VISIT_SIDE * v.middle)), above: T.NOOK_ABOVE_PX, below: low }; } return { wide: this.focusing ? T.NOOK_WIDTH_FOCUS : any ? T.ROOM_WIDTH : T.NOOK_WIDTH, side: 0, above: T.NOOK_ABOVE_PX, below: any ? low : T.NOOK_BELOW_PX };
  }

  /** Sends the pet to a piece. `own` is its own idea, `already` finds it there. */
  send(spot: SpotId, own = false, already = false): void {
    const { store, director, home } = this, piece = home.piece(spot), v = this.visit; if (!piece || this.focusing) return; if (v) { if (v.piece === piece && !v.away) return; this.next = spot; v.leave(); return; } if (director.active) return; this.next = null;
    if (!own && !store.room.known) store.room.known = true; this.at = spot; const night = isNight() && piece.id === 'donut';
    director.visit(piece, groundOf(piece.id, spot), { home: true, already, stay: night ? undefined : own ? T.VISIT_STAY_OWN : T.VISIT_STAY, lit: () => store.room.lit, light: (on) => { store.room.lit = on; }, used: () => store.used(piece.id), done: () => { this.fetch(); const n = this.next; this.next = null; if (n) this.send(n); } }, (t) => this.go.hint(t));
  }
  /** Back on the rug at once, for when something else begins. */
  fetch(): void { this.go.hint(''); this.quiet = 0; this.patience = between(T.VISIT_AFTER_MIN, T.VISIT_AFTER_MAX); if (this.visit) this.director.stop(); }
  /** After dark it may already be asleep when you come in. */
  asleep(): void { const bed = this.store.room.where('donut'); if (bed && isNight()) this.send(bed, true, true); }

  private under(x: number, y: number): ReturnType<Home['hit']> { return this.home.hit(this.view.ray(x, y, new THREE.Ray())); }
  /** While a pet is on one piece, whether the finger points at another. */
  elsewhere(x: number, y: number): boolean { const h = this.visit && this.under(x, y), d = h && this.stage.pet!.hit(this.view.ray(x, y, new THREE.Ray())); return !!h && h.what !== this.at && (d === null || h.far < d); }
  /** `pet` is how far away the pet is, if it is under the finger too. True when the tap meant something else. */
  tap(x: number, y: number, pet: number | null, s: Showing): boolean {
    this.quiet = 0; if (s.side === 'wear') return false; const hit = this.under(x, y), what = hit?.what; if (pet !== null && !(hit && hit.far < pet - 0.05)) return false; if (s.side === 'floor') { if (what && what !== 'photo') this.go.pick(what); return true; }
    if (what === 'photo') { this.go.photo(this.store.room.hung!); return true; } if (what) { this.send(what); return true; } if (this.visit) { this.visit.leave(); return true; } return false;
  }

  step(dt: number, s: Showing): void {
    const to = this.look(s), key = Object.values(to).join(' '); if (key !== this.now) { this.view.look(to, this.cut); this.now = key; this.cut = false; } this.view.glide(dt);
    const v = this.visit, brain = this.stage.pet?.brain; this.home.aside = v && !v.away && this.at === 'right' && this.store.room.at('front') ? 'front' : null; // what stands in front would hide the pet
    if (s.side !== 'nook' || this.director.active || !brain || brain.mood !== 'idle' || brain.loved || this.stage.table.angle || this.focusing || !this.store.room.any) { this.quiet = 0; return; }
    this.quiet += dt; if (this.quiet < this.patience) return; const all = SPOTS.filter((p) => this.home.piece(p)), bed = isNight() ? this.store.room.where('donut') : null; this.send(bed ?? all[Math.floor(Math.random() * all.length)], true);
  }
}
