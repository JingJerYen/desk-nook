// What every sound is made of. A sound has several takes so it never repeats itself; a take is layers of real recordings.
// Layer: [recording, { from, to (seconds in the recording), rate (speed, or a curve), at, gain, low, high, up, down (fades), wrap (seconds blended so it loops) }]
// `loud` is how strong it is on a phone speaker, in dB. Voices lead, footsteps stay in the background.
const steel = (semi, at, gain = 1) => ['jingles_STEEL01', { from: 0.575, to: 1.36, rate: 2 ** (semi / 12), at, gain, up: 0.002, down: 0.25 }]; // 0 = middle C
const pizz = (semi, at, gain = 0.8) => ['jingles_PIZZI06', { rate: 2 ** (semi / 12), at, gain, down: 0.1 }];
const notes = (...n) => n.flatMap(([s, at, g = 1]) => [steel(s, at, g), pizz(s, at, g * 0.8)]);
const each = (names, o) => names.map((n) => [[n, o]]);
const fade = { up: 0.02, down: 0.07 };
const meow = { from: 0.075, to: 0.68, up: 0.02, down: 0.08, high: 350 };

export const SOUNDS = {
  'voice-cat': { loud: -11, takes: [
    [['kitten-tiny', { from: 0.05, to: 0.62, rate: [[0, 1.05], [0.4, 1.2], [1, 1.1]], ...fade, high: 350 }]],
    [['kitten-short', { from: 0.06, to: 0.35, rate: [[0, 1.05], [1, 1.35]], ...fade, high: 350 }]],
    [['kitten-mew', { from: 0.05, to: 0.6, rate: [[0, 0.95], [0.4, 1.2], [1, 1]], ...fade, high: 350 }]],
    [['cat-1', { ...meow, rate: [[0, 1.05], [0.35, 1.3], [1, 1.05]] }]],
    [['cat-1', { ...meow, from: 0.12, to: 0.36, rate: [[0, 0.95], [1, 1.35]], trill: [27, 0.75] }], ['kitten-short', { from: 0.1, to: 0.35, at: 0.22, rate: [[0, 1.3], [1, 1.5]], ...fade, high: 350 }]],
  ] },
  'voice-dog': { loud: -11, takes: [
    [['puppy-yip', { from: 0, to: 0.2, rate: 1.2, high: 300, down: 0.06 }], ['puppy-yip', { from: 0, to: 0.2, rate: 1.35, at: 0.24, high: 300, down: 0.06 }]],
    [['puppy-whine', { from: 0.02, to: 0.55, rate: [[0, 1.1], [0.4, 1.35], [1, 1.5]], ...fade, high: 300 }]],
    [['puppy-bark', { from: 0.09, to: 0.26, rate: 1.55, high: 300, down: 0.05 }], ['puppy-bark', { from: 0.6, to: 0.76, rate: 1.7, at: 0.2, high: 300, down: 0.05 }]],
    [['puppy-pug', { from: 0.12, to: 0.32, rate: 1.2, high: 300, up: 0.01, down: 0.05 }]],
    [['puppy-hum', { from: 0.5, to: 0.95, rate: [[0, 1.3], [1, 1.6]], ...fade, high: 300 }]],
  ] },
  'voice-koala': { loud: -12, takes: [ // no free recording of a koala exists that is not a growl, so a small hum stands in
    [['cute-05', { rate: 1.75, ...fade }]],
    [['cute-09', { rate: 1.65, ...fade }]],
    [['cute-02', { rate: 1.9, ...fade }]],
    [['cute-03', { rate: 1.8, from: 0.1, ...fade }]],
  ] },
  'voice-capybara': { loud: -12, takes: [
    [['capybara', { from: 0.14, to: 1.2, rate: 1.7, ...fade }]],
    [['capybara', { from: 0.68, to: 1.18, rate: [[0, 1.5], [1, 1.8]], ...fade }]],
    [['cute-08', { rate: 1.4, ...fade }]],
    [['cute-06', { rate: 1.45, ...fade }]],
  ] },
  'voice-guinea': { loud: -11, takes: [
    [['guinea-wheek', { from: 0.05, to: 0.4, rate: 1.05, ...fade, high: 500 }], ['guinea-wheek', { from: 0.42, to: 0.78, rate: 1.05, at: 0.36, ...fade, high: 500 }]],
    [['guinea-wheek', { from: 0.8, to: 1.18, rate: 1, ...fade, high: 500 }]],
    [['guinea-hungry', { from: 0.2, to: 0.5, rate: 0.95, ...fade, high: 500 }]],
    [['guinea-rise', { from: 0.12, to: 0.56, rate: 1.1, ...fade, high: 500 }]],
    [['guinea-rise', { from: 1.44, to: 1.74, rate: 1.05, ...fade, high: 500 }], ['guinea-wheek', { from: 0.8, to: 1.18, at: 0.28, rate: 1.1, ...fade, high: 500 }]],
  ] },
  purr: { loud: -19, takes: [[['cat-purr', { from: 0.5, to: 6, rate: 1.1, high: 200, up: 0, down: 0, wrap: 0.5 }]]] },
  'purr-guinea': { loud: -19, takes: [[['guinea-purr', { from: 0.12, to: 1.32, rate: 1.05, high: 200, up: 0, down: 0, wrap: 0.12 }]]] },
  tap: { loud: -21, takes: each(['pop-small-in', 'pop-small-out'], { rate: 1.1 }) },
  land: { loud: -29, takes: ['000', '001', '002', '003'].map((n) => [[`footstep_carpet_${n}`, { rate: 1.6, low: 2200 }], ['pop-medium-bubble', { rate: 0.8, gain: 0.35, low: 2500 }]]) },
  pop: { loud: -16, takes: [...each(['squish-4', 'squish-5', 'squish-1'], { rate: 1.35, gain: 1 }), [['pop-2', { rate: 1.3 }]]] },
  munch: { loud: -18, takes: [[['eat-1', { from: 0.18, to: 0.42, rate: 1.25, down: 0.05 }]], [['eat-2', { from: 0.12, to: 0.4, rate: 1.25, down: 0.05 }]], [['eat-3', { from: 0.18, to: 0.42, rate: 1.25, down: 0.05 }]], [['eat-4', { from: 0.12, to: 0.36, rate: 1.25, down: 0.05 }]], [['eat-5', { from: 0.35, to: 0.62, rate: 1.25, down: 0.05 }]]] },
  brush: { loud: -27, takes: each(['cloth1', 'cloth2', 'cloth3', 'cloth4'], { rate: 1.25, up: 0.05, down: 0.12, low: 7000 }) },
  whoosh: { loud: -19, takes: each(['swipe-medium-firm', 'swipe-fast-firm'], { rate: [[0, 0.9], [1, 1.35]] }) },
  bounce: { loud: -20, takes: [[['pop-4', { rate: 1.1 }]], [['pop-2', { rate: 0.95, down: 0.08 }]], [['pop-5', { rate: 1.15 }]]] },
  squeak: { loud: -16, takes: [[['toy-squeak', { from: 0, to: 0.3, rate: 1.1, ...fade }]], [['toy-squeak', { from: 0.4, to: 0.7, rate: 1.25, ...fade }], ['toy-squeak', { from: 0.84, to: 1.12, rate: 1.35, at: 0.2, ...fade }]]] },
  scrape: { loud: -20, takes: [[['foley-wood-slide', { from: 0, to: 0.35, rate: 1.1, down: 0.08 }]], [['foley-wood-slide', { from: 0.2, to: 0.55, rate: 1.2, up: 0.03, down: 0.08 }]]] },
  fall: { loud: -17, takes: [[['whistle', { hz: [[0, 1750], [1, 620]], secs: 0.95, up: 0.04, down: 0.15 }]]] },
  thud: { loud: -19, takes: [[['impactSoft_medium_000', { rate: 1.3 }], ['impactWood_light_000', { rate: 1.1, gain: 0.7 }], ['pop-5', { gain: 0.4 }]]] },
  catch: { loud: -13, takes: [[['pop-2', { rate: 1.3, gain: 0.8 }], ...notes([19, 0.06, 0.8], [24, 0.15])]] },
  splash: { loud: -14, takes: [[['splash-1', { rate: 1.15 }], ['bubbles-2', { at: 0.4, gain: 0.7, rate: 1.2 }]], [['splash-2', { rate: 1.2, gain: 0.8, down: 0.2 }], ['bubbles-3', { at: 0.3, rate: 1.3 }], ['bubbles-5', { at: 0.5, gain: 0.7, rate: 1.4 }]]] },
  bubble: { loud: -24, takes: [[['pop-small-bubble', { rate: 0.9 }]], [['pop-medium-bubble', { rate: 1.1 }]], [['bubbles-3', { rate: 1.6 }]]] },
  plop: { loud: -15, takes: [[['bubbles-3', { rate: 1.1 }], ['splash-2', { rate: 1.6, gain: 0.25, down: 0.2 }]], [['bubbles-5', { rate: 1.5, to: 0.25 }], ['splash-2', { rate: 1.7, gain: 0.25, down: 0.2 }]]] },
  shake: { loud: -19, takes: [[['wing_flap-2', { rate: 1.1 }], ['wing_flap-2', { rate: 1.25, at: 0.32, gain: 0.8 }]]] },
  snore: { loud: -21, takes: [[['breath-3', { from: 0.1, to: 0.62, rate: [[0, 0.8], [1, 1]], low: 2600, up: 0.15, down: 0.1 }], ['whistle', { hz: [[0, 880], [0.3, 1180], [1, 760]], secs: 0.75, at: 0.95, gain: 0.05, up: 0.2, down: 0.4 }]]] },
  rustle: { loud: -17, takes: [[['plastic-1', { from: 0.1, to: 0.35, rate: 1.1 }]], [['plastic-2', { from: 0.08, to: 0.32 }]], [['plastic-3', { from: 0.55, to: 0.95, rate: 1.2 }]], [['plastic-4', { from: 0.45, to: 0.85, rate: 1.2 }]]] },
  shutter: { loud: -17, takes: [[['camera-2', { rate: 1.15 }]]] },
  sticker: { loud: -12, takes: [[['pop-2', { rate: 1.4, gain: 0.5 }], ...notes([12, 0.05, 0.8], [16, 0.15, 0.85], [19, 0.25, 0.9], [24, 0.35])]] },
  finish: { loud: -12, takes: [notes([7, 0, 0.8], [12, 0.24, 0.9], [16, 0.48, 0.9], [19, 0.72], [16, 0.96, 0.8], [24, 1.2])] },
};
