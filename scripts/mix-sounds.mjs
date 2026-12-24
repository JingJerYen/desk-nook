// Mixes the recordings in sounds/raw into public/sounds.json. Needs ffmpeg, so the result is committed and phones or CI never run this.
// Usage: node scripts/mix-sounds.mjs [folder for .wav files to listen to]
import { mkdirSync, writeFileSync } from 'node:fs';
import { RATE, curve, filter, loudness, mp3, read, soften, speed } from '../sounds/dsp.mjs';
import { SOUNDS } from '../sounds/mix.mjs';
const raw = {}, out = {}, wavs = process.argv[2], clip = (n) => (raw[n] ??= read(`sounds/raw/${n}.mp3`)); let bad = 0; if (wavs) mkdirSync(wavs, { recursive: true });
function whistle({ hz, secs }) { let a = 0; return Float32Array.from({ length: secs * RATE }, (_, i) => { const u = i / (secs * RATE); a += (2 * Math.PI * curve(hz, u) * (1 + 0.012 * Math.sin(i / RATE * 40))) / RATE; return Math.sin(a) + 0.12 * Math.sin(2 * a) + 0.04 * (Math.random() * 2 - 1); }); }
/** A cat's throat flutters about 25 times a second, a little stronger breathing out than in. Silent at both ends, so it loops cleanly. */
function purr({ beat, secs }) { let l = 0, a = 0; return Float32Array.from({ length: secs * RATE }, (_, i) => { const t = i / RATE, half = t < secs / 2, u = (t % (secs / 2)) / (secs / 2); a += (beat * (half ? 1 : 0.9)) / RATE; const p = a % 1; l += (Math.random() * 2 - 1 - l) * 0.25; return (l + 0.5 * Math.sin(2 * Math.PI * 430 * p * 0.04) * Math.exp(-p * 9)) * Math.exp(-p * 5) * Math.sin(Math.PI * u) ** 0.5 * (half ? 1 : 0.7); }); }
const MADE = { whistle, purr };
function layer([name, o]) {
  let x = MADE[name] ? MADE[name](o) : speed(clip(name).slice((o.from ?? 0) * RATE, o.to ? o.to * RATE : undefined), o.rate ?? 1);
  if (o.low) x = filter(x, 'low', o.low); if (o.high) x = filter(x, 'high', o.high); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v));
  const up = (o.up ?? 0.002) * RATE, down = (o.down ?? 0.02) * RATE; return { at: Math.round((o.at ?? 0) * RATE), x: x.map((v, i) => (v / top) * (o.gain ?? 1) * Math.min(1, i / up, (x.length - i) / down) * (o.trill ? 1 - o.trill[1] * (0.5 + 0.5 * Math.cos((2 * Math.PI * o.trill[0] * i) / RATE)) : 1)) };
}
for (const [name, { loud, takes }] of Object.entries(SOUNDS)) out[name] = takes.map((t, k) => {
  const ls = t.map(layer), mix = new Float32Array(Math.max(...ls.map((l) => l.at + l.x.length))); for (const l of ls) l.x.forEach((v, i) => (mix[l.at + i] += v));
  let x = mix; for (let i = 0; i < 4; i++) { const g = 10 ** ((loud - loudness(x)) / 20); x = soften(x.map((v) => v * g)); } // twice round, because rounding peaks off costs a little loudness
  const got = loudness(x), off = Math.abs(got - loud) > 1.5; if (off) bad++; console.log(`${off ? 'OFF' : 'ok '} ${name}-${k + 1}`.padEnd(24), `${(x.length / RATE).toFixed(2)}s  ${got.toFixed(1)} dB (want ${loud})  peak ${x.reduce((m, v) => Math.max(m, Math.abs(v)), 0).toFixed(2)}`);
  if (wavs) { const d = Buffer.alloc(44 + x.length * 2); d.write('RIFF'); d.writeUInt32LE(36 + x.length * 2, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22); d.writeUInt32LE(RATE, 24); d.writeUInt32LE(RATE * 2, 28); d.writeUInt16LE(2, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => d.writeInt16LE(Math.round(v * 32767), 44 + i * 2)); writeFileSync(`${wavs}/${name}-${k + 1}.wav`, d); }
  return mp3(x).toString('base64');
});
const s = JSON.stringify(out); writeFileSync('public/sounds.json', s); console.log(`${Object.values(out).flat().length} takes, ${(s.length / 1024).toFixed(0)} KB`); if (bad) { console.log(`${bad} takes miss their loudness`); process.exitCode = 1; }
