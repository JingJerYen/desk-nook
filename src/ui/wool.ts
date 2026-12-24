// Balls of wool on screen: the little picture used everywhere, and the slip that says how much you were just given.
import { WOOL } from '../core/pieces';
import type { Species } from '../pets/species';
import { h } from './dom';
export function woolBall(s: Species, size = 34): HTMLElement { const { col, line } = WOOL[s]; return h('span', { cls: 'ball', html: `<svg width="${size}" height="${size}" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="32" fill="${col}"/><g fill="none" stroke="${line}" stroke-width="3.200" stroke-linecap="round" transform="translate(36 36)" opacity=".8"><path d="M-27 -10C-12 -26 12 -28 24 -18M-30 0C-14 -18 14 -20 29 -8M-29 10C-14 -8 12 -10 30 3"/><path d="M-20 22C-22 4 -10 -2 0 4M-10 28C-12 14 0 6 10 12M2 30C0 20 10 14 20 20"/></g></svg>` }); }
/** Slips wait their turn, and leave room for a sticker's message that comes at the same moment. */
export function woolSlip(onShow: () => void): { el: HTMLElement; add(s: Species, n: number): void } {
  const el = h('p', { cls: 'slip', role: 'status' }), line: [Species, number][] = []; let busy = false;
  const next = () => { const g = line.shift(); if (!g) { busy = false; return; } busy = true; el.replaceChildren(woolBall(g[0], 34), `${WOOL[g[0]].name}毛球 +${g[1]}`); el.classList.add('on'); onShow(); setTimeout(() => el.classList.remove('on'), 2300); setTimeout(next, 2600); };
  return { el, add(s, n) { line.push([s, n]); if (!busy) { busy = true; setTimeout(next, 650); } } };
}
