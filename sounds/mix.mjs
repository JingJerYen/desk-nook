// What every sound is made of. A sound has several takes so it never repeats itself; a take is layers of real recordings.
// Layer: [recording, { from, to (seconds in the recording), clean (drop the room noise), rate (speed, or a curve), at, gain, low, high, up, down (fades), wrap (seconds blended so it loops) }]
// `loud` is how strong it is on a phone speaker, in dB. Voices lead, footsteps stay in the background.
// `maybe` takes are only on the listening page, waiting to be chosen.
// Learned from the first listening round: one single call, clean, ending round or upwards. Noise, doubled calls and shrill starts were all turned down.
const fade = { up: 0.02, down: 0.07 }, soft = { ...fade, high: 350, clean: 4 };
const box = (semi, at, gain = 1) => ['musicbox-g5', { rate: 2 ** ((semi - 7) / 12), at, gain, from: 0.15, to: 1.35, down: 0.6 }]; // semitones above C5
const kalimba = (semi, at, gain = 1) => ['kalimba-g5', { rate: 2 ** ((semi - 7) / 12), at, gain, from: 0.042, to: 1.2, down: 0.6 }];
const play = (f, ...notes) => notes.map(([semi, at, gain]) => f(semi, at, gain));
const mew = (semi, at, secs, gain = 1) => ['kitten-mew', { from: 0.1, to: 0.1 + secs, rate: 2 ** ((semi - 12.2) / 12), at, gain, up: 0.015, down: 0.05 }]; // the recording itself sings close to a high C
const steel = (semi, at, gain) => ['jingles_STEEL01', { from: 0.575, to: 1.36, rate: 2 ** (semi / 12), at, gain, down: 0.25 }], pizz = (semi, at, gain) => ['jingles_PIZZI06', { rate: 2 ** (semi / 12), at, gain, down: 0.1 }];

export const SOUNDS = {
  'voice-cat': { loud: -11, takes: {
    'cat-mew': [['kitten-mew', { from: 0.05, to: 0.6, rate: [[0, 0.95], [0.4, 1.2], [1, 1]], ...fade, high: 350 }]],
    'cat-mew-up': [['kitten-mew', { from: 0.1, to: 0.48, rate: [[0, 0.95], [1, 1.35]], ...fade, high: 350 }]],
    'cat-cute': [['kitten-cute', { from: 0.03, to: 0.5, rate: [[0, 0.95], [1, 1.2]], ...soft }]],
    'cat-round': [['kitten-long', { from: 0.06, to: 0.62, rate: [[0, 1.2], [0.4, 1.4], [1, 1.25]], ...soft }]],
    'cat-call': [['kitten-call', { from: 0.2, to: 0.64, rate: [[0, 1], [1, 1.35]], ...soft }]],
  } },
  'voice-dog': { loud: -11, takes: {
    'dog-yips': [['puppy-yip', { from: 0, to: 0.2, rate: 1.2, high: 300, down: 0.06 }], ['puppy-yip', { from: 0, to: 0.2, rate: 1.35, at: 0.24, high: 300, down: 0.06 }]],
    'dog-whine': [['puppy-whine', { from: 0.02, to: 0.55, rate: [[0, 1.1], [0.4, 1.35], [1, 1.5]], ...fade, high: 300 }]],
    'dog-hum': [['puppy-hum', { from: 0.5, to: 0.95, rate: [[0, 1.3], [1, 1.6]], ...fade, high: 300 }]],
    'dog-yip': [['puppy-yip', { from: 0, to: 0.24, rate: [[0, 1.15], [1, 1.35]], high: 300, down: 0.07 }]],
    'dog-hum-up': [['puppy-hum', { from: 0.5, to: 0.92, rate: [[0, 1.15], [1, 1.8]], ...soft }]],
    'dog-whine-short': [['puppy-whine', { from: 0.12, to: 0.42, rate: [[0, 1.2], [1, 1.65]], ...soft }]],
  } },
  'voice-koala': { loud: -12, takes: { // no free recording of a koala exists that is not a growl, so a small hum stands in
    'koala-hum': [['cute-09', { rate: 1.65, ...fade }]],
    'koala-oh': [['cute-02', { rate: 1.9, ...fade }]],
    'koala-hum-small': [['cute-09', { rate: [[0, 1.75], [1, 2]], ...fade, clean: 3 }]],
    'koala-oh-slow': [['cute-02', { rate: 1.6, ...fade, clean: 3 }]],
    'koala-sigh': [['cute-01', { rate: 1.45, ...fade, clean: 3 }]],
  } },
  'voice-capybara': { loud: -12, takes: {
    'capybara-call': [['capybara', { from: 0.68, to: 1.18, rate: [[0, 1.5], [1, 1.8]], ...fade }]],
    'capybara-mm': [['cute-08', { rate: 1.4, ...fade }]],
    'capybara-call-slow': [['capybara', { from: 0.68, to: 1.18, rate: [[0, 1.25], [1, 1.65]], ...fade, clean: 3 }]],
    'capybara-mm-up': [['cute-08', { rate: [[0, 1.2], [1, 1.6]], ...fade, clean: 3 }]],
    'capybara-hm': [['cute-07', { rate: [[0, 1.3], [1, 1.55]], ...fade, clean: 3 }]],
  } },
  'voice-guinea': { loud: -11, takes: {
    'guinea-wheek': [['guinea-wheek', { from: 0.8, to: 1.18, rate: 1, ...fade, high: 500 }]],
    'guinea-rise': [['guinea-rise', { from: 0.12, to: 0.56, rate: 1.1, ...fade, high: 500 }]],
    'guinea-wheek-soft': [['guinea-wheek', { from: 0.49, to: 0.78, rate: 0.92, ...fade, high: 500, clean: 3 }]],
    'guinea-wheek-small': [['guinea-wheek', { from: 0.11, to: 0.42, rate: 0.95, up: 0.03, down: 0.07, high: 500, clean: 3 }]],
    'guinea-rise-soft': [['guinea-rise', { from: 0.12, to: 0.56, rate: 0.95, ...fade, high: 500, clean: 3 }]],
  } },
  purr: { loud: -19, takes: { 'purr-cat': [['cat-purr', { from: 0.5, to: 6, rate: 1.1, high: 200, up: 0, down: 0, wrap: 0.5 }]] } },
  'purr-guinea': { loud: -19, takes: { 'purr-guinea': [['guinea-purr', { from: 0.12, to: 1.32, rate: 1.05, high: 200, up: 0, down: 0, wrap: 0.12 }]] } },
  tap: { loud: -21, takes: { tap: [['pop-small-in', { rate: 1.1 }]] } },
  land: { loud: -29, takes: { 'land-1': [['footstep_carpet_001', { rate: 1.6, low: 2200 }], ['pop-medium-bubble', { rate: 0.8, gain: 0.35, low: 2500 }]], 'land-3': [['footstep_carpet_003', { rate: 1.6, low: 2200 }], ['pop-medium-bubble', { rate: 0.8, gain: 0.35, low: 2500 }]] } },
  pop: { loud: -16, takes: { 'pop-squish': [['squish-4', { rate: 1.35 }]], 'pop-squash': [['squish-1', { rate: 1.35 }]], 'pop-squish-small': [['squish-4', { rate: 1.6 }]], 'pop-squash-big': [['squish-1', { rate: 1.15 }]] } },
  munch: { loud: -18, takes: { 'munch-1': [['eat-1', { from: 0.18, to: 0.42, rate: 1.25, down: 0.05 }]], 'munch-4': [['eat-4', { from: 0.12, to: 0.36, rate: 1.25, down: 0.05 }]], 'munch-5': [['eat-5', { from: 0.35, to: 0.62, rate: 1.25, down: 0.05 }]] } },
  brush: { loud: -27, takes: { brush: [['cloth3', { rate: 1.25, up: 0.05, down: 0.12, low: 7000 }]], 'brush-slow': [['cloth3', { rate: 1.05, up: 0.06, down: 0.14, low: 6000 }]] } },
  whoosh: { loud: -19, takes: { 'whoosh-1': [['swipe-medium-firm', { rate: [[0, 0.9], [1, 1.35]] }]], 'whoosh-2': [['swipe-fast-firm', { rate: [[0, 0.9], [1, 1.35]] }]] } },
  bounce: { loud: -20, takes: { 'bounce-1': [['pop-4', { rate: 1.1 }]], 'bounce-3': [['pop-5', { rate: 1.15 }]] } },
  squeak: { loud: -16, takes: { squeak: [['toy-squeak', { from: 0, to: 0.3, rate: 1.1, ...fade }]], 'squeak-small': [['toy-squeak', { from: 0.4, to: 0.7, rate: 1.25, ...fade }]] } },
  scrape: { loud: -20, takes: { scrape: [['foley-wood-slide', { from: 0, to: 0.35, rate: 1.1, down: 0.08 }]] } },
  fall: { loud: -17, takes: { fall: [['whistle', { hz: [[0, 1750], [1, 620]], secs: 0.95, up: 0.04, down: 0.15 }]] } },
  thud: { loud: -19, takes: { thud: [['impactSoft_medium_000', { rate: 1.3 }], ['impactWood_light_000', { rate: 1.1, gain: 0.7 }], ['pop-5', { gain: 0.4 }]] } },
  catch: { loud: -13, takes: { catch: [['pop-2', { rate: 1.3, gain: 0.8 }], steel(19, 0.06, 0.8), pizz(19, 0.06, 0.64), steel(24, 0.15, 1), pizz(24, 0.15, 0.8)] } },
  splash: { loud: -14, takes: { 'splash-1': [['splash-1', { rate: 1.15 }], ['bubbles-2', { at: 0.4, gain: 0.7, rate: 1.2 }]], 'splash-2': [['splash-2', { rate: 1.2, gain: 0.8, down: 0.2 }], ['bubbles-3', { at: 0.3, rate: 1.3 }], ['bubbles-5', { at: 0.5, gain: 0.7, rate: 1.4 }]] } },
  bubble: { loud: -24, takes: { bubble: [['bubbles-3', { rate: 1.6 }]], 'bubble-big': [['bubbles-3', { rate: 1.35 }]], 'bubble-small': [['bubbles-3', { rate: 1.95 }]] } },
  plop: { loud: -15, takes: { plop: [['bubbles-5', { rate: 1.5, to: 0.25 }], ['splash-2', { rate: 1.7, gain: 0.25, down: 0.2 }]], 'plop-low': [['bubbles-5', { rate: 1.25, to: 0.25 }], ['splash-2', { rate: 1.5, gain: 0.2, down: 0.2 }]] } },
  shake: { loud: -19, takes: { shake: [['wing_flap-2', { rate: 1.1 }], ['wing_flap-2', { rate: 1.25, at: 0.32, gain: 0.8 }]] } },
  snore: { loud: -21, takes: { snore: [['breath-3', { from: 0.1, to: 0.62, rate: [[0, 0.8], [1, 1]], low: 2600, up: 0.15, down: 0.1 }], ['whistle', { hz: [[0, 880], [0.3, 1180], [1, 760]], secs: 0.75, at: 0.95, gain: 0.05, up: 0.2, down: 0.4 }]] } },
  rustle: { loud: -17, takes: { 'rustle-1': [['plastic-1', { from: 0.1, to: 0.35, rate: 1.1 }]], 'rustle-2': [['plastic-2', { from: 0.08, to: 0.32 }]], 'rustle-small': [['plastic-2', { from: 0.08, to: 0.34, rate: 1.2 }]] } },
  shutter: { loud: -17, takes: { 'shutter-pop': [['pop-small-in', { rate: 1, gain: 0.6 }], ['pop-4', { rate: 1.35, at: 0.09 }], box(19, 0.12, 0.35)] }, maybe: {
    'shutter-toy': [['camera-toy', { from: 0.02, to: 0.36, low: 5000, down: 0.1 }]],
    'shutter-click': [['camera-click', { rate: 1.1, low: 6000, down: 0.05 }]],
    'shutter-squish': [['pop-small-in', { rate: 1, gain: 0.5 }], ['squish-4', { rate: 1.5, at: 0.08 }]],
  } },
  sticker: { loud: -14, takes: { 'sticker-box': [['pop-4', { rate: 1.2, gain: 0.5 }], ...play(box, [12, 0.06, 0.8], [16, 0.17, 0.9], [19, 0.28, 1])] }, maybe: {
    'sticker-kalimba': play(kalimba, [7, 0, 0.8], [12, 0.12, 0.9], [16, 0.24, 1]),
    'sticker-mew': [mew(7, 0, 0.14, 0.8), mew(12, 0.17, 0.14, 0.9), mew(16, 0.34, 0.42), box(16, 0.34, 0.35)],
    'sticker-pop': [['squish-4', { rate: 1.35, gain: 0.7 }], ...play(box, [19, 0.13, 0.8], [24, 0.22, 0.8])],
  } },
  finish: { loud: -14, takes: { 'finish-box': play(box, [7, 0, 0.8], [12, 0.28, 0.9], [16, 0.56, 1], [14, 0.84, 0.8], [12, 1.12, 1], [0, 1.12, 0.5]) }, maybe: {
    'finish-kalimba': play(kalimba, [0, 0, 0.8], [7, 0.25, 0.9], [4, 0.5, 0.8], [12, 0.8, 1], [0, 0.8, 0.5]),
    'finish-koala': [['cute-09', { rate: [[0, 1.3], [1, 1.7]], ...fade, gain: 0.9 }], ...play(box, [7, 0.55, 0.7], [12, 0.75, 0.8], [16, 0.95, 0.8])],
    'finish-choir': [mew(7, 0, 0.16, 0.7), mew(9, 0.2, 0.16, 0.75), mew(11, 0.4, 0.16, 0.8), mew(12, 0.6, 0.5), box(0, 0.6, 0.4), box(7, 0.6, 0.35), box(16, 0.6, 0.35)],
  } },
};
/** Takes somebody has listened to on a real phone and liked. The listening page does not ask about these again. */
export const LIKED = ['cat-mew', 'dog-yips', 'dog-whine', 'dog-hum', 'koala-hum', 'koala-oh', 'capybara-call', 'capybara-mm', 'guinea-wheek', 'guinea-rise', 'purr-cat', 'purr-guinea', 'tap', 'land-1', 'land-3', 'pop-squish', 'pop-squash', 'munch-1', 'munch-4', 'munch-5', 'brush', 'whoosh-1', 'whoosh-2', 'bounce-1', 'bounce-3', 'squeak', 'scrape', 'fall', 'thud', 'catch', 'splash-1', 'splash-2', 'bubble', 'plop', 'shake', 'snore', 'rustle-1', 'rustle-2'];
