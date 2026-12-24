// Renders every sound offline and measures it: nothing silent, nothing clipping, nothing droning on.
// Usage: node scripts/check-sound.mjs [folder for .wav files]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright'), out = process.argv[2];
const js = (await build({ stdin: { contents: "import {SOUNDS,VOICE} from './src/audio/recipes';window.all={...SOUNDS,...Object.fromEntries(Object.entries(VOICE).map(([k,v])=>['voice-'+k,v]))}", resolveDir: '.', loader: 'ts' }, bundle: true, format: 'iife', write: false })).outputFiles[0].text;
const b = await chromium.launch(), p = await b.newPage(); await p.goto('about:blank'); await p.addScriptTag({ content: js });
const res = await p.evaluate(async () => { const R = {}; for (const [k, f] of Object.entries(window.all)) { const c = new OfflineAudioContext(1, 44100 * 2.6, 44100); f(c, c.destination, 0.01, 1); R[k] = Array.from((await c.startRendering()).getChannelData(0), (v) => Math.round(v * 32767)); } return R; }); await b.close();
if (out) mkdirSync(out, { recursive: true });
let bad = 0; for (const [k, d] of Object.entries(res)) {
  const peak = Math.max(...d.map(Math.abs)) / 32767, last = d.findLastIndex((v) => Math.abs(v) > 60) / 44100; let cross = 0, side = 0, first = -1, end = 0; const gate = peak * 32767 * 0.1; d.forEach((v, i) => { const now = v > gate ? 1 : v < -gate ? -1 : side; if (now !== side) { if (side) cross++; if (first < 0) first = i; end = i; side = now; } });
  const ok = peak > 0.02 && peak < 0.75 && last < 2.5; if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${k.padEnd(16)} peak ${peak.toFixed(2)}  length ${last.toFixed(2)}s  ~${Math.round((cross / Math.max(1, end - first)) * 22050)} Hz`);
  if (out) { const w = Buffer.alloc(44 + d.length * 2); w.write('RIFF', 0); w.writeUInt32LE(36 + d.length * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(44100, 24); w.writeUInt32LE(88200, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(d.length * 2, 40); d.forEach((v, i) => w.writeInt16LE(Math.max(-32768, Math.min(32767, v)), 44 + i * 2)); writeFileSync(`${out}/${k}.wav`, w); }
}
assert.equal(bad, 0);
