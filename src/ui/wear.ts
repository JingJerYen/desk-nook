// The side of the drawer with things to wear. Tap one to try it on, make it, or put it on.
import type { GoodId } from '../core/furniture';
import { PIECE, PIECES, WOOLS, type PieceId } from '../core/pieces';
import type { Store } from '../core/store';
import { h, icon } from './dom';
import { about, act, again, picture, stars, toMake, type Side } from './goods';
export function wearSide(store: Store, go: { make: (id: PieceId) => void; look: (id: PieceId | null) => void; changed: () => void }): Side {
  const b = store.basket, rack = h('div', { cls: 'rack' }); let picked: PieceId | null = null;
  const pick = (id: GoodId | null) => { picked = id as PieceId | null; go.look(picked && b.isOpen(picked) && !b.wears(picked) ? picked : null); go.changed(); };
  return {
    rack, pick, get picked() { return picked; }, title: () => `幫${store.nameOf(store.active)}打扮`,
    tiles() { const at = rack.scrollLeft; rack.replaceChildren(...PIECES.map((id) => { const open = b.isOpen(id), n = b.stars(id); return h('button', { type: 'button', cls: `piece${open ? '' : ' shut'}${n ? ' made' : ''}${b.wears(id) ? ' worn' : ''}`, 'aria-pressed': String(id === picked), 'aria-label': open ? `${PIECE[id].name}${n ? `，${n} 顆星` : '，還沒做'}` : '還沒打開的紙型', onclick: () => pick(id === picked ? null : id) }, picture(id), n ? stars(n) : null, b.wears(id) ? h('b', {}, icon('check', 14, 3.4)) : null); })); rack.scrollLeft = at; },
    detail() {
      if (!picked) return [h('p', { cls: 'tip' }, b.madeCount ? '點一件來戴，或試穿還沒做的' : WOOLS.some((w) => b.wool(w)) ? '點一個紙型試穿看看，再動手戳出來' : '點上面的毛球，看看要怎麼拿到')];
      const id = picked, p = PIECE[id], n = b.stars(id), make = () => go.make(id); if (!b.isOpen(id)) return [about('還沒打開的紙型', null, `再做 ${p.after - b.madeCount} 件不同的配件就會打開`)]; if (!n) return toMake(store, id, make);
      return [about(p.name, stars(n), p.note), h('div', { cls: 'acts' }, act(b.wears(id) ? '拿下來' : '戴上', () => { b.toggle(id); pick(id); }), again(store, id, make))];
    },
  };
}
