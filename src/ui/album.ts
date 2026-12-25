// The album: every photo, newest first, under the day it was taken. The row of faces shows one pet's photos only.
import { byDay, listPhotos, type Shot } from '../core/photos';
import type { Store } from '../core/store';
import { dayWords, spaceWords } from '../core/words';
import { SPECIES, type Species } from '../pets/species';
import { h, icon } from './dom';
import { Pictures, print, TAPES } from './print';
export function albumPage(store: Store, go: { open: (list: Shot[], at: number) => void; play: () => void }): { el: HTMLElement; refresh: () => Promise<void> } {
  const el = h('div', { cls: 'leaf album', role: 'tabpanel', 'aria-label': '相簿' }); let who: Species | null = null, turn = 0, pictures = new Pictures();
  function empty(all: number): HTMLElement {
    return h('div', { cls: 'nothing' }, icon('photo', 44, 1.6), h('p', {}, all ? `還沒有${store.nameOf(who!)}的照片。帶牠上桌，按中間的相機` : '還沒有照片。帶牠上桌，按中間的相機'), h('button', { cls: 'act', type: 'button', onclick: go.play }, `帶${store.nameOf(store.active)}上桌`));
  }
  function draw(all: Shot[]): void {
    const list = who ? all.filter((s) => s.pet === who) : all, old = pictures, year = Number(store.today.slice(0, 4)); pictures = new Pictures(); let n = 0;
    const pick = (s: Species | null) => () => { who = s; const at = faces.scrollLeft; draw(all); el.querySelector('.faces')!.scrollLeft = at; }, face = (s: Species) => h('button', { cls: 'face', type: 'button', 'aria-pressed': String(who === s), 'aria-label': `只看${store.nameOf(s)}`, onclick: pick(s) }, h('img', { src: `./portraits/${s}.webp`, alt: '' }));
    const faces = h('div', { cls: 'faces' }, h('button', { cls: 'all', type: 'button', 'aria-pressed': String(!who), onclick: pick(null) }, '全部'), ...SPECIES.map(face));
    el.replaceChildren(h('header', {}, h('h1', {}, who ? `${store.nameOf(who)}的 ${list.length} 張照片` : `${list.length} 張照片`), all.length ? h('p', {}, spaceWords(all.reduce((b, s) => b + s.bytes, 0))) : null), all.length ? faces : '',
      ...byDay(list).map(([day, shots], i) => h('section', { cls: 'day' }, h('h2', { style: `--c:${TAPES[(i + 3) % 4]}` }, dayWords(day, year)), h('div', { cls: 'prints' }, ...shots.map((s) => { const at = n++; return print(s, at, pictures, () => go.open(list, at)); })))), list.length ? '' : empty(all.length)); old.clear();
  }
  return { el, async refresh() { const mine = ++turn; try { const all = await listPhotos(); if (mine === turn) draw(all); } catch (e) { console.warn(e); if (mine === turn) el.replaceChildren(h('div', { cls: 'nothing' }, icon('photo', 44, 1.6), h('p', {}, '這個瀏覽器不讓網頁存照片。改用 Chrome 的一般分頁就可以了'))); } } };
}
