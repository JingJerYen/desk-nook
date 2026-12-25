// The card for naming a pet. A native dialog, so the phone's back button closes it and focus stays inside.
import type { Store } from '../core/store';
import { nameFits, nameWidth } from '../core/names';
import { INFO, type Species } from '../pets/species';
import { h, icon, stitch } from './dom';
/** A pencil that opens the card. The text, if any, goes in front of it. */
export const pencil = (store: Store, s: Species, open: (s: Species) => void, text = ''): HTMLElement => h('button', { cls: 'rename', type: 'button', 'aria-label': `${store.nameOf(s)}，改名字`, onclick: () => open(s) }, text && h('span', {}, text), icon('pencil', 22, 2.2));
/** Long names are set smaller where the letters are big. */
export const isLong = (name: string): boolean => nameWidth(name) > 8;
export function openNaming(root: HTMLElement, store: Store, s: Species, named: (s: Species) => void): void {
  const first = INFO[s].defaultName, input = h('input', { type: 'text', 'aria-label': '名字', 'aria-describedby': 'name-note', placeholder: first, value: store.nameOf(s), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const note = h('p', { id: 'name-note', role: 'status' }), ok = h('button', { type: 'submit' }, '就叫這個'), form = h('form', {}, h('img', { src: `./portraits/${s}.webp`, alt: '', width: 84, height: 84 }), h('h1', {}, `幫這隻${INFO[s].kind}取名字`), input, note, h('div', { cls: 'choices' }, ok, h('button', { type: 'button', onclick: () => card.close() }, '先不要')));
  const card = h('dialog', { id: 'naming', 'aria-label': '取名字' }, stitch(), form), check = () => { const fits = nameFits(input.value); note.textContent = fits ? `留空就叫回「${first}」` : '太長了，最多 6 個字（英文 12 個）'; note.classList.toggle('bad', !fits); ok.disabled = !fits; };
  input.addEventListener('input', check); check(); card.addEventListener('close', () => card.remove());
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!nameFits(input.value)) return; const before = store.nameOf(s); store.rename(s, input.value); card.close(); if (store.nameOf(s) !== before) named(s); });
  root.append(card); card.showModal(); input.focus(); input.select();
}
