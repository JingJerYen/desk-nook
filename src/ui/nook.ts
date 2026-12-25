// Home: the active pet on its rug, how it is doing, and the way out onto the desk.
import type { Store } from '../core/store';
import { isTrial } from '../core/trial';
import { INFO, type Species } from '../pets/species';
import { h, icon, stitch, yarn } from './dom';
import { focusView } from './focus';
import { isLong, pencil } from './naming';
export function nookView(store: Store, go: { ar: () => void; desk: () => void; debug: () => void; quitFocus: () => void; mute: () => void; music: () => void; rename: (s: Species) => void }): { el: HTMLElement; refresh: (arReady: boolean) => void; tick: () => void; hint: (text: string) => void } {
  const name = h('h1'), sub = h('p'), needs = h('div', { cls: 'needs' }), main = h('button', { cls: 'cta', type: 'button' }, stitch(), '放到桌上'), alt = h('button', { cls: 'quiet', type: 'button', onclick: go.desk }, '不開相機玩');
  let ready = false, hold = 0, line = ''; main.addEventListener('click', () => (ready ? go.ar() : go.desk()));
  const head = h('header', { cls: 'who' }, name, sub); head.addEventListener('pointerdown', () => { hold = window.setTimeout(go.debug, 900); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) head.addEventListener(e, () => clearTimeout(hold));
  const leave = h('div', { cls: 'leave' }, main, alt), focus = focusView(go.quitFocus), turn = h('p', { cls: 'turn', role: 'status' }), mute = h('button', { cls: 'mute', type: 'button', onclick: go.mute }), music = h('button', { cls: 'mute left', type: 'button', onclick: go.music });
  const tick = () => { const f = store.active === 'koala' ? store.focus : null; focus.refresh(f, Date.now(), store.nameOf('koala')); needs.hidden = leave.hidden = !!f; const text = f ? '' : line || (!store.turned ? '左右滑，看看牠的背面' : store.room.any && !store.room.known ? '點一下家具，牠會過去玩' : ''); turn.hidden = !text; if (text && turn.textContent !== text) turn.textContent = text; };
  const el = h('section', { cls: 'nook', 'aria-label': '小窩' }, head, music, mute, h('div', { cls: 'grow' }), turn, needs, leave, focus.el);
  return {
    el, tick, hint(text) { line = text; tick(); }, refresh(arReady) {
      tick(); mute.replaceChildren(icon(store.sound ? 'sound' : 'mute', 24, 2.2)); mute.setAttribute('aria-label', store.sound ? '關掉音效' : '打開音效'); music.replaceChildren(icon(store.music ? 'music' : 'quiet', 24, 2.2)); music.setAttribute('aria-label', store.music ? '關掉音樂' : '打開音樂');
      ready = arReady; const i = INFO[store.active], p = store.pet; const called = store.nameOf(store.active), now = store.active + called; if (name.dataset.now !== now) { name.dataset.now = now; name.classList.toggle('long', isLong(called)); name.replaceChildren(pencil(store, store.active, go.rename, called)); } sub.textContent = isTrial ? '試玩中，這裡玩的不會存檔' : `${i.kind}，一起住的第 ${store.daysTogether} 天`;
      needs.replaceChildren(yarn('飽足', p.full, '#E39A2E', '#8F5200'), yarn('乾淨', p.clean, '#6E93C9', '#2E4C7E'), yarn('精神', p.pep, '#5C9A78', '#1F5238'), yarn('親密', p.bond, '#E58B84', '#8C3B3B')); alt.hidden = !ready;
    },
  };
}
