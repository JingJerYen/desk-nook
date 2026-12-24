// Plays every recording through the game's own loudspeaker chain, offline, and measures what a phone would be sent.
// Usage: node scripts/check-sound.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { RATE, loudness } from '../sounds/dsp.mjs';
import { SOUNDS } from '../sounds/mix.mjs';
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright'), read = (f) => JSON.parse(readFileSync(`public/${f}.json`, 'utf8')), game = read('sounds'), all = read('listen');
const js = (await build({ stdin: { contents: "import {speaker} from './src/audio/speaker';window.speaker=speaker", resolveDir: '.', loader: 'ts' }, bundle: true, format: 'iife', write: false })).outputFiles[0].text;
const b = await chromium.launch(), p = await b.newPage(); await p.goto('about:blank'); await p.addScriptTag({ content: js });
const res = await p.evaluate(async ([all, rate]) => { // each sound waits half a second, as the limiter needs a moment to settle, which in the game it has long had
  return Promise.all(all.map(async ({ data: b64 }) => { const buf = await new OfflineAudioContext(1, 1, rate).decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer), c = new OfflineAudioContext(1, Math.ceil((buf.duration + 0.6) * rate), rate), s = c.createBufferSource(); s.buffer = buf; s.connect(window.speaker(c)); s.start(0.5); return Array.from((await c.startRendering()).getChannelData(0).subarray(rate / 2), (v) => Math.round(v * 32767)); })); }, [all, RATE]); await b.close();
let bad = 0; const names = Object.keys(SOUNDS), stale = 'public/*.json is out of date: run node scripts/mix-sounds.mjs';
assert.deepEqual(all.map((t) => t.id), names.flatMap((n) => Object.keys({ ...SOUNDS[n].takes, ...SOUNDS[n].maybe })), stale); assert.deepEqual(game, Object.fromEntries(names.map((n) => [n, all.filter((t) => t.sound === n && t.state !== 'maybe').map((t) => t.data)])), stale);
for (const [i, d] of res.entries()) {
  const { id, sound: k } = all[i], x = Float32Array.from(d, (v) => v / 32767), peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), loud = loudness(x), begins = x.findIndex((v) => Math.abs(v) > peak * 0.1) / RATE, ok = peak < 0.99 && Math.abs(loud - SOUNDS[k].loud) < 2.5 && begins < (k.startsWith('purr') || k === 'snore' ? 0.3 : 0.09);
  if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${id.padEnd(20)} ${loud.toFixed(1)} dB on a phone (want ${SOUNDS[k].loud})  peak ${peak.toFixed(2)}  starts ${Math.round(begins * 1000)} ms  length ${(x.length / RATE - 0.1).toFixed(2)}s`);
}
assert.equal(bad, 0);
