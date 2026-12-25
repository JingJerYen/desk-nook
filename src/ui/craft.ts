// The dressing screen: your pet above, a drawer of patterns below. Tap one to try it on, make it, or put it on.
import type { Store } from '../core/store';
import { givers, PIECE, PIECES, WOOL, WOOLS, type PieceId, type Wool } from '../core/pieces';
import { INFO } from '../pets/species';
import { h, icon, stitch } from './dom';
import { woolBall } from './wool';
export const stars = (n: number): HTMLElement => h('span', { cls: 'stars3', role: 'img', 'aria-label': `${n} 顆星` }, ...[1, 2, 3].map((k) => h('i', { cls: k <= n ? 'on' : '' }, icon('star', 18, 1.6))));
const picture = (id: PieceId): HTMLElement => h('img', { src: `./pieces/${id}.webp`, alt: '', width: 64, height: 64, draggable: 'false' });
export function craftView(store: Store, go: { make: (id: PieceId) => void; look: (id: PieceId | null) => void }): { el: HTMLElement; refresh: () => void; pick: (id: PieceId | null) => void; readonly height: number } {
  const b = store.basket, title = h('h1'), wool = h('div', { cls: 'wools' }), rack = h('div', { cls: 'rack' }), card = h('div', { cls: 'card' }); let picked: PieceId | null = null, asked: Wool | null = null;
  const el = h('section', { cls: 'craft', 'aria-label': '配件' }, h('header', {}, title), h('div', { cls: 'grow' }), h('div', { cls: 'drawer' }, wool, rack, card)); // the drawer covers the lower part of the screen; the pet is framed above it
  const pick = (id: PieceId | null) => { picked = id; asked = null; go.look(id && b.isOpen(id) && !b.wears(id) ? id : null); refresh(); };
  /** Tells where the missing wool comes from, since nothing else on this screen does. */
  const missing = (list: [Wool, number][]): string => list.map(([w, n]) => { const all = givers(w), can = all.filter((s) => b.leftToday(s) > 0), names = (can.length ? can : all).map((s) => store.nameOf(s)); return `還差 ${n} 顆${WOOL[w].name}：${can.length ? `帶${names.join('或')}上桌梳毛、${can.length > 1 ? '玩招牌互動' : INFO[can[0]].trick.name}` : `${names.join('和')}今天的毛給完了，明天再來`}`; }).join('。');
  /** Tapping a colour says which pet gives it and what is left for today. */
  function source(w: Wool): HTMLElement {
    const from = givers(w), left = from.map((s) => { const { brush, trick } = b.today(s), ways = [brush && `梳毛 ${brush}\u00a0顆`, trick && `${INFO[s].trick.name}最多 ${trick}\u00a0顆`].filter(Boolean).join('，'); return { name: store.nameOf(s), ways }; }), one = left[0];
    if (from.length === 1) return h('div', { cls: 'about' }, h('h2', {}, `${WOOL[w].name}毛球`), h('p', {}, one.ways ? `${one.name}給的。今天帶牠上桌還能拿：${one.ways}` : `${one.name}今天的都給你了，明天再來`));
    return h('div', { cls: 'about both' }, h('h2', {}, `${WOOL[w].name}毛球`, h('small', {}, '今天還能拿')), ...left.map((g) => h('p', {}, h('b', {}, g.name), h('span', {}, g.ways || '都給你了，明天再來')))); // one line each, however long a name is
  }
  function detail(): HTMLElement[] {
    if (asked) return [source(asked)];
    if (!picked) return [h('p', { cls: 'tip' }, b.madeCount ? '點一件來戴，或試穿還沒做的' : WOOLS.some((w) => b.wool(w)) ? '點一個紙型試穿看看，再動手戳出來' : '點上面的毛球，看看要怎麼拿到')];
    const id = picked, p = PIECE[id], n = b.stars(id), cost = b.cost(id), short = cost.filter(([s, k]) => b.wool(s) < k).map(([s, k]) => [s, k - b.wool(s)] as [Wool, number]);
    if (!b.isOpen(id)) return [h('div', { cls: 'about' }, h('h2', {}, '還沒打開的紙型'), h('p', {}, `再做 ${p.after - b.madeCount} 件不同的配件就會打開`))];
    const price = h('span', { cls: 'price' }, ...cost.map(([s, k]) => h('span', { cls: b.wool(s) < k ? 'short' : '' }, woolBall(s, 22), n ? `${k}` : `${Math.min(b.wool(s), k)}/${k}`))), about = (text: string, extra: Node) => h('div', { cls: 'about' }, h('h2', {}, p.name, extra), h('p', {}, text));
    if (!n) return [about(short.length ? missing(short) : p.note, price), short.length ? h('span') : h('button', { cls: 'act', type: 'button', onclick: () => go.make(id) }, stitch(), '開始戳')];
    const again = n < 3 && !short.length ? h('button', { cls: 'quiet', type: 'button', onclick: () => go.make(id) }, '再戳一次', price) : null;
    return [about(p.note, stars(n)), h('div', { cls: 'acts' }, h('button', { cls: 'act', type: 'button', onclick: () => { b.toggle(id); pick(id); } }, stitch(), b.wears(id) ? '拿下來' : '戴上'), again)];
  }
  function refresh(): void {
    title.textContent = `幫${store.nameOf(store.active)}打扮`; wool.replaceChildren(...WOOLS.map((s) => h('button', { type: 'button', 'aria-pressed': String(s === asked), 'aria-label': `${WOOL[s].name}毛球 ${b.wool(s)} 顆，怎麼拿`, onclick: () => { const on = asked !== s; pick(null); asked = on ? s : null; refresh(); } }, woolBall(s, 30), String(b.wool(s)))));
    const at = rack.scrollLeft; rack.replaceChildren(...PIECES.map((id) => { const open = b.isOpen(id), n = b.stars(id); return h('button', { type: 'button', cls: `piece${open ? '' : ' shut'}${n ? ' made' : ''}${b.wears(id) ? ' worn' : ''}`, 'aria-pressed': String(id === picked), 'aria-label': open ? `${PIECE[id].name}${n ? `，${n} 顆星` : '，還沒做'}` : '還沒打開的紙型', onclick: () => pick(id === picked ? null : id) }, picture(id), n ? stars(n) : null, b.wears(id) ? h('b', {}, icon('check', 14, 3.4)) : null); })); rack.scrollLeft = at; card.replaceChildren(...detail());
  }
  return { el, refresh, pick, get height() { return (el.lastElementChild as HTMLElement).offsetHeight; } };
}
