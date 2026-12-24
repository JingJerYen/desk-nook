// Every sound the game may ask for. sounds/mix.mjs must provide each one; a unit test holds the two lists together.
export const SFX = ['tap', 'land', 'pop', 'munch', 'brush', 'whoosh', 'bounce', 'squeak', 'scrape', 'fall', 'thud', 'catch', 'splash', 'bubble', 'plop', 'shake', 'snore', 'rustle', 'shutter', 'sticker', 'finish'] as const;
export type Sfx = (typeof SFX)[number];
