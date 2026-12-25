// The quiet screen for focus time: a big clock, one sentence, one way out. Keeps the phone awake while it shows.
import type { Focus } from '../core/store';
import { h } from './dom';
export const clock = (ms: number): string => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function focusView(quit: () => void): { el: HTMLElement; refresh(f: Focus | null, now: number, name: string): void } {
  const time = h('p', { cls: 'clock', role: 'timer' }), line = h('p', { cls: 'line' }), el = h('div', { cls: 'focus' }, time, line, h('button', { cls: 'quiet', type: 'button', onclick: quit }, '先到這裡')); let lock: WakeLockSentinel | null = null, asking = false;
  const awake = async (on: boolean) => { if (!on) { void lock?.release(); lock = null; return; } if (lock && !lock.released) return; if (asking || document.hidden) return; asking = true; try { lock = (await navigator.wakeLock?.request('screen')) ?? null; } catch { /* low battery or not supported: the timer runs on real time anyway */ } asking = false; };
  return { el, refresh(f, now, name) { el.hidden = !f; void awake(!!f); if (!f) return; time.textContent = clock(f.end - now); line.textContent = f.peeks ? `${name}醒來看了你 ${f.peeks} 次，又睡著了` : `${name}睡得很甜，把手機放下吧`; } };
}
