// What everything sounds like. Soft, short and woolly: nothing here should startle anyone in an office.
import type { Species } from '../pets/species';
import { noise, tone } from './synth';
type Recipe = (c: BaseAudioContext, out: AudioNode, t: number, pitch: number) => void;
const bell = (hz: number, at: number, gain = 0.16): Recipe => (c, o, t) => { tone(c, o, t, { f: [[0, hz]], at, dur: 0.7, gain }); tone(c, o, t, { f: [[0, hz * 2.76]], at, dur: 0.25, gain: gain * 0.25 }); };
const all = (...r: Recipe[]): Recipe => (c, o, t, p) => r.forEach((f) => f(c, o, t, p));

export const VOICE: Record<Species, Recipe> = {
  cat: (c, o, t, p) => { for (const [hz, q, gain] of [[950, 4, 0.5], [2500, 6, 0.22]]) tone(c, o, t, { type: 'sawtooth', f: [[0, 470 * p], [0.12, 780 * p], [0.42, 540 * p]], attack: 0.05, hold: 0.24, dur: 0.48, gain, band: [hz, q], vibrato: [9, 12] }); },
  dog: (c, o, t, p) => { for (const at of [0, 0.19]) { tone(c, o, t, { type: 'sawtooth', f: [[0, 420 * p], [0.035, 640 * p], [0.13, 290 * p]], at, attack: 0.008, hold: 0.06, dur: 0.16, gain: 0.45, band: [1000, 1.6] }); noise(c, o, t, { at, dur: 0.05, gain: 0.07, band: [1500, 1] }); } },
  koala: (c, o, t, p) => { tone(c, o, t, { type: 'triangle', f: [[0, 260 * p], [0.16, 330 * p], [0.4, 230 * p]], attack: 0.06, hold: 0.2, dur: 0.44, gain: 0.28, vibrato: [24, 26] }); noise(c, o, t, { attack: 0.08, dur: 0.4, gain: 0.05, band: [520, 2] }); },
  capybara: (c, o, t, p) => { for (let i = 0; i < 3; i++) tone(c, o, t, { type: 'triangle', f: [[0, 520 * p], [0.05, 340 * p]], at: i * 0.085, dur: 0.075, gain: 0.3 }); tone(c, o, t, { f: [[0, 880 * p], [0.16, 1180 * p], [0.3, 1020 * p]], at: 0.3, attack: 0.05, hold: 0.12, dur: 0.32, gain: 0.14 }); },
  guinea: (c, o, t, p) => { for (const at of [0, 0.24]) { tone(c, o, t, { f: [[0, 760 * p], [0.2, 2300 * p]], at, attack: 0.03, hold: 0.12, dur: 0.23, gain: 0.17 }); tone(c, o, t, { type: 'triangle', f: [[0, 1520 * p], [0.2, 4400 * p]], at, attack: 0.03, hold: 0.1, dur: 0.2, gain: 0.035 }); } },
};
export const SOUNDS = {
  tap: (c, o, t) => tone(c, o, t, { f: [[0, 520], [0.05, 340]], dur: 0.06, gain: 0.14 }),
  land: (c, o, t, p) => { tone(c, o, t, { f: [[0, 210 * p], [0.07, 120 * p]], dur: 0.09, gain: 0.16 }); noise(c, o, t, { dur: 0.05, gain: 0.05, band: [650, 1] }); },
  pop: (c, o, t, p) => tone(c, o, t, { f: [[0, 300 * p], [0.07, 780 * p]], dur: 0.1, gain: 0.26 }),
  munch: (c, o, t, p) => { noise(c, o, t, { dur: 0.07, gain: 0.4, band: [1500 * p, 1.4] }); noise(c, o, t, { at: 0.09, dur: 0.05, gain: 0.22, band: [2300 * p, 1.4] }); },
  brush: (c, o, t, p) => noise(c, o, t, { attack: 0.05, dur: 0.16, gain: 0.1, band: [2600 * p, 0.8], to: 3800 }),
  whoosh: (c, o, t) => noise(c, o, t, { attack: 0.07, dur: 0.26, gain: 0.3, band: [500, 1.2], to: 1700 }),
  bounce: (c, o, t, p) => tone(c, o, t, { f: [[0, 330 * p], [0.08, 190 * p]], dur: 0.1, gain: 0.2 }),
  squeak: (c, o, t, p) => tone(c, o, t, { type: 'triangle', f: [[0, 720 * p], [0.06, 1250 * p], [0.12, 900 * p]], dur: 0.14, gain: 0.14 }),
  scrape: (c, o, t, p) => { noise(c, o, t, { attack: 0.03, dur: 0.24, gain: 0.17, band: [900 * p, 2.4], to: 1300 }); tone(c, o, t, { f: [[0, 240 * p], [0.04, 170 * p]], dur: 0.06, gain: 0.16 }); },
  fall: (c, o, t) => tone(c, o, t, { f: [[0, 1150], [0.9, 330]], attack: 0.03, dur: 0.95, gain: 0.09 }),
  thud: (c, o, t) => { tone(c, o, t, { f: [[0, 230], [0.1, 110]], dur: 0.16, gain: 0.3 }); noise(c, o, t, { dur: 0.08, gain: 0.08, low: 900 }); },
  catch: all((c, o, t) => tone(c, o, t, { f: [[0, 420], [0.06, 900]], dur: 0.09, gain: 0.24 }), bell(1318, 0.06, 0.12)),
  splash: (c, o, t) => { noise(c, o, t, { dur: 0.42, gain: 0.26, band: [1300, 0.7], to: 600 }); for (let i = 0; i < 5; i++) tone(c, o, t, { f: [[0, 420 + i * 130], [0.05, 860 + i * 170]], at: 0.08 + i * 0.07, dur: 0.07, gain: 0.1 }); },
  bubble: (c, o, t, p) => tone(c, o, t, { f: [[0, 380 * p], [0.06, 760 * p]], dur: 0.08, gain: 0.07 }),
  plop: (c, o, t, p) => { tone(c, o, t, { f: [[0, 260 * p], [0.09, 720 * p]], dur: 0.12, gain: 0.26 }); noise(c, o, t, { at: 0.04, dur: 0.12, gain: 0.07, band: [1600, 0.8] }); },
  shake: (c, o, t) => { for (let i = 0; i < 7; i++) noise(c, o, t, { at: i * 0.075, dur: 0.07, gain: 0.12, band: [1900, 0.8] }); },
  snore: (c, o, t) => { noise(c, o, t, { attack: 0.5, hold: 0.2, dur: 1.1, gain: 0.6, band: [330, 3] }); noise(c, o, t, { at: 1.35, attack: 0.4, dur: 0.9, gain: 0.22, band: [620, 2] }); },
  rustle: (c, o, t) => { for (let i = 0; i < 5; i++) noise(c, o, t, { at: Math.random() * 0.09, attack: 0.001, dur: 0.008 + Math.random() * 0.03, gain: 0.06 + Math.random() * 0.12, high: 2600 + Math.random() * 3500 }); },
  shutter: (c, o, t) => { noise(c, o, t, { dur: 0.03, gain: 0.2, band: [2400, 1] }); noise(c, o, t, { at: 0.07, dur: 0.045, gain: 0.16, band: [1700, 1] }); },
  sticker: all(bell(784, 0), bell(988, 0.09), bell(1318, 0.18)),
  finish: all(bell(523, 0, 0.2), bell(659, 0.22, 0.2), bell(784, 0.44, 0.2), bell(1046, 0.7, 0.22)),
} satisfies Record<string, Recipe>;
export type Sfx = keyof typeof SOUNDS;
