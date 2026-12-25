// What both sides of the making screen share: pictures, stars, prices, and where missing wool comes from.
import type { Store } from '../core/store';
import { GOOD, type GoodId } from '../core/furniture';
import { givers, WOOL, type Wool } from '../core/pieces';
import { INFO } from '../pets/species';
import { h, icon, stitch } from './dom';
import { woolBall } from './wool';
/** One side of the drawer. The screen around it owns the heading, the wool counters and the card. */
export interface Side { readonly rack: HTMLElement; readonly picked: GoodId | null; title(): string; /** Draws the tiles again. */ tiles(): void; /** What the card says. */ detail(): HTMLElement[]; pick(id: GoodId | null): void }
export const stars = (n: number): HTMLElement => h('span', { cls: 'stars3', role: 'img', 'aria-label': `${n} 顆星` }, ...[1, 2, 3].map((k) => h('i', { cls: k <= n ? 'on' : '' }, icon('star', 18, 1.6))));
export const picture = (id: GoodId, size = 64): HTMLElement => h('img', { src: `./pieces/${id}.webp`, alt: '', width: size, height: size, draggable: 'false' });
export const about = (title: string, extra: Node | null, text: string): HTMLElement => h('div', { cls: 'about' }, h('h2', {}, title, extra), h('p', {}, text));
export const act = (text: string, on: () => void): HTMLElement => h('button', { cls: 'act', type: 'button', onclick: on }, stitch(), text);

/** What it takes, how much of that you have, and what the card says about it. */
export function price(store: Store, id: GoodId): { tag: HTMLElement; short: [Wool, number][]; missing: string } {
  const b = store.basket, cost = b.cost(id), short = cost.filter(([w, k]) => b.wool(w) < k).map(([w, k]) => [w, k - b.wool(w)] as [Wool, number]), many = cost.length > 3;
  const tag = many && !short.length ? h('span', { cls: 'price pile' }, ...cost.map(([w]) => woolBall(w, 22)), `各 ${cost[0][1]}`) // five colours under the button: one heap, since it takes as much of each
    : h('span', { cls: `price${many ? ' many' : ''}` }, ...cost.map(([w, k]) => h('span', { cls: b.wool(w) < k ? 'short' : '' }, woolBall(w, 22), short.length ? `${Math.min(b.wool(w), k)}/${k}` : `${k}`)));
  return { tag, short, missing: missing(store, short) };
}
/** Where the missing wool comes from. The price beside it already shows how much, so with two colours there is only room for who gives them. */
function missing(store: Store, short: [Wool, number][]): string {
  if (short.length > 2) return '紅字的還不夠，點上面的毛球看怎麼拿';
  const from = short.map(([w, n]) => { const all = givers(w), can = all.filter((s) => store.basket.leftToday(s) > 0); return { wool: WOOL[w].name, n, can, names: (can.length ? can : all).map((s) => store.nameOf(s)) }; }), [one] = from, open = from.filter((f) => f.can.length), gone = from.filter((f) => !f.can.length).map((f) => f.wool);
  if (from.length === 1) return `還差 ${one.n} 顆${one.wool}：${one.can.length ? `帶${one.names.join('或')}上桌梳毛、${one.can.length > 1 ? '玩招牌互動' : INFO[one.can[0]].trick.name}` : `${one.names.join('和')}今天的毛給完了，明天再來`}`;
  return open.length ? `${open.map((f) => `${f.wool}找${f.names.join('或')}`).join('，')}，上桌梳毛、玩招牌互動${gone.length ? `。${gone[0]}今天給完了` : ''}` : `${gone.join('和')}今天都給完了，明天再來`;
}
/** The card for something not made yet, and the small button to felt it once more for better stars. */
export function toMake(store: Store, id: GoodId, make: () => void): HTMLElement[] { const { tag, short, missing } = price(store, id), { name, note } = GOOD[id]; return short.length ? [about(name, tag, missing)] : [about(name, null, note), h('div', { cls: 'acts' }, act('開始戳', make), tag)]; }
export function again(store: Store, id: GoodId, make: () => void): HTMLElement | null { const { tag, short } = price(store, id); return store.basket.stars(id) < 3 && !short.length ? h('button', { cls: 'quiet', type: 'button', onclick: make }, '再戳一次', tag) : null; }

/** Which pet gives a colour and what is left for today. */
export function source(store: Store, w: Wool): HTMLElement {
  const from = givers(w), left = from.map((s) => { const { brush, trick } = store.basket.today(s), ways = [brush && `梳毛 ${brush}\u00a0顆`, trick && `${INFO[s].trick.name}最多 ${trick}\u00a0顆`].filter(Boolean).join('，'); return { name: store.nameOf(s), ways }; }), one = left[0];
  if (from.length === 1) return about(`${WOOL[w].name}毛球`, null, one.ways ? `${one.name}給的。今天帶牠上桌還能拿：${one.ways}` : `${one.name}今天的都給你了，明天再來`);
  return h('div', { cls: 'about both' }, h('h2', {}, `${WOOL[w].name}毛球`, h('small', {}, '今天還能拿')), ...left.map((g) => h('p', {}, h('b', {}, g.name), h('span', {}, g.ways || '都給你了，明天再來')))); // one line each, however long a name is
}
