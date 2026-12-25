// Furniture for the nook and the desk: what each piece needs and does, and the three places on the floor. Plain data, no graphics.
import { PIECE, type Piece, type PieceId, type Wool } from './pieces';
/** Cheapest first. */
export const FURNITURE = ['box', 'pudding', 'lamp', 'donut', 'tree', 'swing'] as const;
export type FurnitureId = (typeof FURNITURE)[number];
/** The same as a wearable piece to the basket and the felting game, only without a place on the body. */
export type Good = Omit<Piece, 'slot'>;
export const FURNISHING: Record<FurnitureId, Good> = {
  box: { name: '紙箱', needs: { capybara: 6 }, after: 0, hard: 0.2, note: '躲進去只露耳朵，再偷偷探頭' },
  pudding: { name: '布丁椅', needs: { capybara: 8, dog: 2 }, after: 0, hard: 0.35, note: '坐上去會晃，戳一下抖很久' },
  lamp: { name: '蘑菇燈', needs: { cat: 9, koala: 2 }, after: 0, hard: 0.5, note: '天黑點一下就亮，大家會靠過來' },
  donut: { name: '甜甜圈床', needs: { guinea: 8, capybara: 4 }, after: 0, hard: 0.55, note: '窩進去就睡著，七隻睡法都不一樣' },
  tree: { name: '柚子樹', needs: { koala: 10, capybara: 4 }, after: 0, hard: 0.85, note: '搖一搖，柚子會掉到頭上' },
  swing: { name: '鞦韆', needs: { cat: 3, dog: 3, koala: 3, capybara: 3, guinea: 3 }, after: 0, hard: 0.7, note: '用手指推一下，盪得越高越開心' },
};
/** Anything you can make out of wool. */
export type GoodId = PieceId | FurnitureId;
export const GOOD: Record<GoodId, Good> = { ...PIECE, ...FURNISHING };
export const isFurniture = (id: GoodId): id is FurnitureId => id in FURNISHING;
export const needsOf = (id: GoodId): [Wool, number][] => Object.entries(GOOD[id].needs) as [Wool, number][];
/** Places on the floor around the rug. */
export const SPOTS = ['left', 'right', 'front'] as const;
export type SpotId = (typeof SPOTS)[number];
export const SPOT_NAME: Record<SpotId, string> = { left: '左後方', right: '右後方', front: '右前方' };
/** Tall ones would hide half the room from the front, so they stand behind the rug. */
const TALL: FurnitureId[] = ['tree', 'swing'];
export const spotsFor = (id: FurnitureId): SpotId[] => SPOTS.filter((s) => s !== 'front' || !TALL.includes(id));
/** What the diary says about a day on it, after the pet's name. */
export const USED: Record<FurnitureId, string> = { box: '躲進紙箱', pudding: '坐在布丁椅上晃', lamp: '靠著蘑菇燈取暖', donut: '在甜甜圈床睡了一覺', tree: '被柚子打到頭', swing: '盪了鞦韆' };
