// The line under a photo, written from what the pet was doing at that moment. You can always write your own instead.
import type { Mood } from '../pets/brain';
import { INFO, type Species } from '../pets/species';
import type { Outfit } from './basket';
import { PIECE, type PieceId, type Slot } from './pieces';
import { MELT_LINE } from './store';
export interface Moment { /** What a trick, or the thing it is using, says it is doing. */ doing?: string | null; mood: Mood; /** Rolled over from petting. */ cozy: boolean; outfit: Outfit }
const MOODS: Partial<Record<Mood, string>> = { sleep: '睡著了', chase: '去追球', carry: '把球帶回來', greet: '跑過來找你', happy: '開心到跳起來', toBowl: '去吃飯' };
const VERB: Record<Slot, string> = { head: '戴著', face: '戴著', neck: '圍著', back: '背著' }, ODD: Partial<Record<PieceId, string>> = { egg: '頂著', bell: '戴著' };
const wearing = (o: Outfit): string | null => { for (const slot of ['head', 'face', 'back', 'neck'] as const) { const id = o[slot]; if (id) return (ODD[id] ?? VERB[slot]) + PIECE[id].name; } return null; };
export function caption(name: string, s: Species, now: Moment): string {
  return name + (now.doing ?? (now.cozy ? MELT_LINE[s] : now.mood === 'eat' ? `在吃${INFO[s].food}` : MOODS[now.mood] ?? wearing(now.outfit) ?? '在桌上'));
}
