// What the game needs to know about each pet at run time: name, food, and wording.
export const SPECIES = ['cat', 'dog', 'koala', 'capybara', 'guinea'] as const;
export type Species = (typeof SPECIES)[number];
export interface PetInfo { name: string; kind: string; food: string; foodCol: string[]; trick: { name: string; icon: 'push' | 'leap' | 'clock' | 'bath' | 'bag' }; likes: string }
export const INFO: Record<Species, PetInfo> = {
  cat: { name: '橘子', kind: '貓', food: '小魚乾', foodCol: ['#c9b6a0', '#a88d74'], trick: { name: '推東西', icon: 'push' }, likes: '盯著桌緣看，想推點什麼下去' },
  dog: { name: '饅頭', kind: '米克斯小狗', food: '肉肉餅', foodCol: ['#b9683f', '#8e4a2b'], trick: { name: '接高球', icon: 'leap' }, likes: '你丟什麼，牠就追什麼' },
  koala: { name: '尤加', kind: '無尾熊', food: '尤加利葉', foodCol: ['#8fbf9c', '#6fa07f'], trick: { name: '陪我專心', icon: 'clock' }, likes: '抱著東西睡覺' },
  capybara: { name: '泡泡', kind: '水豚', food: '西瓜', foodCol: ['#ec6a5e', '#7fb069'], trick: { name: '泡個澡', icon: 'bath' }, likes: '泡熱水，頭上頂柚子' },
  guinea: { name: '花生', kind: '天竺鼠', food: '牧草', foodCol: ['#b7c46a', '#9aa84f'], trick: { name: '搓塑膠袋', icon: 'bag' }, likes: '聽到塑膠袋聲就衝過來' },
};
