// How days, times, sizes and small numbers are said on screen. Plain functions, so they can be tested.
const WEEK = '日一二三四五六', FEW = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'];
/** 「12 月 25 日　星期五」, with the year in front once it is no longer this one. */
export function dayWords(day: string, thisYear: number): string { const [y, m, d] = day.split('-').map(Number); return `${y === thisYear ? '' : `${y} 年 `}${m} 月 ${d} 日　星期${WEEK[new Date(y, m - 1, d).getDay()]}`; }
/** 「下午 3 點 20 分」 */
export function clockWords(t: Date): string { const h = t.getHours(), m = t.getMinutes(), part = h < 5 ? '半夜' : h < 11 ? '早上' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上'; return `${part} ${h % 12 || 12} 點${m ? ` ${m} 分` : ''}`; }
/** 「用了 3.6 MB」 */
export const spaceWords = (bytes: number): string => (bytes < 5e4 ? '用不到 0.1 MB' : `用了 ${(bytes / 1e6).toFixed(bytes < 995e5 ? 1 : 0)} MB`);
/** Small counts read better as words: 「三顆」. */
export const few = (n: number): string => FEW[n] ?? ` ${n} `;
