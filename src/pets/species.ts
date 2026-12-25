// What the game needs to know about each pet at run time: first name, food, and wording.
export const SPECIES = ['cat', 'dog', 'koala', 'capybara', 'guinea'] as const;
export type Species = (typeof SPECIES)[number];
export interface PetInfo { /** What it is called until you name it. For showing a name, use `store.nameOf`. */ defaultName: string; kind: string; food: string; trick: { name: string; icon: 'push' | 'leap' | 'clock' | 'bath' | 'bag' }; likes: string }
export const INFO: Record<Species, PetInfo> = {
  cat: { defaultName: '橘子', kind: '貓', food: '小魚乾', trick: { name: '推東西', icon: 'push' }, likes: '盯著桌緣看，想推點什麼下去' },
  dog: { defaultName: '饅頭', kind: '米克斯小狗', food: '帶骨肉', trick: { name: '接高球', icon: 'leap' }, likes: '你丟什麼，牠就追什麼' },
  koala: { defaultName: '尤加', kind: '無尾熊', food: '尤加利葉', trick: { name: '陪我專心', icon: 'clock' }, likes: '抱著東西睡覺' },
  capybara: { defaultName: '泡泡', kind: '水豚', food: '西瓜', trick: { name: '泡個澡', icon: 'bath' }, likes: '泡熱水，頭上頂柚子' },
  guinea: { defaultName: '花生', kind: '天竺鼠', food: '紅蘿蔔', trick: { name: '搓塑膠袋', icon: 'bag' }, likes: '聽到塑膠袋聲就衝過來' },
};
