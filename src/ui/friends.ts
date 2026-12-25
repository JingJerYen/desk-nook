// Pick who lives in the nook right now.
import type { Store } from '../core/store';
import { INFO, SPECIES, type Species } from '../pets/species';
import { h, stitch } from './dom';
import { isLong, pencil } from './naming';
export function friendsView(store: Store, choose: (s: Species) => void, rename: (s: Species) => void): { el: HTMLElement; refresh: () => void } {
  const list = h('div', { cls: 'list' }), el = h('section', { cls: 'friends', 'aria-label': '夥伴' }, h('header', {}, h('h1', {}, '夥伴'), h('p', {}, '今天想帶誰上桌？')), list);
  return { el, refresh() {
    list.replaceChildren(...SPECIES.map((s) => { const i = INFO[s], on = s === store.active; return h('div', { cls: 'mate-row' }, h('button', { cls: on ? 'mate on' : 'mate', type: 'button', 'aria-pressed': on, onclick: () => choose(s) }, stitch(), h('img', { src: `./portraits/${s}.webp`, alt: '', width: 92, height: 92 }), h('span', { cls: 'words' }, h('b', { cls: isLong(store.nameOf(s)) && 'long' }, store.nameOf(s)), h('small', {}, i.kind), h('span', {}, i.likes))), pencil(store, s, rename)); }));
  } };
}
