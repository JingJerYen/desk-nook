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
  const b = store.basket, cost = b.cost(id), again = b.stars(id) > 0, short = cost.filter(([w, k]) => b.wool(w) < k).map(([w, k]) => [w, k - b.wool(w)] as [Wool, number]);
  const many = cost.length > 3, tag = many && !short.length ? h('span', { cls: 'price pile' }, ...cost.map(([w]) => woolBall(w, 22)), `各 ${cost[0][1]}`) // five colours beside the button: one heap, since it takes as much of each
    : h('span', { cls: `price${many ? ' many' : ''}` }, ...cost.map(([w, k]) => h('span', { cls: b.wool(w) < k ? 'short' : '' }, woolBall(w, 22), again ? `${k}` : `${Math.min(b.wool(w), k)}/${k}`)));
  // tells where the missing wool comes from, since nothing else on this screen does; more than two colours only by name, or it would not fit
  const missing = short.length > 2 ? `還差${short.map(([w, n]) => ` ${n} 顆${WOOL[w].name}`).join('、')}` : short.map(([w, n]) => { const all = givers(w), can = all.filter((s) => b.leftToday(s) > 0), names = (can.length ? can : all).map((s) => store.nameOf(s)); return `還差 ${n} 顆${WOOL[w].name}：${can.length ? `帶${names.join('或')}上桌梳毛、${can.length > 1 ? '玩招牌互動' : INFO[can[0]].trick.name}` : `${names.join('和')}今天的毛給完了，明天再來`}`; }).join('。');
  return { tag, short, missing };
}
/** The card for something not made yet, and the small button to felt it once more for better stars. */
export function toMake(store: Store, id: GoodId, make: () => void): HTMLElement[] { const { tag, short, missing } = price(store, id); return [about(GOOD[id].name, tag, short.length ? missing : GOOD[id].note), short.length ? h('span') : act('開始戳', make)]; }
export function again(store: Store, id: GoodId, make: () => void): HTMLElement | null { const { tag, short } = price(store, id); return store.basket.stars(id) < 3 && !short.length ? h('button', { cls: 'quiet', type: 'button', onclick: make }, '再戳一次', tag) : null; }

/** Which pet gives a colour and what is left for today. */
export function source(store: Store, w: Wool): HTMLElement {
  const from = givers(w), left = from.map((s) => { const { brush, trick } = store.basket.today(s), ways = [brush && `梳毛 ${brush}\u00a0顆`, trick && `${INFO[s].trick.name}最多 ${trick}\u00a0顆`].filter(Boolean).join('，'); return { name: store.nameOf(s), ways }; }), one = left[0];
  if (from.length === 1) return about(`${WOOL[w].name}毛球`, null, one.ways ? `${one.name}給的。今天帶牠上桌還能拿：${one.ways}` : `${one.name}今天的都給你了，明天再來`);
  return h('div', { cls: 'about both' }, h('h2', {}, `${WOOL[w].name}毛球`, h('small', {}, '今天還能拿')), ...left.map((g) => h('p', {}, h('b', {}, g.name), h('span', {}, g.ways || '都給你了，明天再來')))); // one line each, however long a name is
}
