// What counts as a usable pet name: tidied text, and a limit on how wide it may be so it fits every screen. No graphics.
/** Counted in half characters: six Chinese characters, or twelve Latin letters. */
export const NAME_WIDTH = 12;
const letters = new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' });
/** Drops line breaks, invisible characters and direction marks, which would upset the sentences a name goes into. */
export const tidyName = (raw: string): string => raw.normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{Cc}\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/gu, '').trim();
/** An emoji made of several code points still counts as one character. */
export const nameWidth = (name: string): number => [...letters.segment(name)].reduce((n, { segment }) => n + (/^[\u0020-\u024F]/.test(segment) ? 1 : 2), 0);
export const nameFits = (raw: string): boolean => nameWidth(tidyName(raw)) <= NAME_WIDTH;
