// Everything on screen while a pet is out on the desk, in AR or not.
import { INFO, type Species } from '../pets/species';
import type { Phase } from '../world/ar';
import { h, icon, stitch, type Icon } from './dom';
export type Tool = 'none' | 'ball' | 'brush';
export interface HudActions { home(): void; feed(): void; ball(): void; photo(): void; brush(): void; call(): void; size(): void; move(): void }

export class Hud {
  readonly el: HTMLElement; readonly touch = h('div', { cls: 'touch' });
  private coach = h('p', { cls: 'coach', role: 'status' }); private bubble = h('div', { cls: 'bubble', 'aria-hidden': 'true' }); private hint = h('p', { cls: 'hint' }); private say = h('p', { cls: 'toast', role: 'status' });
  private tray = h('div', { cls: 'tray', role: 'toolbar', 'aria-label': '和寵物互動' }); private home: HTMLElement; private homeText = h('span'); private size: HTMLElement; private move: HTMLElement; private sizeText = h('small');
  private ballBtn: HTMLElement; private brushBtn: HTMLElement; private tool = h('div', { cls: 'brush-tool', 'aria-hidden': 'true' }, icon('brush', 40, 2.2)); private sayTimer = 0; private words = '';

  constructor(a: HudActions) {
    const key = (name: Icon, text: string, on: () => void, big = false) => h('button', { cls: big ? 'key big' : 'key', type: 'button', onclick: on }, h('span', { cls: 'knob' }, stitch(), icon(name, big ? 32 : 25)), text);
    this.home = h('button', { cls: 'pill', type: 'button', onclick: a.home }, icon('back', 22, 2.4), this.homeText);
    this.size = h('button', { cls: 'round', type: 'button', 'aria-label': '調整大小', onclick: a.size }, icon('size', 20, 2.2), this.sizeText); this.move = h('button', { cls: 'round', type: 'button', 'aria-label': '換個位置放', onclick: a.move }, icon('move', 22, 2.2));
    this.ballBtn = key('play', '丟球', a.ball); this.brushBtn = key('brush', '梳毛', a.brush); this.tray.append(stitch(), key('feed', '餵食', a.feed), this.ballBtn, key('photo', '拍照', a.photo, true), this.brushBtn, key('call', '叫牠', a.call));
    this.el = h('section', { cls: 'hud', 'aria-label': '桌面' }, this.touch, h('div', { cls: 'top' }, this.home, h('span', { cls: 'grow' }), this.move, this.size), this.bubble, this.tool, this.coach, this.say, h('div', { cls: 'bottom' }, this.hint, this.tray));
  }
  show(species: Species, ar: boolean): void { const n = INFO[species].name; this.homeText.textContent = `帶${n}回家`; this.name = n; this.size.hidden = this.move.hidden = !ar; this.useTool('none'); }
  private name = '';
  phase(p: Phase): void { this.el.dataset.phase = p; this.coach.textContent = p === 'searching' ? '對準桌面，慢慢左右移動手機' : p === 'ready' ? `點一下，把${this.name}放在這裡` : ''; }
  useTool(t: Tool): void { for (const [b, k] of [[this.ballBtn, 'ball'], [this.brushBtn, 'brush']] as const) { b.setAttribute('aria-pressed', String(t === k)); b.classList.toggle('on', t === k); } this.hint.textContent = t === 'ball' ? '往上滑，把球丟出去' : t === 'brush' ? `在${this.name}身上來回滑` : ''; }
  sizeLabel(s: string): void { this.sizeText.textContent = s; }
  toast(text: string, mark?: HTMLElement): void { this.say.replaceChildren(...(mark ? [mark] : []), text); this.say.classList.add('on'); clearTimeout(this.sayTimer); this.sayTimer = window.setTimeout(() => this.say.classList.remove('on'), 2600); }
  /** Leaves the view clear so the player can take a system screenshot. */
  hideFor(ms: number): void { this.el.classList.add('clear'); setTimeout(() => this.el.classList.remove('clear'), ms); }
  wish(text: string | null, at: { x: number; y: number } | null): void {
    const on = !!text && !!at && at.x > 0 && at.x < innerWidth && at.y > 60 && at.y < innerHeight - 170; this.bubble.classList.toggle('on', on); if (!on) return;
    if (text !== this.words) { this.words = text!; this.bubble.replaceChildren(stitch(), text!); } const w = this.bubble.offsetWidth, x = Math.min(innerWidth - w - 14, Math.max(14, at!.x + 10)), y = Math.max(124, at!.y - 62); this.bubble.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  brushAt(x: number, y: number, down: boolean): void { this.tool.classList.toggle('on', down); if (down) this.tool.style.transform = `translate(${x - 32}px,${y - 32}px)`; }
}
