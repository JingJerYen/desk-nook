// The making screen: the pet or its room above, a drawer below with two sides, things to wear and furniture.
import { isFurniture, type GoodId, type SpotId } from '../core/furniture';
import { WOOL, WOOLS, type PieceId, type Wool } from '../core/pieces';
import type { Store } from '../core/store';
import { arrangeSide, type Arrange } from './arrange';
import { h } from './dom';
import { source, type Side } from './goods';
import { wearSide } from './wear';
import { woolBall } from './wool';
export interface Craft { el: HTMLElement; refresh(): void; pick(id: GoodId | null): void; /** Screen points the drawer covers. */ readonly height: number; /** The furniture side is up. */ readonly arranging: boolean; readonly floor: Arrange }
export function craftView(store: Store, go: { make: (id: GoodId) => void; look: (id: PieceId | null) => void; placed: (spot: SpotId) => void }): Craft {
  const b = store.basket, title = h('h1'), wool = h('div', { cls: 'wools' }), card = h('div', { cls: 'card' }); let asked: Wool | null = null, quiet = false;
  const changed = () => { asked = null; if (!quiet) refresh(); }, floor = arrangeSide(store, { make: go.make, changed, placed: go.placed }), wear = wearSide(store, { make: go.make, look: go.look, changed }); let side: Side = wear;
  const halves = ([['配件', wear], ['家具', floor]] as [string, Side][]).map(([text, s]) => h('button', { type: 'button', onclick: () => turn(s) }, text));
  const el = h('section', { cls: 'craft', 'aria-label': '手作' }, h('header', {}, title), floor.rings, h('div', { cls: 'grow' }), h('div', { cls: 'drawer' }, h('div', { cls: 'halves' }, ...halves), wool, wear.rack, floor.rack, card)); // the drawer covers the lower part of the screen; the pet is framed above it
  /** Shows one side and leaves nothing picked on the other. */
  function turn(to: Side, id: GoodId | null = null): void { quiet = true; if (side !== to) side.pick(null); side = to; side.pick(id); quiet = false; refresh(); }
  function refresh(): void {
    title.textContent = side.title(); for (const [i, s] of [wear, floor].entries()) { halves[i].setAttribute('aria-pressed', String(s === side)); s.rack.hidden = s !== side; } floor.rings.hidden = side !== floor;
    wool.replaceChildren(...WOOLS.map((w) => h('button', { type: 'button', 'aria-pressed': String(w === asked), 'aria-label': `${WOOL[w].name}毛球 ${b.wool(w)} 顆，怎麼拿`, onclick: () => { const on = asked !== w; side.pick(null); asked = on ? w : null; refresh(); } }, woolBall(w, 30), String(b.wool(w))))); side.tiles(); card.replaceChildren(...(asked ? [source(store, asked)] : side.detail()));
  }
  return { el, refresh, floor, pick: (id) => turn(id === null ? side : isFurniture(id) ? floor : wear, id), get height() { return (el.lastElementChild as HTMLElement).offsetHeight; }, get arranging() { return side === floor; } };
}
