// The band: reads a song, lets each instrument play its part from recorded notes, and mixes it into one seamless loop.
import { existsSync, readdirSync } from 'node:fs';
import { RATE, filter, read, soften } from '../sounds/dsp.mjs';
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, bend = (t) => (t === '#' ? 1 : t === 'b' ? -1 : 0);
export const midi = (n) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) throw new Error(`not a note: ${n}`); return 12 * (+m[3] + 1) + STEP[m[1]] + bend(m[2]); };
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim: [0, 3, 6, 9], sus: [0, 5, 7, 10], add9: [0, 4, 7, 14] };
/** 'Am7/G' becomes its notes and its bass. */
export function chord(name) { const m = /^([A-G])([#b]?)([a-z0-9]*)(?:\/([A-G])([#b]?))?$/.exec(name); if (!m || !(m[3] in KIND)) throw new Error(`not a chord: ${name}`); const root = STEP[m[1]] + bend(m[2]); return { name, root: (root + 12) % 12, tones: KIND[m[3]].map((i) => (root + i + 12) % 12), bass: ((m[4] ? STEP[m[4]] + bend(m[5]) : root) + 12) % 12 }; }
/** 'A5:.5 -:.5 F5' with bars split by |. A note without a length lasts one beat. */
export function tune(text, beats) { let bar = 0; const out = []; for (const b of text.split('|')) { let at = 0; for (const w of b.trim().split(/\s+/)) { const [n, len] = w.split(':'), d = len ? +len : 1; if (n !== '-') out.push({ bar, at, d, m: midi(n) }); at += d; } if (Math.abs(at - beats) > 1e-6) throw new Error(`bar ${bar + 1} has ${at} beats, not ${beats}: ${b}`); bar++; } return { notes: out, bars: bar }; }
/** The chord's notes nearest to a height, so hands move as little as possible from chord to chord. */
export function voicing(c, near, count = 3) { if (c.name.includes('maj7') && count > 3) count = 3; /* root and seventh side by side would growl */ const v = c.tones.slice(c.tones.length > 3 && count === 3 ? 1 : 0).map((t) => t + 12 * Math.round((near - t) / 12)); return v.sort((a, b) => a - b).slice(0, count); }
export const low = (pc, floor) => floor + ((pc - floor) % 12 + 12) % 12;

const notes = {}, clips = {};
for (const f of existsSync('music/notes') ? readdirSync('music/notes') : []) { const [, i, m] = /^(\w+)-(\d+)\.mp3$/.exec(f); (notes[i] ??= []).push(+m); }
const clip = (n) => (clips[n] ??= read(`music/notes/${n}.mp3`));
/** How each instrument sits: loudness, place between the ears, how much room it gets, how it lets go. */
const SEAT = {
  ocarina: { gain: 0.74, pan: 0, room: 0.3, off: 0.09, soft: 0.02 }, recorder: { gain: 0.6, pan: 0.12, room: 0.28, off: 0.06, soft: 0.01 }, glock: { gain: 0.46, pan: 0.3, room: 0.35, ring: true }, box: { gain: 0.55, pan: -0.05, room: 0.35, ring: true },
  marimba: { gain: 1.05, pan: -0.28, room: 0.2, ring: true }, xylo: { gain: 0.6, pan: 0.18, room: 0.2, ring: true }, harp: { gain: 1.05, pan: -0.2, room: 0.25, off: 0.5 }, uke: { gain: 0.56, pan: 0.32, room: 0.14, off: 0.12 }, bass: { gain: 0.95, pan: 0, room: 0.06, off: 0.12 },
  shake: { gain: 0.34, pan: 0.4, room: 0.08, ring: true }, tok: { gain: 0.6, pan: -0.4, room: 0.2, ring: true }, clap: { gain: 0.62, pan: 0.1, room: 0.3, ring: true }, thump: { gain: 0.9, pan: 0, room: 0.05, ring: true }, bells: { gain: 0.34, pan: -0.35, room: 0.2, ring: true },
};
/** Returns the sound of one note. A few instruments are borrowed: the bass is a marimba, the music box a single recorded comb tooth. */
function voice(inst, m, hit) {
  if (['shake', 'tok', 'clap', 'thump', 'bells'].includes(inst)) { const n = notes[inst].length; return { x: clip(`${inst}-${(hit % n) + 1}`), rate: 1 }; }
  if (inst === 'box') return { x: read1(), rate: 2 ** ((m - 79) / 12) }; const from = inst === 'bass' ? 'marimba' : inst, best = notes[from].reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); return { x: clip(`${from}-${best}`), rate: 2 ** ((m - best) / 12) };
}
let tooth; const read1 = () => (tooth ??= (() => { const x = read('sounds/raw/musicbox-g5.mp3').slice(0.15 * RATE, 1.6 * RATE); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return x.map((v, i) => (v / p) * 0.6 * Math.min(1, i / 40, (x.length - i) / (0.5 * RATE))); })());

/** Events are { inst, m, t, d, v }: note, start and length in seconds, strength 0 to 1. */
export function render(events, secs) {
  const L = Math.round(secs * RATE), tail = 4 * RATE, bus = [new Float32Array(L + tail), new Float32Array(L + tail)], send = [new Float32Array(L + tail), new Float32Array(L + tail)]; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, hits = {};
  for (const e of events) {
    const s = SEAT[e.inst], hit = (hits[e.inst] = (hits[e.inst] ?? -1) + 1), { x, rate } = voice(e.inst, e.m, hit), late = e.exact ? 0 : (rnd() - 0.4) * 0.012, from = Math.max(0, Math.round((e.t + late) * RATE)), keep = s.ring ? x.length / rate : Math.min(x.length / rate, (e.d + s.off) * RATE), off = (s.off ?? 0.01) * RATE, up = (s.soft ?? 0.0005) * RATE, g = s.gain * (e.v ?? 0.8) * (0.93 + rnd() * 0.14), a = ((s.pan + 1) * Math.PI) / 4, gl = g * Math.cos(a), gr = g * Math.sin(a);
    for (let i = 0; i < keep && from + i < L + tail; i++) { const p = i * rate, k = p | 0, f = p - k; if (k + 1 >= x.length) break; const v = (x[k] + (x[k + 1] - x[k]) * f) * Math.min(1, i / up, (keep - i) / off); const j = from + i; bus[0][j] += v * gl; bus[1][j] += v * gr; send[0][j] += v * gl * s.room; send[1][j] += v * gr * s.room; }
  }
  const wet = room(send[0], send[1]); let out = [0, 1].map((c) => { const y = new Float32Array(L); for (let i = 0; i < L + tail; i++) y[i % L] += bus[c][i] + wet[c][i]; return y; }); // the tail of the last bar rings on into the first
  return out;
}
/** A small wooden room: eight crossed delays that lose their high notes as they fade. */
function room(l, r) {
  const n = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((v) => Math.round(v * 1.35)), lines = n.map((k) => new Float32Array(k)), dull = new Float32Array(8), at = new Int32Array(8), wl = new Float32Array(l.length), wr = new Float32Array(l.length), hl = filter(l, 'high', 260), hr = filter(r, 'high', 260), g = 0.8;
  for (let i = 0; i < l.length; i++) { let sum = 0; const o = new Array(8); for (let k = 0; k < 8; k++) { o[k] = lines[k][at[k]]; dull[k] += (o[k] - dull[k]) * 0.45; sum += dull[k]; } sum *= 0.25; for (let k = 0; k < 8; k++) { lines[k][at[k]] = (k % 2 ? hr[i] : hl[i]) + (dull[k] - sum) * g; at[k] = (at[k] + 1) % n[k]; } wl[i] = (o[0] + o[2] - o[4] + o[6]) * 0.5; wr[i] = (o[1] - o[3] + o[5] + o[7]) * 0.5; } return [wl, wr];
}
/** Turns a song into events. Each bar's arranger places notes in beats; swing and seconds are worked out here. */
export function perform(song) {
  const ev = [], beat = 60 / song.bpm, sw = song.swing ?? 0.5, warp = (b) => { const i = Math.floor(b + 1e-6), f = b - i; return i + (f < 0.5 ? f * 2 * sw : sw + (f - 0.5) * 2 * (1 - sw)); }; let bar0 = 0; const lead = [];
  song.form.forEach((name, turn) => {
    const s = song.sections[name], t = tune(s.tune, song.beats), bars = s.chords.split('|').map((b) => b.trim().split(/\s+/).map(chord)); if (bars.length !== t.bars) throw new Error(`${song.id} ${name}: ${bars.length} bars of chords, ${t.bars} of tune`);
    const put = (inst, m, bar, at, d, v = 0.7) => { const a = warp((bar0 + bar) * song.beats + at), b = warp((bar0 + bar) * song.beats + at + d); ev.push({ inst, m, t: a * beat, d: (b - a) * beat, v }); };
    for (const n of t.notes) { const c = bars[n.bar], ch = c[Math.min(c.length - 1, Math.floor((n.at / song.beats) * c.length))]; lead.push({ ...n, bar: bar0 + n.bar, chord: ch }); song.lead(put, n, name, turn); }
    bars.forEach((c, bar) => c.forEach((ch, k) => song.back({ put: (inst, m, at, d, v) => put(inst, m, bar, at + (k * song.beats) / c.length, d, v), chord: ch, next: (c[k + 1] ?? bars[bar + 1]?.[0] ?? chord(song.sections[song.form[(turn + 1) % song.form.length]].chords.trim().split(/[\s|]+/)[0])), beats: song.beats / c.length, bar, first: k === 0, section: name, turn, last: bar === bars.length - 1 }))); bar0 += bars.length;
  });
  return { events: ev, secs: bar0 * song.beats * beat, bars: bar0, lead };
}
export { RATE, soften };
