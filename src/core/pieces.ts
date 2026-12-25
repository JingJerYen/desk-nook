// The things you can felt for the pets: what each needs, and what opens it. Plain data, no graphics.
import { SPECIES, type Species } from '../pets/species';
/** The five colours of wool, called after the first pet that gave each, because that is how old saves know them. */
export const WOOLS = ['cat', 'dog', 'koala', 'capybara', 'guinea'] as const;
export type Wool = (typeof WOOLS)[number];
/** Whose brush gives what. Later pets share a colour, so nothing new has to be collected for them. */
export const WOOL_OF: Record<Species, Wool> = { cat: 'cat', dog: 'dog', koala: 'koala', capybara: 'capybara', guinea: 'guinea', bear: 'cat', duck: 'capybara' };
export const givers = (w: Wool): Species[] => SPECIES.filter((s) => WOOL_OF[s] === w);
/** A piece in two colours means time with at least two pets. */
export const WOOL: Record<Wool, { name: string; col: string; line: string }> = {
  cat: { name: '蘋果紅', col: '#E2594E', line: '#8A2720' }, dog: { name: '天空藍', col: '#6FA8DC', line: '#2B5B8C' }, koala: { name: '尤加綠', col: '#7DB58B', line: '#2F6641' },
  capybara: { name: '柚子黃', col: '#F7C43A', line: '#94680A' }, guinea: { name: '蜜桃粉', col: '#F3A3A6', line: '#A0464F' },
};
export type Slot = 'head' | 'face' | 'neck' | 'back';
export const PIECES = ['scarf', 'bow', 'egg', 'beanie', 'bell', 'daisy', 'glasses', 'bandana', 'beret', 'frog', 'wings', 'strawberry'] as const;
export type PieceId = (typeof PIECES)[number];
/** `after` is how many different pieces must be finished before the pattern opens. `hard` runs from 0 to 1. */
export interface Piece { name: string; slot: Slot; needs: Partial<Record<Wool, number>>; after: number; hard: number; note: string }
export const PIECE: Record<PieceId, Piece> = {
  scarf: { name: '小圍巾', slot: 'neck', needs: { cat: 3 }, after: 0, hard: 0, note: '第一件作品，從這條開始最好' },
  bow: { name: '蝴蝶結', slot: 'head', needs: { guinea: 3 }, after: 0, hard: 0.1, note: '別在耳朵旁邊' },
  egg: { name: '荷包蛋', slot: 'head', needs: { capybara: 3 }, after: 0, hard: 0.15, note: '頂在頭上，還是溫的' },
  beanie: { name: '毛球帽', slot: 'head', needs: { cat: 3, dog: 3 }, after: 2, hard: 0.3, note: '帽頂的毛球會晃' },
  bell: { name: '鈴鐺項圈', slot: 'neck', needs: { dog: 3, capybara: 2 }, after: 2, hard: 0.35, note: '走一步響一聲的樣子' },
  daisy: { name: '小花圈', slot: 'head', needs: { koala: 4, capybara: 2 }, after: 2, hard: 0.4, note: '五朵小雛菊' },
  glasses: { name: '圓眼鏡', slot: 'face', needs: { cat: 3, koala: 2 }, after: 4, hard: 0.5, note: '看起來很會念書' },
  bandana: { name: '點點領巾', slot: 'neck', needs: { guinea: 4, dog: 2 }, after: 4, hard: 0.55, note: '準備去野餐' },
  beret: { name: '貝雷帽', slot: 'head', needs: { cat: 4, guinea: 3 }, after: 4, hard: 0.6, note: '今天是小畫家' },
  frog: { name: '青蛙帽', slot: 'head', needs: { koala: 6, guinea: 2 }, after: 7, hard: 0.75, note: '下雨天也開心' },
  wings: { name: '小翅膀', slot: 'back', needs: { dog: 5, guinea: 3, capybara: 2 }, after: 7, hard: 0.85, note: '還不會飛，但很有精神' },
  strawberry: { name: '草莓帽', slot: 'head', needs: { cat: 6, koala: 4, capybara: 2 }, after: 9, hard: 1, note: '最難的一頂' },
};
export type Stars = 1 | 2 | 3;
