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
