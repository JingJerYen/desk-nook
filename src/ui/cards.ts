// Small paper cards that say one thing: a question with two answers, perhaps with a picture, or a line to write.
// Native dialogs, so the phone's back button closes them and focus stays inside.
import { h, stitch } from './dom';
function show(root: HTMLElement, label: string, form: HTMLFormElement, id?: string): HTMLDialogElement {
  const card = h('dialog', { cls: 'ask', id, 'aria-label': label }, stitch(), form); card.addEventListener('close', () => card.remove()); root.append(card); card.showModal(); return card;
}
/** Two answers; only the first one does anything. */
export function askCard(root: HTMLElement, q: { title: string; text: string; yes: string; no: string; picture?: string; fine?: string | null }, onYes: () => void): void {
  const form = h('form', { cls: q.picture && 'prize' }, q.picture ? h('img', { src: q.picture, alt: '', width: 216, height: 216 }) : null, h('h1', {}, q.title), h('p', {}, q.text), q.fine ? h('p', { cls: 'fine' }, q.fine) : null, h('div', { cls: 'choices' }, h('button', { type: 'submit' }, q.yes), h('button', { type: 'button', onclick: () => card.close() }, q.no))), card = show(root, q.title, form);
  card.addEventListener('click', (e) => { const r = card.getBoundingClientRect(); if (e.target === card && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) card.close(); }); // tapping beside the card means no
  form.addEventListener('submit', (e) => { e.preventDefault(); card.close(); onYes(); });
}
/** One line of text. `check` explains what is wrong with it, or gives null when it is fine. */
export function writeCard(root: HTMLElement, q: { id?: string; title: string; picture?: string; label: string; value: string; placeholder: string; note: string; ok: string; check: (text: string) => string | null }, onOk: (text: string) => void): void {
  const input = h('input', { type: 'text', 'aria-label': q.label, 'aria-describedby': 'ask-note', placeholder: q.placeholder, value: q.value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const note = h('p', { cls: 'fine', id: 'ask-note', role: 'status' }), ok = h('button', { type: 'submit' }, q.ok), form = h('form', {}, q.picture ? h('img', { src: q.picture, alt: '', width: 84, height: 84 }) : null, h('h1', {}, q.title), input, note, h('div', { cls: 'choices' }, ok, h('button', { type: 'button', onclick: () => card.close() }, '先不要')));
  const look = () => { const bad = q.check(input.value); note.textContent = bad ?? q.note; note.classList.toggle('bad', !!bad); ok.disabled = !!bad; }; input.addEventListener('input', look); look();
  form.addEventListener('submit', (e) => { e.preventDefault(); if (q.check(input.value)) return; const text = input.value; card.close(); onOk(text); });
  const card = show(root, q.title, form, q.id); input.focus(); input.select();
}
