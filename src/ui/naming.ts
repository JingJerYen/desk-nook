// Naming a pet: the pencil next to its name, and the card it opens.
import type { Store } from '../core/store';
import { nameFits, nameWidth } from '../core/names';
import { INFO, type Species } from '../pets/species';
import { writeCard } from './cards';
import { h, icon } from './dom';
/** A pencil that opens the card. The text, if any, goes in front of it. */
export const pencil = (store: Store, s: Species, open: (s: Species) => void, text = ''): HTMLElement => h('button', { cls: 'rename', type: 'button', 'aria-label': `${store.nameOf(s)}，改名字`, onclick: () => open(s) }, text && h('span', {}, text), icon('pencil', 22, 2.2));
/** Long names are set smaller where the letters are big. */
export const isLong = (name: string): boolean => nameWidth(name) > 8;
export function openNaming(root: HTMLElement, store: Store, s: Species, named: (s: Species) => void): void {
  const first = INFO[s].defaultName, before = store.nameOf(s);
  writeCard(root, { id: 'naming', title: `幫這隻${INFO[s].kind}取名字`, picture: `./portraits/${s}.webp`, label: '名字', value: before, placeholder: first, note: `留空就叫回「${first}」`, ok: '就叫這個', check: (t) => (nameFits(t) ? null : '太長了，最多 6 個字（英文 12 個）') }, (t) => { store.rename(s, t); if (store.nameOf(s) !== before) named(s); });
}
