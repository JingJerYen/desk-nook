// One photo, up close: its words, when it was taken, and what you can do with it. Swipe sideways for the next one.
import { asJpeg, dropPhoto, reword, savePhoto, sharePhoto, wholePhoto, type Shot } from '../core/photos';
import { nameWidth, tidyName } from '../core/names';
import type { Store } from '../core/store';
import { clockWords, dayWords } from '../core/words';
import { T } from '../tuning';
import { askCard, writeCard } from './cards';
import { h, icon, onBack, type Icon } from './dom';
import { framed, Pictures, words } from './print';
const SHAPE = 298 / 372;
export function photoPage(store: Store, root: HTMLElement, go: { share: boolean; say: (t: string) => void; closed: (changed: boolean) => void }): { el: HTMLElement; open: (list: Shot[], at: number, from: string) => void; close: () => void } {
  const el = h('div', { cls: 'photo', hidden: true, role: 'dialog', 'aria-label': '照片' }), pictures = new Pictures(); let list: Shot[] = [], at = 0, from = '相簿', changed = false, forget = () => {}, whole: Promise<Blob | null> = Promise.resolve(null), jpeg: Promise<Blob | null> = whole;
  const close = () => { if (el.hidden) return; el.hidden = true; forget(); pictures.clear(); el.replaceChildren(); go.closed(changed); };
  const act = (i: Icon, text: string, on: () => void, extra = '') => h('button', { cls: `deed ${extra}`, type: 'button', onclick: on }, h('span', {}, icon(i, 27, 2.1)), text);
  /** Shows the whole picture, as large as the screen allows. */
  function enlarge(src: string, alt: string): void { const big = h('dialog', { cls: 'whole', 'aria-label': alt }, h('img', { src, alt })); big.addEventListener('click', () => big.close()); big.addEventListener('close', () => big.remove()); root.append(big); big.showModal(); }
  async function hand(out: (b: Blob, name: string) => void | Promise<void>): Promise<void> { const s = list[at], b = await jpeg; if (b) await out(b, `desk-nook-${s.day}-${s.id % 86_400_000}`); else go.say('這張照片讀不出來'); }
  function draw(): void {
    const s = list[at], when = new Date(s.id), day = dayWords(s.day, Number(store.today.slice(0, 4))), text = words(s), img = h('img', { src: s.small ? pictures.url(s.small) : '', alt: text, style: `object-position:${s.small ? '50% 50%' : framed(s, SHAPE)}` });
    whole = wholePhoto(s.id).catch(() => null); jpeg = whole.then((b) => (b ? asJpeg(b) : null)).catch(() => null); // ready before you ask, because a share sheet only opens straight from a tap
    void whole.then((b) => { if (list[at] !== s || el.hidden || !b) return; const src = pictures.url(b), full = new Image(); full.src = src; void full.decode().catch(() => {}).then(() => { if (list[at] !== s) return; img.src = src; img.style.objectPosition = framed(s, SHAPE); view.disabled = false; view.onclick = () => enlarge(src, text); }); });
    const view = h('button', { cls: 'view', type: 'button', 'aria-label': '看整張照片', disabled: true }, img, icon('size', 20, 2.2)), change = (next: Shot) => { list[at] = next; changed = true; draw(); };
    const edit = () => writeCard(root, { title: '幫這張照片寫一句話', label: '照片的說明', value: s.say, placeholder: words({ ...s, say: '' }), note: `最多 ${T.CAPTION_MAX} 個字`, ok: '寫好了', check: (t) => (nameWidth(tidyName(t)) <= T.CAPTION_MAX * 2 ? null : `太長了，最多 ${T.CAPTION_MAX} 個字`) }, (t) => void reword(s, tidyName(t)).then(change).catch(() => go.say('沒有存成功，再試一次')));
    const hang = () => { const up = store.room.hung !== s.id; store.room.hang(up ? s.id : null); go.say(up ? '掛到小窩的牆上了' : '從牆上拿下來了'); draw(); };
    const drop = () => askCard(root, { title: '丟掉這張照片？', text: store.room.hung === s.id ? '丟掉就找不回來了，小窩牆上那張也會一起拿下來。' : '丟掉就找不回來了。', yes: '丟掉', no: '留著' }, () => void dropPhoto(s.id).then(() => { changed = true; if (store.room.hung === s.id) store.room.hang(null); list.splice(at, 1); if (!list.length) { close(); return; } at = Math.min(at, list.length - 1); draw(); }).catch(() => go.say('沒有丟成功，再試一次')));
    el.replaceChildren(h('header', {}, h('button', { cls: 'back', type: 'button', onclick: close }, icon('back', 24, 2.4), from), h('span', {}, `第 ${at + 1} 張，共 ${list.length} 張`)),
      h('div', { cls: 'sheet' }, h('i', { cls: 'strip' }), view, h('div', { cls: 'words' }, h('h1', {}, text), h('button', { cls: 'edit', type: 'button', 'aria-label': '改這句話', onclick: edit }, icon('pencil', 22, 2.1)))),
      h('p', { cls: 'when' }, s.dayOnly ? day : `${day.split('　')[0]}，${clockWords(when)}`),
      h('div', { cls: 'deeds' }, go.share && act('share', '分享', () => void hand(sharePhoto)), go.share && act('save', '存到手機', () => void hand((b, n) => { savePhoto(b, n); go.say('存到手機了，在「下載」裡'); })), act('wall', store.room.hung === s.id ? '拿下來' : '掛在牆上', hang, store.room.hung === s.id ? 'on' : ''), act('bin', '丟掉', drop, 'red')),
      h('p', { cls: 'note' }, '照片只放在這支手機裡，喜歡的記得存一份'));
  }
  const step = (by: number) => { if (!list[at + by]) return; at += by; el.scrollTop = 0; draw(); }; let x0 = 0, y0 = 0, swiped = false;
  el.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; swiped = false; }); el.addEventListener('pointerup', (e) => { const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy)) { swiped = true; step(dx < 0 ? 1 : -1); } });
  el.addEventListener('click', (e) => { if (swiped) { swiped = false; e.stopPropagation(); } }, true); // the end of a swipe is not a tap
  addEventListener('keydown', (e) => { if (el.hidden || document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  return { el, close, open(l, i, name) { list = [...l]; at = i; from = name; changed = false; el.hidden = false; el.scrollTop = 0; draw(); forget(); forget = onBack(close); } };
}
