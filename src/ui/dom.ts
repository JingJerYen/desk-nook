// Tiny DOM helpers, the icon set, and the yarn-ball gauge.
type Child = Node | string | null | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'html') e.innerHTML = v as string; else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : String(v)); }
  e.append(...kids.filter((c): c is Node | string => !!c)); return e;
}
const ICONS = {
  home: '<path d="M4 11.500 12 5l8 6.500V20H4z"/><path d="M9.500 20v-5h5v5"/>',
  journal: '<path d="M6 4h12a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6zM9.500 4v16M6 4v16M3.800 8H6M3.800 12H6M3.800 16H6M12.500 9h3.500M12.500 13h3.500"/>',
  friends: '<path d="M7.500 12.500c-2.500 0-4 1.700-4 4 0 2 1.500 3 3.200 3 2 0 3-1 5.300-1s3.300 1 5.300 1c1.700 0 3.200-1 3.200-3 0-2.300-1.500-4-4-4-1.500-3-3-3.500-4.500-3.500s-3 .500-4.500 3.500Z"/><circle cx="4.500" cy="9" r="1.600"/><circle cx="9" cy="5.500" r="1.700"/><circle cx="15" cy="5.500" r="1.700"/><circle cx="19.500" cy="9" r="1.600"/>',
  back: '<path d="M14.500 5.500 8 12l6.500 6.500"/>', next: '<path d="M9.500 5.500 16 12l-6.500 6.500"/>',
  size: '<path d="M4 14v6h6M20 10V4h-6M4 20l7-7M20 4l-7 7"/>', move: '<path d="M12 21c-4-4.500-6-7.500-6-11a6 6 0 0 1 12 0c0 3.500-2 6.500-6 11Z"/><circle cx="12" cy="10" r="2.200"/>',
  feed: '<path d="M3 11h18a9 9 0 0 1-5 7.600V20H8v-1.400A9 9 0 0 1 3 11Z"/><path d="M8 7.500c0-1.600 1.600-1.600 1.600-3.200M13.400 7.500c0-1.600 1.600-1.600 1.600-3.200"/>',
  play: '<circle cx="12" cy="12" r="8.500"/><path d="M5.200 7c3.600 2.200 10 2.200 13.600 0M5.200 17c3.600-2.200 10-2.200 13.600 0"/>',
  photo: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.600"/>',
  brush: '<path d="M4 9h16v4H4zM6 13v5M10 13v5M14 13v5M18 13v5M12 9V4"/>',
  call: '<path d="M4 10v4h4l6 4.500v-13L8 10H4ZM17.500 9a4.500 4.500 0 0 1 0 6M20 6.500a8 8 0 0 1 0 11"/>',
  push: '<path d="M3 18h13M16 18v3M4 14c0-3 2-4 5-4h3"/><path d="M12 7.500c1.500 0 2.500 1 2.500 2.500S13.500 12.500 12 12.500"/><path d="M18 5h3.500v5H18zM19.700 13v4M18 15.500l1.700 1.700 1.700-1.700"/>',
  leap: '<circle cx="12" cy="6" r="3"/><path d="M5 20c2-6 5-8 7-8s5 2 7 8M8 9.500 5.500 7M16 9.500 18.500 7"/>',
  clock: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.700 2M9.500 3h5"/>',
  bath: '<path d="M4 11h13v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM17 12.500h1.500a2.500 2.500 0 0 1 0 5H17M8 7.500c0-1.500 1.500-1.500 1.500-3M12.500 7.500c0-1.500 1.500-1.500 1.500-3"/>',
  hug: '<path d="M12 19.500C6.500 16 4.500 13 4.500 10.300 4.500 8 6.200 6.500 8.200 6.500c1.600 0 3 .900 3.800 2.400.800-1.500 2.200-2.400 3.800-2.400 2 0 3.700 1.500 3.700 3.800 0 2.700-2 5.700-7.500 9.200z"/><path d="M2 15c1.500 3 4 5 7 6M22 15c-1.500 3-4 5-7 6"/>',
  slide: '<ellipse cx="12" cy="17.500" rx="9" ry="3.500"/><ellipse cx="12" cy="17.500" rx="3.500" ry="1.200"/><path d="M3 4c2 4 5 6 8 7.500M11 7.500v4H7"/>',
  bag: '<path d="M6 9c-1.500 3-2 7-1.500 11h15C20 16 19.500 12 18 9l-1.500-5.500h-2L14 8h-4l-.500-4.500h-2zM9 12c-.500 2 .500 3 0 5M13 12c.600 1.500-.600 3 .300 5"/>',
  mic: '<path d="M12 3.500a2.700 2.700 0 0 1 2.700 2.700v5a2.700 2.700 0 0 1-5.400 0v-5A2.700 2.700 0 0 1 12 3.500ZM6.500 11a5.500 5.500 0 0 0 11 0M12 16.500V20M9 20h6"/>',
  yuzu: '<circle cx="12" cy="14" r="6.500"/><path d="M12 7.500V5M12 6c1.500-2.500 4-3 6-2-1 2-3 3-6 2Z"/>',
  craft: '<circle cx="10.500" cy="14" r="6.500"/><path d="M5 11c3.500 1 8 1 11 0M5.500 17.500c2.500-4 7-6.500 11-6M20.500 3.500 13 11.500"/><circle cx="20.500" cy="3.800" r="1.100"/>', star: '<path fill="currentColor" d="m12 3.500 2.600 5.300 5.900.900-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.900z"/>',
  music: '<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>', quiet: '<path d="M9 17.500V11M9 7V6l10-2v11.500M3.500 3.500l17 17"/><circle cx="6.500" cy="17.500" r="2.500"/>',
  pencil: '<path d="M5 19l1-4.500L16.500 4a1.800 1.800 0 0 1 2.600 0l.900.900a1.800 1.800 0 0 1 0 2.600L9.500 18zM14.500 6l3.500 3.500"/>',
  share: '<path d="M12 15V4M8 7.500 12 4l4 3.500M5 12v7.500h14V12"/>', save: '<path d="M12 4v11M8 11.500l4 3.500 4-3.500M5 19.500h14"/>', bin: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.500 10.500V16M13.500 10.500V16"/>',
  sofa: '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3.200 13a2 2 0 0 1 4 0v1.500h9.600V13a2 2 0 0 1 4 0v5H3.200zM6 18v2M18 18v2"/>', wall: '<path d="M12 3.500 8 7.500M12 3.500l4 4M4.500 7.500h15v12h-15z"/><path d="m7.500 16.500 3-3.500 2.500 2.500 1.500-1.500 2.500 2.500"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', stop: '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',
  sound: '<path d="M4 10v4h4l5 4.500v-13L8 10H4ZM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 10v4h4l5 4.500v-13L8 10H4ZM16.500 9.500l5 5M21.500 9.500l-5 5"/>',
} as const;
export type Icon = keyof typeof ICONS;
export function icon(name: Icon, size = 25, weight = 2): HTMLElement { return h('span', { cls: 'icon', html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>` }); }

/** A ball of yarn that shrinks as the need runs low. */
export function yarn(label: string, level: number, fill: string, line: string): HTMLElement {
  const r = 14 + (level / 100) * 18, cy = 70 - r, k = r / 32, word = level > 75 ? '很好' : level > 50 ? '還不錯' : level > 30 ? '有點少' : '很少';
  const svg = `<svg width="76" height="72" viewBox="0 0 76 72" role="img" aria-label="${label}，${word}"><path d="M${38 + r * 0.6} ${cy + r * 0.75}c6 6 12-4 ${70 - 38 - r * 0.6} 1" fill="none" stroke="${fill}" stroke-width="3.500" stroke-linecap="round"/><circle cx="38" cy="${cy}" r="${r}" fill="${fill}"/><g fill="none" stroke="${line}" stroke-width="2" stroke-linecap="round" transform="translate(38 ${cy}) scale(${k})"><path d="M-27 -10C-12 -26 12 -28 24 -18M-30 0C-14 -18 14 -20 29 -8M-29 10C-14 -8 12 -10 30 3"/><path d="M-20 22C-22 4 -10 -2 0 4M-10 28C-12 14 0 6 10 12M2 30C0 20 10 14 20 20"/></g></svg>`;
  return h('div', { cls: 'yarn', html: svg }, h('span', {}, label));
}
export const stitch = (): HTMLElement => h('span', { cls: 'stitch', 'aria-hidden': 'true' });
/** The phone's back button, or Escape, closes what is open. Returns a way to stop listening. */
export function onBack(close: () => void): () => void {
  const Watcher = (window as { CloseWatcher?: new () => EventTarget & { destroy(): void } }).CloseWatcher; if (Watcher) { const w = new Watcher(); w.addEventListener('close', close); return () => w.destroy(); }
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) close(); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key);
}
