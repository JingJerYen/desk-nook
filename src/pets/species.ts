// What the game needs to know about each pet at run time: name, food, and wording.
export const SPECIES = ['cat', 'dog', 'koala', 'capybara', 'guinea'] as const;
export type Species = (typeof SPECIES)[number];
export interface PetInfo { name: string; kind: string; food: string; foodCol: string[]; play: string; likes: string }
export const INFO: Record<Species, PetInfo> = {
  cat: { name: '橘子', kind: '貓', food: '小魚乾', foodCol: ['#c9b6a0', '#a88d74'], play: '追球', likes: '盯著桌緣看，想推點什麼下去' },
  dog: { name: '饅頭', kind: '米克斯小狗', food: '肉肉餅', foodCol: ['#b9683f', '#8e4a2b'], play: '追球', likes: '你丟什麼，牠就追什麼' },
  koala: { name: '尤加', kind: '無尾熊', food: '尤加利葉', foodCol: ['#8fbf9c', '#6fa07f'], play: '追球', likes: '抱著東西睡覺' },
  capybara: { name: '泡泡', kind: '水豚', food: '西瓜', foodCol: ['#ec6a5e', '#7fb069'], play: '追球', likes: '泡熱水，頭上頂柚子' },
  guinea: { name: '花生', kind: '天竺鼠', food: '牧草', foodCol: ['#b7c46a', '#9aa84f'], play: '追球', likes: '聽到塑膠袋聲就衝過來' },
};
