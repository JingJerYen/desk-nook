// Plays the songs in music/ into public/music/*.mp3 for the game. Needs ffmpeg, so the result is committed and phones or CI never run this.
// Usage: node scripts/mix-music.mjs [song id, or "index" to rewrite only index.json]
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { RATE, perform, render, soften } from '../music/band.mjs';
import { SONGS } from '../music/songs.mjs';
import { filter } from '../sounds/dsp.mjs';
/** How it reaches the ear from a phone: tiny speakers drop the low half, ears favour the middle. The same weighting as loudness() uses for single sounds. */
const phone = (x) => { const y = filter(filter(x, 'high', 550), 'high', 500), up = filter(y, 'band', 3200, 0.8); return y.map((v, i) => v + 0.35 * up[i]); };
const PAD = 0.25, only = process.argv[2], NAME = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; mkdirSync('public/music', { recursive: true });
const index = SONGS.map((s) => { const { secs } = perform(s); return { id: s.id, title: s.title, note: s.note, pets: s.pets, start: PAD, end: +(PAD + secs).toFixed(6) }; }); writeFileSync('public/music/index.json', JSON.stringify(index, null, 1));
for (const s of SONGS) {
  if (only && s.id !== only) continue; const { events, secs, bars, lead } = perform(s); let [l, r] = render(events, secs);
  const odd = lead.filter((n) => n.at % 1 === 0 && n.d >= 1 && ![...n.chord.tones, (n.chord.root + 2) % 12, (n.chord.root + 9) % 12].includes(n.m % 12)); // long notes that rub against their chord
  const rms = Math.sqrt([l, r].reduce((a, x) => a + phone(x).reduce((q, v) => q + v * v, 0), 0) / 2 / l.length), g = 10 ** (-24 / 20) / rms; [l, r] = [l, r].map((x) => soften(x.map((v) => v * g), 0.95));
  const pad = Math.round(PAD * RATE), n = l.length, all = new Float32Array((n + 2 * pad) * 2); for (let i = 0; i < n + 2 * pad; i++) { const k = (i - pad + n) % n; all[i * 2] = l[k]; all[i * 2 + 1] = r[k]; } // a little of the loop on both sides, so the jump back never lands on the encoder's own silence
  const f = `public/music/${s.id}.mp3`, run = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', f], { input: Buffer.from(all.buffer), maxBuffer: 1 << 28 }); if (run.status) throw new Error(String(run.stderr));
  const peak = Math.max(...[l, r].map((x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  console.log(`${s.id}: ${bars} bars, ${secs.toFixed(1)} s, ${events.length} notes, peak ${peak.toFixed(2)}, tune ${Math.min(...lead.map((n) => n.m))}-${Math.max(...lead.map((n) => n.m))}${odd.length ? `, rubs: ${odd.map((n) => `bar ${n.bar + 1} ${NAME[n.m % 12]} on ${n.chord.name}`).join('; ')}` : ''}`);
}
