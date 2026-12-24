// Listens for a rustling bag through the microphone. Sound is measured and forgotten on the spot: never stored, never sent.
import { T } from '../tuning';

/** Decides how bag-like a moment of sound is. A bag is a spray of tiny high crackles; speech and hum live lower and hold steady. */
export class RustleMeter {
  private floor = 0.02; private last = 0; private level = 0;
  /** `high` and `low` are average loudness (0..1) above and below roughly 3 kHz. Returns 0..1. */
  feed(high: number, low: number, dt: number): number {
    const jump = Math.abs(high - this.last); this.last = high; const crisp = high > this.floor + T.EAR_OVER_NOISE && high > low * T.EAR_HIGH_SHARE;
    this.floor = Math.min(T.EAR_FLOOR_MAX, this.floor + (high - this.floor) * (1 - Math.exp(-dt * (high < this.floor ? 4 : 0.02)))); // learns the room quickly when it gets quieter, very slowly when louder, or a long rub would pass for the room itself
    const now = crisp ? Math.min(1, 0.35 + jump * T.EAR_FLICKER) : 0; this.level += (now - this.level) * (1 - Math.exp(-dt * 7)); return this.level > 0.15 ? this.level : 0;
  }
}
export class Ear {
  private stream: MediaStream | null = null; private c: AudioContext | null = null; private node: AnalyserNode | null = null; private data = new Uint8Array(0); private meter = new RustleMeter(); private deaf = 0;
  get on(): boolean { return !!this.stream; }
  async open(): Promise<void> {
    const ask = navigator.mediaDevices?.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (!ask) throw new Error('no microphone');
    let waiting = true; void ask.then((late) => { if (!waiting) for (const t of late.getTracks()) t.stop(); }, () => {}); // a yes that comes after we gave up must not leave the microphone open
    try { this.stream = await Promise.race([ask, new Promise<never>((_, no) => setTimeout(() => no(new Error('microphone question never answered')), T.EAR_PATIENCE * 1000))]); } finally { waiting = false; } const s = this.stream, c = (this.c = new AudioContext()); await c.resume(); const n = (this.node = c.createAnalyser()); n.fftSize = 1024; n.smoothingTimeConstant = 0.1; n.minDecibels = -95; n.maxDecibels = -25; this.data = new Uint8Array(n.frequencyBinCount); c.createMediaStreamSource(s).connect(n);
  }
  close(): void { for (const t of this.stream?.getTracks() ?? []) t.stop(); void this.c?.close(); this.stream = null; this.c = null; this.node = null; }
  /** Ignore what comes in for a moment: the phone is making a noise itself. */
  cover(seconds: number): void { this.deaf = Math.max(this.deaf, seconds); }
  hear(dt: number): number {
    if (!this.node || !this.c) return 0; if (this.deaf > 0) { this.deaf -= dt; return 0; } this.node.getByteFrequencyData(this.data);
    const hz = this.c.sampleRate / 1024, part = (a: number, b: number) => { let s = 0, n = 0; for (let i = Math.ceil(a / hz); i < Math.min(this.data.length, b / hz); i++) { s += this.data[i]; n++; } return n ? s / n / 255 : 0; };
    return this.meter.feed(part(3000, 10000), part(150, 2500), dt);
  }
}
