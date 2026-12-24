// Plays the recipes: one speaker, a mute switch, gentle limiting, and the purr that follows your finger.
import type { Species } from '../pets/species';
import { T } from '../tuning';
import { SOUNDS, VOICE, type Sfx } from './recipes';
/** Too low to be mistaken for a bag. Three pigs running would otherwise keep the microphone covered for good. */
const DULL = new Set(['land', 'bounce', 'thud', 'pop', 'tap', 'bubble']);
export class Sound {
  private c: AudioContext | null = null; private master: GainNode | null = null; private purrGain: GainNode | null = null; private lastAt: Partial<Record<string, number>> = {};
  /** Tells the microphone to look away for a moment, so the game never hears itself. */
  onPlay: (seconds: number) => void = () => {};
  /** What was played, newest last. Lets the headless checks "hear". */
  readonly log: string[] = [];
  constructor(public on: boolean) { const wake = () => void this.wake(); for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) void this.c?.suspend(); else if (this.on) void this.c?.resume(); }); }

  /** Browsers only allow sound after a touch, so the speaker is built on the first one. */
  private async wake(): Promise<void> {
    if (!this.on || typeof AudioContext === 'undefined') return;
    if (!this.c) { const c = (this.c = new AudioContext({ latencyHint: 'interactive' })), lim = c.createDynamicsCompressor(); this.master = c.createGain(); this.master.gain.value = T.VOLUME; lim.threshold.value = -14; lim.ratio.value = 6; this.master.connect(lim).connect(c.destination); }
    if (this.c.state === 'suspended') await this.c.resume().catch(() => {});
  }
  set(on: boolean): void { this.on = on; if (on) void this.wake(); else { this.purr(false); void this.c?.suspend(); } }
  /** `every` is the shortest gap in seconds, for sounds triggered by continuous movement. */
  play(name: Sfx, every = 0.03): void { this.run(name, SOUNDS[name], every); }
  voice(s: Species, high = 1): void { this.run(`voice:${s}`, VOICE[s], 0.25, high); }
  private run(name: string, make: (c: BaseAudioContext, o: AudioNode, t: number, p: number) => void, every: number, high = 1): void {
    if (!this.on) return; const now = performance.now() / 1000; if (now - (this.lastAt[name] ?? -9) < every) return; this.lastAt[name] = now; this.log.push(name); if (this.log.length > 200) this.log.shift();
    if (!this.c || this.c.state !== 'running') return; if (!DULL.has(name)) this.onPlay(name.startsWith('voice') ? 0.6 : 0.3); make(this.c, this.master!, this.c.currentTime + 0.005, high * (0.95 + Math.random() * 0.1));
  }
  /** A looping purr that fades in and out; pitched up so small phone speakers can carry it. */
  purr(on: boolean): void {
    const c = this.c; if (!c || c.state !== 'running') return;
    if (!this.purrGain) {
      if (!on) return; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let low = 0; for (let i = 0; i < d.length; i++) { const t = i / c.sampleRate; low += (Math.random() * 2 - 1 - low) * 0.06; d[i] = low * (0.25 + 0.75 * Math.max(0, Math.sin(2 * Math.PI * 24 * t)) ** 2) * (0.75 + 0.25 * Math.sin(2 * Math.PI * 0.5 * t)); }
      const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = 0.7; this.purrGain = c.createGain(); this.purrGain.gain.value = 0; s.connect(f).connect(this.purrGain).connect(this.master!); s.start();
    }
    this.purrGain.gain.setTargetAtTime(on && this.on ? 1.1 : 0, c.currentTime, on ? 0.12 : 0.25);
  }
}
