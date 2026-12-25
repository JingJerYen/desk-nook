// Everything on screen while a pet is out on the desk, in AR or not.
import { INFO, type Species } from '../pets/species';
import type { Phase } from '../world/ar';
import { h, icon, stitch, type Icon } from './dom';
export type Tool = 'none' | 'ball' | 'brush';
export interface HudActions { home(): void; feed(): void; ball(): void; photo(): void; brush(): void; call(): void; size(): void; move(): void; trick(): void; stopTrick(): void; furnish(): void }

export class Hud {
  readonly el: HTMLElement; readonly touch = h('div', { cls: 'touch' });
  private coach = h('p', { cls: 'coach', role: 'status' }); private bubble = h('div', { cls: 'bubble', 'aria-hidden': 'true' }); private hint = h('p', { cls: 'hint', role: 'status' }); readonly say = h('p', { cls: 'toast', role: 'status' });
  private tray = h('div', { cls: 'tray', role: 'toolbar', 'aria-label': '和寵物互動' }); private home: HTMLElement; private homeText = h('span'); private size: HTMLElement; private move: HTMLElement; private sizeText = h('small');
  private star: HTMLElement; private sofa: HTMLElement; private games = h('div', { cls: 'games' }); private stopText = h('span'); private starIcon = h('span'); private starText = h('span'); private stage3 = h('div', { cls: 'tray three', role: 'toolbar', 'aria-label': '招牌互動', hidden: true }); private extra = h('div', { cls: 'extra' }); private side = h('div', { cls: 'panel' }); private thread = h('div', { cls: 'thread', 'aria-hidden': 'true' }); private ring = h('div', { cls: 'ring', 'aria-hidden': 'true', hidden: true }, h('b', {}, '點這裡'));
  private ballBtn: HTMLElement; private brushBtn: HTMLElement; private tool = h('div', { cls: 'brush-tool', 'aria-hidden': 'true' }, icon('brush', 40, 2.2)); private sayTimer = 0; private news: (() => void)[] = []; private words = '';

  constructor(a: HudActions) {
    const key = (name: Icon, text: string, on: () => void, big = false) => h('button', { cls: big ? 'key big' : 'key', type: 'button', onclick: on }, h('span', { cls: 'knob' }, stitch(), icon(name, big ? 32 : 25)), text);
    this.home = h('button', { cls: 'pill', type: 'button', onclick: a.home }, icon('back', 22, 2.4), this.homeText);
    this.size = h('button', { cls: 'round', type: 'button', 'aria-label': '調整大小', onclick: a.size }, icon('size', 20, 2.2), this.sizeText); this.move = h('button', { cls: 'round', type: 'button', 'aria-label': '換個位置放', onclick: a.move }, icon('move', 22, 2.2));
    this.ballBtn = key('play', '丟球', a.ball); this.brushBtn = key('brush', '梳毛', a.brush); this.tray.append(stitch(), key('feed', '餵食', a.feed), this.ballBtn, key('photo', '拍照', a.photo, true), this.brushBtn, key('call', '叫牠', a.call));
    this.star = h('button', { cls: 'star', type: 'button', onclick: a.trick }, stitch(), this.starIcon, this.starText); this.sofa = h('button', { cls: 'star sofa', type: 'button', hidden: true, onclick: a.furnish }, stitch(), icon('sofa', 24, 2.2), '家具'); this.games.append(this.star, this.sofa); this.make = key; const stop = key('stop', '', a.stopTrick); stop.append(this.stopText); this.stage3.append(stitch(), stop, key('photo', '拍照', a.photo, true), this.extra);
    this.el = h('section', { cls: 'hud', 'aria-label': '桌面' }, this.touch, h('div', { cls: 'top' }, this.home, h('span', { cls: 'grow' }), this.move, this.size), this.bubble, this.tool, this.thread, this.ring, this.coach, h('div', { cls: 'bottom' }, this.side, this.hint, this.games, this.tray, this.stage3));
  }
  show(species: Species, n: string, ar: boolean, furnished: boolean): void { this.sofa.hidden = !furnished; this.homeText.textContent = `帶${n}回家`; this.name = n; this.starIcon.replaceChildren(icon(INFO[species].trick.icon, 24, 2.2)); this.starText.textContent = INFO[species].trick.name; this.size.hidden = this.move.hidden = !ar; this.useTool('none'); }
  private name = ''; /** A trick or the furniture has taken over the buttons. */ playing = false; private make: (name: Icon, text: string, on: () => void, big?: boolean) => HTMLElement;
  /** Swap the everyday buttons for the trick's three, and back. */
  play(on: boolean, name = this.name, stop = '結束'): void { this.playing = on; this.name = name; this.stopText.textContent = stop; this.tray.hidden = this.games.hidden = on; this.stage3.hidden = !on; this.size.classList.toggle('off', on); this.move.classList.toggle('off', on); this.panel(); this.trickKey(); this.clear(null); if (!on) this.setHint(''); }
  trickKey(k?: { icon: Icon; text: string; on: () => void }): void { this.extra.replaceChildren(...(k ? [this.make(k.icon, k.text, k.on)] : [])); }
  /** While pointing at a real thing only the helper panel shows, to keep the camera view open. */
  marking(on: boolean): void { this.el.classList.toggle('marking', on); }
  clear(what: 'panel' | 'all' | null): void { this.el.classList.toggle('no-panel', !!what); this.el.classList.toggle('no-tray', what === 'all'); }
  panel(...nodes: HTMLElement[]): void { this.side.replaceChildren(...nodes); }
  setHint(text: string): void { if (this.hint.textContent !== text) this.hint.textContent = text; }
  /** Shows where a finger should go, for things that move too fast to explain. */
  target(p: { x: number; y: number } | null): void { this.ring.hidden = !p; if (p) this.ring.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; }
  /** The line your finger is drawing around a mug or along the desk edge. */
  trace(p: { x: number; y: number }[]): void { this.thread.innerHTML = p.length < 2 ? '' : `<svg width="100%" height="100%"><polyline points="${p.map((q) => `${q.x.toFixed(0)},${q.y.toFixed(0)}`).join(' ')}" fill="none" stroke="#F2B632" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="13 11"/></svg>`; }
  phase(p: Phase): void { this.el.dataset.phase = p; this.coach.textContent = p === 'searching' ? '對準桌面，慢慢左右移動手機' : p === 'ready' ? `點一下，把${this.name}放在這裡` : ''; }
  useTool(t: Tool): void { for (const [b, k] of [[this.ballBtn, 'ball'], [this.brushBtn, 'brush']] as const) { b.setAttribute('aria-pressed', String(t === k)); b.classList.toggle('on', t === k); } if (this.playing) return; this.hint.textContent = t === 'ball' ? '往上滑，把球丟出去' : t === 'brush' ? `在${this.name}身上來回滑` : ''; }
  sizeLabel(s: string): void { this.sizeText.textContent = s; }
  /** Shows at once, whatever was there. */
  toast(text: string, mark?: HTMLElement): void { this.say.replaceChildren(...(mark ? [mark] : []), text); this.say.classList.add('on'); clearTimeout(this.sayTimer); this.sayTimer = window.setTimeout(() => { this.say.classList.remove('on'); const next = this.news.shift(); this.sayTimer = next ? window.setTimeout(next, 300) : 0; }, 2600); }
  /** Good news waits its turn, so two stickers earned at the same moment are both seen. */
  tell(text: string, mark: HTMLElement, onShow: () => void): void { const show = () => { this.toast(text, mark); onShow(); }; if (this.sayTimer) this.news.push(show); else show(); }
  /** Leaves the view clear so the player can take a system screenshot. */
  hideFor(ms: number): void { this.el.classList.add('clear'); setTimeout(() => this.el.classList.remove('clear'), ms); }
  wish(text: string | null, at: { x: number; y: number } | null): void {
    const on = !!text && !!at && at.x > 0 && at.x < innerWidth && at.y > 60 && at.y < innerHeight - 170; this.bubble.classList.toggle('on', on); if (!on) return;
    if (text !== this.words) { this.words = text!; this.bubble.replaceChildren(stitch(), text!); } const w = this.bubble.offsetWidth, x = Math.min(innerWidth - w - 14, Math.max(14, at!.x + 10)), y = Math.max(124, at!.y - 62); this.bubble.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  brushAt(x: number, y: number, down: boolean): void { this.tool.classList.toggle('on', down); if (down) this.tool.style.transform = `translate(${x - 32}px,${y - 32}px)`; }
}
