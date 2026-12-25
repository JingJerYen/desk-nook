// A photo as a paper print: the picture, a strip of tape, and the words under it. Used by the album and the day's page.
import type { Shot } from '../core/photos';
import { h } from './dom';
export const TAPES = ['#FFCB45', '#9CCB8B', '#F3A3A6', '#A9D3EE'], TILTS = [-1.6, 1.4, 1.5, -1.3];
/** Old photos came without words. */
export const words = (s: Shot): string => s.say || '這天的照片';
/** Pictures shown from memory hold on to it until they are let go. */
export class Pictures { private urls: string[] = []; url(b: Blob): string { const u = URL.createObjectURL(b); this.urls.push(u); return u; } clear(): void { for (const u of this.urls) URL.revokeObjectURL(u); this.urls = []; } }
export function print(s: Shot, i: number, from: Pictures, open: () => void): HTMLElement {
  const tilt = TILTS[i % 4]; return h('button', { cls: 'print', type: 'button', style: `--r:${tilt}deg;--tape:${TAPES[i % 4]}`, onclick: open }, h('i', { cls: 'strip' }), s.small ? h('img', { src: from.url(s.small), alt: '', loading: 'lazy', decoding: 'async' }) : h('span', { cls: 'blank' }), words(s));
}
/** Where to put a picture behind a frame of this shape so that the pet shows, as CSS wants it. */
export function framed(s: Shot, shape: number): string {
  const a = s.w / s.h, at = (all: number, focus: number) => (all > 1.001 ? Math.min(1, Math.max(0, (focus * all - 0.5) / (all - 1))) : 0.5) * 100; if (!a) return '50% 50%'; return `${at(a / shape, s.focus[0]).toFixed(1)}% ${at(shape / a, s.focus[1]).toFixed(1)}%`;
}
