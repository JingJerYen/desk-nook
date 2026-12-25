// One day of the diary: its latest photo, the stickers earned by caring for the pets, and what happened in words.
import { listPhotos, type Shot } from '../core/photos';
import { diary, TASKS, type Store, type Task } from '../core/store';
import { INFO, type Species } from '../pets/species';
import { h, icon } from './dom';
import { Pictures, words } from './print';
/** The sticker a pet earns for its signature trick: its own face. */
export const starSticker = (s: Species): HTMLElement => h('span', { cls: 'sticker face' }, h('img', { src: `./portraits/${s}.webp`, alt: '' }));
export const STICKER: Record<Task, { icon: 'feed' | 'brush' | 'play'; col: string; tilt: number; todo: string }> = { feed: { icon: 'feed', col: '#FFD0BD', tilt: -4, todo: '餵一餐' }, brush: { icon: 'brush', col: '#A9D3EE', tilt: 3, todo: '梳梳毛' }, play: { icon: 'play', col: '#9CCB8B', tilt: -2, todo: '玩丟球' } };
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

export function dayPage(store: Store, go: { open: (list: Shot[], at: number) => void; play: () => void }): { el: HTMLElement; refresh: (day?: string) => void } {
  const el = h('div', { cls: 'leaf today', role: 'tabpanel', 'aria-label': '每日' }), pictures = new Pictures(); let shown = store.today, turn = 0;
  function refresh(day = shown): void {
    const days = store.days, at = Math.max(0, days.indexOf(day)); shown = days[at]; const today = shown === store.today, page = store.page(shown), [y, m, d] = shown.split('-').map(Number), lines = diary(page, store.nameOf), mine = ++turn;
    const photo = h('div', { cls: 'polaroid empty' }, icon('photo', 40, 1.6), h('span', {}, today ? '今天還沒拍照' : '這天沒有照片')), spot = h('div', { cls: 'spot' }, photo);
    const slots = TASKS.map((t) => { const s = STICKER[t], by = page.done[t], face = h('span', { cls: by ? 'sticker' : 'sticker todo', style: `--c:${s.col};--r:${s.tilt}deg` }, icon(s.icon, 38, 2.2)), text = by ? `${store.nameOf(by)}貼的` : s.todo; return today && !by ? h('button', { cls: 'slot', type: 'button', onclick: go.play }, face, text) : h('div', { cls: 'slot' }, face, text); });
    const flip = (to: number, name: 'back' | 'next', label: string) => h('button', { cls: 'flip', type: 'button', 'aria-label': label, disabled: !days[to], onclick: () => refresh(days[to]) }, icon(name, 24, 2.4));
    const stars = page.stars ?? [], me = store.active, next = today && !stars.includes(me) ? h('button', { cls: 'slot', type: 'button', onclick: go.play }, h('span', { cls: 'sticker todo' }, icon(INFO[me].trick.icon, 36, 2.2)), INFO[me].trick.name) : null;
    const show = stars.length || next ? [h('h2', {}, '招牌互動'), h('div', { cls: 'slots stars' }, ...stars.map((s) => h('div', { cls: 'slot' }, starSticker(s), INFO[s].trick.name)), next)] : [];
    el.replaceChildren(h('header', {}, flip(at - 1, 'back', '前一頁'), h('div', {}, h('p', {}, `${y} 年　星期${WEEK[new Date(y, m - 1, d).getDay()]}`), h('h1', {}, `${m} 月 ${d} 日`)), flip(at + 1, 'next', '後一頁')),
      spot, h('h2', {}, today ? '今天的貼紙' : '這天的貼紙'), h('div', { cls: 'slots' }, ...slots), ...show, h('div', { cls: 'diary' }, ...(lines.length ? lines : [today ? `今天還沒開始。${store.nameOf(store.active)}在等你。` : '這天很安靜。']).map((t) => h('p', {}, t))));
    void listPhotos(shown).catch(() => []).then((list: Shot[]) => {
      if (mine !== turn) return; pictures.clear(); const s = list[0]; if (!s?.small) return;
      spot.replaceChildren(h('button', { cls: 'polaroid', type: 'button', onclick: () => go.open(list, 0) }, h('img', { src: pictures.url(s.small), alt: '' }), words(s)), list.length > 1 ? h('p', { cls: 'more' }, `這天拍了 ${list.length} 張`) : '');
    });
  }
  return { el, refresh };
}
