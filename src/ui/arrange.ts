// The side of the drawer with furniture, and the rings on the floor that say where a piece can go.
import { FURNISHING, FURNITURE, isFurniture, SPOT_NAME, type FurnitureId, type GoodId, type SpotId } from '../core/furniture';
import type { Store } from '../core/store';
import { h, icon } from './dom';
import { about, act, again, picture, stars, toMake, type Side } from './goods';
/** Half as wide as a ring is on the floor, in pet heights. */
const HALF = 0.39;
export interface Arrange extends Side { readonly rings: HTMLElement; /** Keeps the rings on their places while the view moves. */ aim(screen: (spot: SpotId, across: number) => { x: number; y: number } | null): void }
export function arrangeSide(store: Store, go: { make: (id: FurnitureId) => void; changed: () => void; placed: (spot: SpotId) => void }): Arrange {
  const b = store.basket, room = store.room, rack = h('div', { cls: 'shelf' }), rings = h('div', { cls: 'places' }); let picked: FurnitureId | null = null, done: FurnitureId | null = null, shown: [SpotId, HTMLElement][] = [];
  const pick = (id: GoodId | null) => { picked = id && isFurniture(id) ? id : null; done = null; go.changed(); };
  function circles(): void {
    const id = picked, open = id && b.stars(id) ? room.open(id) : []; shown = open.map((spot) => { const had = room.at(spot), word = had ? (id && room.swaps(id, spot) ? '互換位置' : '換這裡') : id && room.where(id) ? '搬到這裡' : '放這裡'; return [spot, h('button', { cls: 'place', type: 'button', hidden: true, 'aria-label': `${SPOT_NAME[spot]}，${had ? `現在是${FURNISHING[had].name}` : '空的'}，${word}`, onclick: () => { if (room.put(id!, spot)) { picked = null; done = id; go.placed(spot); } go.changed(); } }, h('i'), h('span', {}, word))]; }); rings.replaceChildren(...shown.map(([, el]) => el));
  }
  return {
    rack, rings, pick, get picked() { return picked; }, title: () => '擺一擺小窩',
    tiles() {
      const at = rack.scrollLeft, list = [...FURNITURE.filter((id) => b.stars(id)), ...FURNITURE.filter((id) => !b.stars(id))]; circles();
      rack.replaceChildren(...list.map((id) => { const n = b.stars(id), spot = room.where(id), { name } = FURNISHING[id]; return h('button', { type: 'button', cls: `good${n ? ' made' : ''}`, 'data-good': id, 'aria-pressed': String(id === picked), 'aria-label': `${name}，${!n ? '還沒做' : spot ? `擺在${SPOT_NAME[spot]}` : '做好了，還沒擺'}`, onclick: () => pick(id === picked ? null : id) }, picture(id, 72), name, spot ? h('b', {}, icon('check', 14, 3.4)) : null); })); rack.scrollLeft = at;
    },
    detail() {
      if (!picked) return [h('p', { cls: 'tip' }, done ? `擺好了！回小窩點一下${FURNISHING[done].name}，${store.nameOf(store.active)}會過去玩` : FURNITURE.some((id) => b.stars(id)) ? '點一件，再點地上的圈圈擺下去' : '點一件家具，看看要幾顆毛球')];
      const id = picked, n = b.stars(id), make = () => go.make(id), spot = room.where(id), { name, note } = FURNISHING[id]; if (!n) return toMake(store, id, make);
      if (!spot) return [about(name, stars(n), '做好了，點地上的圈圈放下去'), h('div', { cls: 'acts' }, again(store, id, make))];
      return [about(name, stars(n), note), h('div', { cls: 'acts' }, act('收起來', () => { room.take(id); go.changed(); }), again(store, id, make))];
    },
    aim(screen) { for (const [spot, el] of shown) { const a = screen(spot, -HALF), c = screen(spot, HALF); el.hidden = !a || !c; if (!a || !c) continue; const w = Math.round(c.x - a.x); el.style.width = `${w}px`; el.style.transform = `translate(${Math.round(a.x)}px, ${Math.round((a.y + c.y) / 2 - w * 0.135)}px)`; } },
  };
}
