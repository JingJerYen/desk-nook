// On screen while felting: how firm it is, the stars still within reach, one line of advice, and the result.
import { GOOD, isFurniture, type GoodId } from '../core/furniture';
import { PIECE, type PieceId, type Stars } from '../core/pieces';
import { stars } from './goods';
import { h, icon } from './dom';
export function feltingView(go: { quit: () => void; keep: () => void; wear: () => void }): { el: HTMLElement; open(id: GoodId): void; hint(t: string): void; tick(firm: number, now: Stars): void; done(id: GoodId, s: Stars, opened: PieceId[], worn: boolean): void } {
  const name = h('span'), bar = h('i'), left = h('span', { cls: 'reach' }), line = h('p', { cls: 'hint', role: 'status' }), end = h('div', { cls: 'result', hidden: true }), top = h('div', { cls: 'top' }, h('button', { cls: 'pill', type: 'button', onclick: go.quit }, icon('stop', 18, 2.6), '不做了'), h('span', { cls: 'grow' }), left);
  const firm = h('div', { cls: 'firm', role: 'progressbar', 'aria-label': '戳緊了多少' }, name, h('span', { cls: 'thread-bar' }, bar)), el = h('section', { cls: 'felting', hidden: true, 'aria-label': '戳羊毛氈' }, top, firm, h('div', { cls: 'low' }, line, end)); let shown = 0;
  return {
    el, hint(t) { line.textContent = t; },
    open(id) { shown = 0; el.hidden = false; end.hidden = true; top.hidden = firm.hidden = false; name.textContent = GOOD[id].name; bar.style.width = '0'; this.tick(0, 3); },
    tick(f, now) { bar.style.width = `${Math.round(f * 100)}%`; if (now !== shown) { shown = now; left.replaceChildren(stars(now)); } },
    done(id, s, opened, worn) {
      top.hidden = firm.hidden = true; end.hidden = false; const word = ['', '毛毛的，很有手工感', '戳得不錯，蠻漂亮的', '又圓又緊，完美'][s];
      end.replaceChildren(h('h1', {}, `${GOOD[id].name}做好了`), h('div', { cls: 'big' }, stars(s)), h('p', {}, word), h('p', { cls: 'news', hidden: !opened.length }, `新紙型打開了：${opened.map((p) => PIECE[p].name).join('、')}`), h('div', { cls: 'choices' }, h('button', { type: 'button', onclick: worn ? go.keep : go.wear }, isFurniture(id) ? (worn ? '回去看看' : '擺進小窩') : worn ? '看看牠' : '幫牠戴上'), worn ? null : h('button', { type: 'button', onclick: go.keep }, '先收好')));
    },
  };
}
