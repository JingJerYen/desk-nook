// The diary: index tabs on top (each day, the album, the stickers), one page under them. A photo you open lies over all of it.
import { listPhotos, type Shot } from '../core/photos';
import type { Way } from '../core/stickers';
import type { Store } from '../core/store';
import type { Species } from '../pets/species';
import { albumPage } from './album';
import { dayPage } from './day';
import { h } from './dom';
import { photoPage } from './photo';
import { stickerPage } from './stickers';
export type Leaf = 'day' | 'album' | 'stickers';
const LEAVES: [Leaf, string][] = [['day', '每日'], ['album', '相簿'], ['stickers', '貼紙']];
export function journalView(store: Store, root: HTMLElement, go: { play: () => void; earn: (who: Species, way: Way) => void; share: boolean; say: (t: string) => void }): { el: HTMLElement; refresh: () => void; turn: (to: Leaf, day?: string) => void; close: () => void; /** Straight to one photo, with the whole album around it. */ photo: (id: number) => Promise<void> } {
  let at: Leaf = 'day'; const photo = photoPage(store, root, { ...go, closed: (changed) => { if (changed) refresh(); } }), open = (list: Shot[], i: number) => photo.open(list, i, at === 'album' ? '相簿' : '手帳');
  const leaves = { day: dayPage(store, { open, play: go.play }), album: albumPage(store, { open, play: go.play }), stickers: stickerPage(store, root, { earn: go.earn, day: (d) => turn('day', d) }) }, tabs = LEAVES.map(([id, text]) => h('button', { type: 'button', role: 'tab', 'data-leaf': id, onclick: () => turn(id) }, text));
  const el = h('section', { cls: 'journal', 'aria-label': '手帳' }, h('div', { cls: 'index', role: 'tablist' }, ...tabs), h('div', { cls: 'paper' }, ...LEAVES.map(([id]) => leaves[id].el)), photo.el);
  /** Opens a page at its top; the day page can be told which day. */
  function turn(to: Leaf, day = store.today): void { photo.close(); at = to; for (const [i, [id]] of LEAVES.entries()) { tabs[i].setAttribute('aria-selected', String(id === to)); leaves[id].el.hidden = id !== to; } leaves[to].el.scrollTop = 0; if (to === 'day') leaves.day.refresh(day); else void leaves[to].refresh(); }
  function refresh(): void { if (at === 'day') leaves.day.refresh(); else void leaves[at].refresh(); }
  turn('day'); return { el, refresh, turn, close: photo.close, async photo(id) { turn('album'); const all = await listPhotos().catch(() => []), i = all.findIndex((s) => s.id === id); if (i >= 0 && at === 'album') photo.open(all, i, '相簿'); } };
}
