// Home: the active pet on its rug, how it is doing, and the way out onto the desk.
import type { Store } from '../core/store';
import { INFO } from '../pets/species';
import { h, stitch, yarn } from './dom';
export function nookView(store: Store, go: { ar: () => void; desk: () => void; debug: () => void }): { el: HTMLElement; refresh: (arReady: boolean) => void } {
  const name = h('h1'), sub = h('p'), needs = h('div', { cls: 'needs' }), main = h('button', { cls: 'cta', type: 'button' }, stitch(), '放到桌上'), alt = h('button', { cls: 'quiet', type: 'button', onclick: go.desk }, '不開相機玩');
  let ready = false, hold = 0; main.addEventListener('click', () => (ready ? go.ar() : go.desk()));
  const head = h('header', { cls: 'who' }, name, sub); head.addEventListener('pointerdown', () => { hold = window.setTimeout(go.debug, 900); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) head.addEventListener(e, () => clearTimeout(hold));
  const el = h('section', { cls: 'nook', 'aria-label': '小窩' }, head, h('div', { cls: 'grow' }), needs, h('div', { cls: 'leave' }, main, alt));
  return {
    el, refresh(arReady) {
      ready = arReady; const i = INFO[store.active], p = store.pet; name.textContent = i.name; sub.textContent = `${i.kind}，一起住的第 ${store.daysTogether} 天`;
      needs.replaceChildren(yarn('飽足', p.full, '#E39A2E', '#8F5200'), yarn('乾淨', p.clean, '#6E93C9', '#2E4C7E'), yarn('精神', p.pep, '#5C9A78', '#1F5238'), yarn('親密', p.bond, '#E58B84', '#8C3B3B')); alt.hidden = !ready;
    },
  };
}
