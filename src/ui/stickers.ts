// The sticker page: a row of four for each pet. Tap one to see what it was for, or how to get it and a button that takes you there.
import { progress, STICKERS, type Sticker, type StickerId, type Way } from '../core/stickers';
import type { Store } from '../core/store';
import { dayWords } from '../core/words';
import { SPECIES, type Species } from '../pets/species';
import { askCard } from './cards';
import { h } from './dom';
import { TAPES } from './print';
/** Its picture, or only the outline while you do not have it. */
export const stickerSrc = (id: StickerId, got = true): string => `./stickers/${id}${got ? '' : '-gone'}.webp`;
const TILT = [-3, 2, -2, 3], TRICK: Record<Species, string> = { cat: '去推東西', dog: '去丟高球', koala: '現在就專心', capybara: '去泡澡', guinea: '去搓塑膠袋', bear: '去抱抱', duck: '去滑一下' }, WAY: Record<Way, (who: Species) => string> = { trick: (who) => TRICK[who], pet: () => '去摸摸牠', feed: () => '去餵牠' };

export function stickerPage(store: Store, root: HTMLElement, go: { earn: (who: Species, way: Way) => void; day: (day: string) => void }): { el: HTMLElement; refresh: () => void } {
  const el = h('div', { cls: 'leaf stickers', role: 'tabpanel', 'aria-label': '貼紙' });
  const look = (k: Sticker) => {
    const day = store.stickers[k.id], text = k.how(store.nameOf(k.who));
    if (day) askCard(root, { title: k.name, text, fine: `${dayWords(day, Number(store.today.slice(0, 4))).split('　')[0]}拿到`, picture: stickerSrc(k.id), yes: '看那天的手帳', no: '關掉' }, () => go.day(day));
    else askCard(root, { title: k.name, text, fine: progress(store.data.pages, k, store.today), picture: stickerSrc(k.id, false), yes: WAY[k.way](k.who), no: '等一下' }, () => go.earn(k.who, k.way));
  };
  return { el, refresh() {
    const have = store.stickers, n = STICKERS.filter((k) => have[k.id]).length, left = STICKERS.length - n;
    el.replaceChildren(h('header', {}, h('h1', {}, n ? `收集到 ${n} 張` : '還沒有貼紙'), h('p', {}, left ? `還有 ${left} 張` : '全部收齊了')), ...SPECIES.map((who, i) => h('section', { style: `--c:${TAPES[(i + 3) % 4]}` }, h('h2', {}, store.nameOf(who)), h('div', { cls: 'row' }, ...STICKERS.filter((k) => k.who === who).map((k, j) => h('button', { type: 'button', style: `--r:${TILT[(i + j + 1) % 4]}deg`, 'aria-label': have[k.id] ? k.name : `${k.name}，還沒拿到`, onclick: () => look(k) }, h('img', { src: stickerSrc(k.id, !!have[k.id]), alt: '', width: 82, height: 82, loading: 'lazy' })))))));
  } };
}
