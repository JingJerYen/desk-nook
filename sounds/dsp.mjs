// The audio maths behind the mix: read a recording, change its speed along a curve, filter, fade, and measure loudness.
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export const RATE = 44100;
export function read(file) { const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); if (r.status) throw new Error(`${file}: ${r.stderr}`); return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length)); }
/** Goes through a real file: only then does ffmpeg write the header that lets players skip the encoder's 30 ms of leading silence. */
export function mp3(x) { const f = join(tmpdir(), `desk-nook-${process.pid}.mp3`), r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', f], { input: Buffer.from(x.buffer, x.byteOffset, x.byteLength) }); if (r.status) throw new Error(String(r.stderr)); const d = readFileSync(f); rmSync(f); return d; }
/** Reads [[position 0..1, value], ...] at a position, blending smoothly between points. A plain number is constant. */
export function curve(c, u) { if (typeof c === 'number') return c; if (u <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (u <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i], k = (u - a) / (b - a), s = k * k * (3 - 2 * k); return x + (y - x) * s; } return c.at(-1)[1]; }
/** Playing faster raises pitch and shrinks the throat together, which is exactly what makes an animal sound small. */
export function speed(x, rate) { const out = []; let p = 0; while (p < x.length - 2) { const i = p | 0, f = p - i, a = x[i - 1] ?? x[i], b = x[i], c = x[i + 1], d = x[i + 2] ?? c; out.push(b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))); p += curve(rate, p / x.length); } return Float32Array.from(out); }
export function filter(x, type, hz, q = 0.707) {
  const w = (2 * Math.PI * Math.min(hz, RATE * 0.45)) / RATE, cs = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2; const a0 = 1 + al;
  if (type === 'low') { b1 = 1 - cs; b0 = b2 = b1 / 2; } else if (type === 'high') { b1 = -1 - cs; b0 = b2 = -b1 / 2; } else { b0 = al; b1 = 0; b2 = -al; }
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 + 2 * cs * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}
/** Loudest 50 ms as heard from a phone: tiny speakers drop what lies under 500 Hz, ears favour 2 to 5 kHz. In dB. */
export function loudness(x) {
  let y = filter(filter(x, 'high', 550), 'high', 500); const lift = filter(y, 'band', 3200, 0.8); y = y.map((v, i) => v + lift[i] * 0.35); const n = Math.round(RATE * 0.05); let s = 0, best = 0;
  for (let i = 0; i < y.length + n; i++) { s += (y[i] ?? 0) ** 2 - (y[i - n] ?? 0) ** 2; if (s > best) best = s; } return 10 * Math.log10(best / n + 1e-12);
}
/** Rounds off peaks softly instead of clipping them. */
export const soften = (x, top = 0.92) => x.map((v) => { const a = Math.abs(v), k = top * 0.6; return a <= k ? v : Math.sign(v) * (k + (top - k) * Math.tanh((a - k) / (top - k))); });
function fft(re, im, back) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len *= 2) for (let k = 0; k < len / 2; k++) { const a = ((back ? 2 : -2) * Math.PI * k) / len, c = Math.cos(a), s = Math.sin(a); for (let i = k; i < n; i += len) { const j = i + len / 2, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } }
/** Keeps the voice and drops the room: whatever does not stand out from its neighbours in pitch is turned down. Only for clear, sung calls. */
export function clean(x, strength = 4) {
  const N = 1024, H = 256, win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)), y = new Float32Array(x.length + N), before = new Float64Array(N / 2 + 1).fill(0.05);
  for (let at = -N + H; at < x.length; at += H) {
    const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (x[at + i] ?? 0) * win[i]; fft(re, im); const m = re.slice(0, N / 2 + 1).map((r, i) => Math.hypot(r, im[i]));
    for (let k = 0; k <= N / 2; k++) { const near = m.slice(Math.max(0, k - 11), k + 12).sort(), floor = near[near.length >> 1] * strength; let g = m[k] ** 2 / (m[k] ** 2 + floor ** 2 + 1e-12); g = Math.max(0.04, 0.6 * g + 0.4 * before[k]); before[k] = g; re[k] *= g; im[k] *= g; if (k && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; } }
    fft(re, im, true); for (let i = 0; i < N; i++) if (at + i >= 0) y[at + i] += (re[i] / N) * win[i] / 1.5;
  } return y.subarray(0, x.length);
}
