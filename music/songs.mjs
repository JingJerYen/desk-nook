// The songs, written for this game. Chords and tune per section, then who plays what. Heights: C5 is the middle of the treble staff.
import { low, voicing } from './band.mjs';
const sing = (inst, more = {}) => (put, n, v = 0.8, up = 0) => put(inst, n.m + up, n.bar, n.at, n.d * (more.short ?? 0.94), v + (n.at % 2 === 0 ? 0.06 : 0));
const ocarina = sing('ocarina'), recorder = sing('recorder', { short: 0.8 }), glock = sing('glock'), xylo = sing('xylo'), box = sing('box');

/** A strolling bass that steps towards the next chord. */
function walk(b, inst, floor, v = 0.8) { const r = low(b.chord.bass, floor), n = low(b.next.bass, floor), fifth = r + (b.chord.tones.includes((b.chord.root + 6) % 12) ? 6 : 7); b.put(inst, r, 0, 0.9, v); if (b.beats >= 4) { b.put(inst, fifth > floor + 12 ? fifth - 12 : fifth, 2, 0.9, v * 0.85); const step = n > r ? n - 1 : n < r ? n + 1 : r; b.put(inst, step, 3.5, 0.45, v * 0.6); } else b.put(inst, fifth > floor + 12 ? fifth - 12 : fifth, 1, 0.8, v * 0.8); }
const strum = (b, inst, near, hits, d = 0.3) => { const v = voicing(b.chord, near, 4); for (const [at, s, up] of hits) if (at < b.beats) (up ? [...v].reverse() : v).forEach((m, i) => b.put(inst, m, at + i * 0.028, Math.min(d, b.beats - at - 0.1), s * (1 - i * 0.07))); };

/** Ukulele, ocarina and a wooden block, out for a walk. */
const stroll = {
  id: 'stroll', title: '午後散步', pets: ['cat', 'capybara', 'duck'], note: '陶笛和烏克麗麗，輕輕搖擺，像出門散步', bpm: 112, beats: 4, swing: 0.6, form: ['A', 'A2', 'B', 'A3'],
  sections: {
    A: { chords: 'Bbmaj7 | C7 | Am7 | Dm7 | Gm7 | C7 | Fmaj7 | Cm7 F7', tune: 'A5:.5 -:.5 F5:.5 D5:.5 F5 G5:.5 A5:.5 | G5:1.5 E5:.5 C5 - | G5:.5 -:.5 E5:.5 C5:.5 E5 F5:.5 G5:.5 | F5:1.5 D5:.5 A4 - | Bb4:.5 D5:.5 F5:.5 D5:.5 G5 F5 | E5:.5 F5:.5 G5:.5 E5:.5 Bb5 A5:.5 G5:.5 | A5 C6:.5 A5:.5 F5 - | G5:.5 -:.5 Eb5:.5 G5:.5 A5:.5 -:1.5' },
    A2: { chords: 'Bbmaj7 | C7 | Am7 | Dm7 | Gm7 | C7 | F6 | F6', tune: 'A5:.5 -:.5 F5:.5 D5:.5 F5 G5:.5 A5:.5 | G5:1.5 E5:.5 C5 - | G5:.5 -:.5 E5:.5 C5:.5 E5 F5:.5 G5:.5 | F5:.5 A5:.5 C6 A5 - | Bb5:.5 A5:.5 G5:.5 F5:.5 D5 F5 | E5:.5 F5:.5 G5 C5:.5 D5:.5 E5 | F5:1.5 C5:.5 F5 - | - - F5:.5 G5:.5 A5' },
    B: { chords: 'Dm | Am7 | Bbmaj7 | F/A | Gm7 | Am7 D7 | Gm7 C7 | Csus C7', tune: 'A5:2 D5 E5 | G5:1.5 E5:.5 C5:2 | F5:1.5 G5:.5 A5 F5 | C5:3 - | D5 F5 Bb5 A5 | G5 E5 F#5 A5 | Bb5 A5:.5 G5:.5 E5 G5 | C6:2 - C5:.5 E5:.5' },
    A3: { chords: 'Bbmaj7 | C7 | Am7 | Dm7 | Gm7 | C7 | F6 | Cm7 F7', tune: 'A5:.5 -:.5 F5:.5 D5:.5 F5 G5:.5 A5:.5 | C6:1.5 G5:.5 E5 - | G5:.5 -:.5 E5:.5 C5:.5 E5 F5:.5 G5:.5 | F5:.5 A5:.5 C6 A5 - | Bb5:.5 A5:.5 G5:.5 F5:.5 D5 F5 | E5:.5 F5:.5 G5 C5:.5 D5:.5 E5 | F5:1.5 C5:.5 F5 - | -:4' },
  },
  lead(put, n, s) { ocarina(put, n); if (s === 'A2' || s === 'A3') glock(put, n, n.d >= 1 || n.at % 1 === 0 ? 0.5 : 0.3, 12); if (s === 'B') { const third = n.m - (n.d >= 1.5 ? 0 : 99); if (third > 60) glock(put, n, 0.4, 12); } },
  back(b) {
    walk(b, 'bass', 41, 0.85); const B = b.section === 'B';
    strum(b, 'uke', 67, B ? [[0, 0.5], [1.5, 0.3, 1], [2, 0.42], [3.5, 0.3, 1]] : [[0, 0.42], [1, 0.62], [1.5, 0.3, 1], [2.5, 0.34, 1], [3, 0.62], [3.5, 0.3, 1]], B ? 0.8 : 0.32);
    if (b.first) { for (let i = 0; i < 8; i++) b.put('shake', 0, i / 2, 0.1, i % 2 ? 0.75 : 0.45); for (const at of B ? [3] : [1, 3]) b.put('tok', 0, at, 0.1, 0.7); b.put('thump', 0, 0, 0.2, 0.6); b.put('thump', 0, 2, 0.2, 0.4); }
    if (B) { const v = voicing(b.chord, 72, 4); [0.5, 1, 1.5, 2.5, 3, 3.5].filter((at) => at < b.beats).forEach((at, i) => b.put('marimba', v[i % v.length], at, 0.4, 0.42)); }
    if (b.section !== 'B' && [1, 3, 6].includes(b.bar) && b.first) { const v = voicing(b.chord, 84, 3); v.forEach((m, i) => b.put('marimba', m, 3 + i / 3 * 0.9, 0.3, 0.5)); } // a little answer whenever the tune takes a breath
    if (b.section === 'A3' && b.last && b.first) ['C6', 'A5', 'F5', 'A5', 'C6'].forEach((_, i) => b.put('glock', [84, 87, 91, 94, 96][i], 0.5 * i, 0.4, 0.42)); if (b.section === 'A3' && b.last && !b.first) b.put('glock', 93, 1, 1, 0.45);
  },
};

/** Xylophone and recorder tumbling over each other. */
const tumble = {
  id: 'tumble', title: '毛球滾滾', pets: ['dog', 'guinea'], note: '木琴和直笛，蹦蹦跳跳，最有精神', bpm: 138, beats: 4, swing: 0.55, form: ['A', 'A2', 'B', 'A2'],
  sections: {
    A: { chords: 'C | E7 | Am | Gm7 C7 | F | Fm6 | C/G A7 | D7 G7', tune: 'G5:.5 E5:.5 G5:.5 -:.5 E5:.5 G5:.5 C6 | B5:.5 G#5:.5 B5:.5 -:.5 E5 - | A5:.5 E5:.5 A5:.5 -:.5 C6:.5 B5:.5 A5 | G5 Bb5:.5 A5:.5 G5 E5 | F5:.5 A5:.5 C6:.5 -:.5 A5:.5 F5:.5 A5 | Ab5:.5 F5:.5 Ab5:.5 -:.5 C6 Ab5 | G5:.5 C6:.5 G5:.5 E5:.5 C#5:.5 E5:.5 G5 | F#5:.5 A5:.5 F#5:.5 D5:.5 G5 D5' },
    A2: { chords: 'C | E7 | Am | Gm7 C7 | F | Fm6 | C/G Am | Dm7 G7 | C | C', tune: 'G5:.5 E5:.5 G5:.5 -:.5 E5:.5 G5:.5 C6 | B5:.5 G#5:.5 B5:.5 -:.5 D6 - | C6:.5 B5:.5 A5:.5 -:.5 E5:.5 A5:.5 C6 | Bb5 A5:.5 G5:.5 E5 G5 | F5:.5 A5:.5 C6:.5 -:.5 A5:.5 F5:.5 A5 | Ab5:.5 F5:.5 Ab5:.5 -:.5 D6 C6 | G5 E5:.5 G5:.5 C6 A5 | F5:.5 A5:.5 F5:.5 D5:.5 B4 D5 | C5 G5 C6 - | -:4' },
    B: { chords: 'F | Em7 | Dm7 G7 | C6 | F | F#dim | C/G A7 | Dm7 G7', tune: 'A5 C6 A5:.5 G5:.5 F5 | G5 B5 G5:.5 E5:.5 D5 | F5:.5 E5:.5 D5:.5 F5:.5 B4 D5 | E5:1.5 G5:.5 C5 - | A5:.5 A5:.5 C6 A5 F5 | A5:.5 A5:.5 C6 A5 F#5 | G5 E5 C#5 E5 | D5:.5 F5:.5 A5:.5 F5:.5 G5 -' },
  },
  lead(put, n, s) { if (s === 'B') { recorder(put, n, 0.85); if (n.d >= 1) glock(put, n, 0.42, 12); } else { xylo(put, n, 0.85); if (s === 'A2') recorder(put, n, 0.6); if (n.at === 0) glock(put, n, 0.35, 12); } },
  back(b) {
    const r = low(b.chord.bass, 41), five = low((b.chord.root + (b.chord.name.includes('dim') ? 6 : 7)) % 12, 41), B = b.section === 'B', end = b.section === 'A2' && b.bar === 9; if (end) { if (b.first) { b.put('thump', 0, 0, 0.2, 0.7); [67, 71, 74, 77, 79].forEach((m, i) => b.put('marimba', m, 1.5 + i * 0.5, 0.3, 0.45)); b.put('bass', 43, 2, 0.8, 0.7); } return; } // one bar of G7 to roll back to the top
    b.put('bass', r, 0, 0.5, 0.95); b.put('bass', five, b.beats >= 4 ? 2 : 1, 0.5, 0.8); const v = voicing(b.chord, 65, 3), off = [0.5, 1, 1.5, 2.5, 3, 3.5];
    for (const at of B ? off : [1, 3].filter((x) => x < b.beats)) if (at < b.beats) v.forEach((m, i) => b.put(B ? 'marimba' : 'uke', m + (B ? 0 : 5 * 0), at + i * 0.012, 0.22, B ? (at % 1 ? 0.28 : 0.42) : 0.62)); if (b.beats === 2 && !B) v.forEach((m) => b.put('uke', m, 1, 0.22, 0.55));
    if (b.first) { b.put('thump', 0, 0, 0.2, 0.75); b.put('thump', 0, 2, 0.2, 0.6); for (const at of [1, 3]) b.put('clap', 0, at, 0.1, B ? 0.75 : 0.45); for (let i = 0; i < 8; i++) b.put('shake', 0, i / 2, 0.1, i % 2 ? 0.7 : 0.35); if (b.bar % 4 === 3) { b.put('tok', 0, 3, 0.1, 0.7); b.put('tok', 0, 3.5, 0.1, 0.9); } }
  },
};

/** A music-box waltz for a sleepy evening. */
const cozy = {
  id: 'cozy', title: '暖暖被窩', pets: ['koala', 'bear'], note: '音樂盒和豎琴的圓舞曲，最安靜，適合發呆', bpm: 104, beats: 3, form: ['A', 'A2', 'B', 'A2'],
  sections: {
    A: { chords: 'G | Bm/F# | Em7 | D | C | G/B | Am7 | D7', tune: 'D5 G5 B5 | A5:2 F#5 | G5 E5 G5 | F#5:2 D5 | E5 G5 C6 | B5:2 G5 | A5 B5:.5 A5:.5 G5 | A5:3' },
    A2: { chords: 'G | Bm/F# | Em7 | D | C | G/B | Am7 D7 | G', tune: 'D5 G5 B5 | D6:2 B5 | G5 B5 E6 | D6:2 A5 | C6 B5 G5 | D6:2 B5 | A5 G5 F#5 | G5:3' },
    B: { chords: 'C | D | Bm7 | Em | Am7 | B7 | C Cm6 | D7', tune: 'E5 G5 C6 | D6:1.5 C6:.5 A5 | B5:1.5 A5:.5 F#5 | G5:3 | C6 B5 A5 | B5:1.5 F#5:.5 D#5 | G5 C6 Eb6 | D6 C6 A5' },
  },
  lead(put, n, s, turn) { box(put, n, 0.85); if (s === 'B') ocarina(put, { ...n, m: n.m > 84 ? n.m - 12 : n.m }, 0.42); if (turn === 3) glock(put, n, 0.3, 12); },
  back(b) {
    const root = low(b.chord.bass, 43), v = voicing(b.chord, 64, 3); b.put('harp', root, 0, b.beats * 0.95, 0.85); if (b.first) b.put('bass', root, 0, 0.9, 0.35);
    if (b.section === 'B' || b.turn === 3) { const run = [v[0], v[1], v[2], v[0] + 12, v[2]]; for (let i = 0; i < Math.round(b.beats * 2) - 1; i++) b.put('harp', run[i % 5], (i + 1) / 2, 0.7, 0.4); } else for (let at = 1; at < b.beats; at++) v.forEach((m, i) => b.put('harp', m, at + i * 0.03, 0.8, 0.4));
    if (b.turn > 0 && b.first && b.bar % 2 === 0) b.put('bells', 0, 0, 0.1, 0.5); if (b.last && b.first) [0, 1, 2].forEach((i) => b.put('glock', 79 + [0, 7, 12][i] + (b.section === 'A' ? 7 - 12 : 0), 0.5 + i * 0.5, 0.5, 0.25));
  },
};
export const SONGS = [stroll, tumble, cozy];
