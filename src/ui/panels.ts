// Small helper panels a trick may put above the buttons: choices, mug size sliders, the plastic bag.
import { FURNISHING, type FurnitureId } from '../core/furniture';
import type { Cup } from '../world/marker';
import { T } from '../tuning';
import { h, icon } from './dom';
import { picture } from './goods';
export const choices = (list: { text: string; on: () => void }[]): HTMLElement => h('div', { cls: 'chips' }, ...list.map((c) => h('button', { type: 'button', cls: 'chip', onclick: c.on }, c.text)));
/** The furniture you have made, to bring one piece to the desk. */
export const drawer = (list: FurnitureId[], on: (id: FurnitureId) => void): HTMLElement => h('div', { cls: 'pictures' }, ...list.map((id) => h('button', { type: 'button', 'data-good': id, onclick: () => on(id) }, picture(id, 60), FURNISHING[id].name)));
/** `unit` is how many metres one stage unit is, so the limits stay real mug sizes. */
export function cupPanel(c: Cup, unit: number, fit: (r: number, h: number) => void, quit: () => void, again: () => void, ok: () => void): HTMLElement {
  const bar = (label: string, min: number, max: number, value: number) => { const i = h('input', { type: 'range', min: Math.round(min * 1000), max: Math.round(max * 1000), value: Math.round(value * 1000), 'aria-label': label }); i.addEventListener('input', () => fit(+w.value / 1000 / 2 / unit, +t.value / 1000 / unit)); return i; };
  const w = bar('杯子寬度', T.CUP_MIN_M, T.CUP_MAX_M, c.r * 2 * unit), t = bar('杯子高度', T.CUP_MIN_M * 0.5, T.CUP_MAX_M * 1.4, c.h * unit);
  return h('div', { cls: 'fit' }, h('label', {}, '寬', w), h('label', {}, '高', t), h('div', { cls: 'chips' }, h('button', { type: 'button', cls: 'chip', onclick: quit }, '取消'), h('button', { type: 'button', cls: 'chip', onclick: again }, '重畫'), h('button', { type: 'button', cls: 'chip go', onclick: ok }, icon('check', 20, 2.6), '就是這裡')));
}
/** A crinkly bag to rub. Reports distance in screen widths. */
export function bag(rub: (distance: number) => void): HTMLElement {
  const el = h('div', { cls: 'bag', role: 'button', tabindex: '0', 'aria-label': '塑膠袋，來回搓', html: `<svg viewBox="0 0 150 140" width="150" height="140" aria-hidden="true"><path d="M34 44C22 70 16 104 24 126c26 9 78 9 102 0 8-24 2-56-10-82L104 6c-6-3-12-2-14 3l-4 30H64L60 9c-2-5-8-6-14-3Z" fill="#fff" fill-opacity=".78" stroke="#8fb3c4" stroke-width="2.500" stroke-linejoin="round"/><path d="M34 44c26 9 56 9 82 0M46 56c-4 16 2 26-4 44M66 54c4 20-6 30 2 60M88 54c-6 14 6 30-2 48M106 52c6 18-4 34 4 62M52 84c14-6 26 4 44-4M40 112c18-8 40 6 66-4" fill="none" stroke="#8fb3c4" stroke-width="2" stroke-linecap="round"/><path d="M64 70c10-8 22-6 28 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>` }), art = el.firstElementChild as SVGElement; let last: { x: number; y: number } | null = null, n = 0;
  const crumple = (d: number) => { rub(d / innerWidth); n++; art.style.transform = `rotate(${Math.sin(n * 1.7) * 7}deg) scale(${1 + Math.sin(n * 2.3) * 0.07},${1 - Math.sin(n * 2.3) * 0.08})`; };
  el.addEventListener('pointerdown', (e) => { last = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch { /* fine without */ } crumple(20); });
  el.addEventListener('pointermove', (e) => { if (!last) return; const d = Math.hypot(e.clientX - last.x, e.clientY - last.y); if (d < 5) return; last = { x: e.clientX, y: e.clientY }; crumple(d); });
  for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { last = null; art.style.transform = ''; }); el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') crumple(40); }); return el;
}
