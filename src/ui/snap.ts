// What you see right after taking a picture: the print, and whether it really made it into the diary.
import { asJpeg, sharePhoto, type Shot } from '../core/photos';
import { h, onBack } from './dom';
export function snapCard(root: HTMLElement, photo: Blob, o: { alt: string; name: string; share: boolean; kept: Promise<Shot> }): void {
  const url = URL.createObjectURL(photo), jpeg = asJpeg(photo), words = h('span', { role: 'status' }, '正在貼進手帳'), close = () => { forget(); card.remove(); URL.revokeObjectURL(url); }, forget = onBack(close);
  const card = h('div', { id: 'snap', role: 'dialog', 'aria-label': '剛拍的照片' }, h('div', { cls: 'polaroid' }, h('img', { src: url, alt: o.alt }), words), h('div', { cls: 'choices' }, h('button', { type: 'button', onclick: close }, '繼續玩'), o.share && h('button', { type: 'button', onclick: () => void jpeg.then((b) => sharePhoto(b, o.name)) }, '分享')));
  o.kept.then(() => { words.textContent = '貼進今天的手帳了'; }).catch((e) => { console.warn(e); words.textContent = o.share ? '手機沒空間了，沒貼進手帳。先按分享存起來' : '手機沒空間了，沒貼進手帳'; }); root.append(card);
}
