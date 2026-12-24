// Plays the recordings: picks a take, varies its pitch a little, and runs the purr that follows your finger.
import type { Species } from '../pets/species';
import { T } from '../tuning';
import type { Sfx } from './names';
import { speaker } from './speaker';
/** Too low to be mistaken for a bag. Three pigs running would otherwise keep the microphone covered for good. */
const DULL = new Set(['land', 'bounce', 'thud', 'bubble']);
export class Sound {
  private c: AudioContext | null = null; private out: GainNode | null = null; private purrs: Record<string, GainNode> = {}; private lastAt: Partial<Record<string, number>> = {}; private lastTake: Partial<Record<string, number>> = {};
  private takes: Record<string, AudioBuffer[]> = {}; readonly ready: Promise<void>;
  /** Tells the microphone to look away for a moment, so the game never hears itself. */
  onPlay: (seconds: number) => void = () => {};
  /** Music shares this loudspeaker; it keeps it awake even when the sound effects are off. */
  music = false; onWake: () => void = () => {};
  setMusic(on: boolean): void { this.music = on; if (on) void this.wake(); else this.rest(); }
  /** With nothing left to play, the loudspeaker goes to sleep and stops using the battery. */
  private rest(): void { setTimeout(() => { if (!this.on && !this.music) void this.c?.suspend(); }, T.MUSIC_FADE_OUT * 2000); }
  get line(): { c: AudioContext; out: AudioNode } | null { return this.c && this.out ? { c: this.c, out: this.out } : null; }
  /** What was played, newest last. Lets the headless checks "hear". */
  readonly log: string[] = [];
  constructor(public on: boolean) {
    const wake = () => void this.wake(); for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, { passive: true, capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) void this.c?.suspend(); else if (this.on || this.music) void this.c?.resume(); }); this.ready = this.load().catch(() => {}); // no sounds is a quieter game, not a broken one
  }
  /** Unpacks everything ahead of the first touch; an offline context may do that, only playing needs a finger. */
  private async load(): Promise<void> {
    const pack = (await (await fetch('sounds.json')).json()) as Record<string, string[]>, c = new OfflineAudioContext(1, 1, 44100);
    await Promise.all(Object.entries(pack).map(async ([name, list]) => { this.takes[name] = await Promise.all(list.map((b64) => c.decodeAudioData(Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0)).buffer))); }));
  }
  /** Browsers only allow sound after a touch, so the speaker is built on the first one. */
  private async wake(): Promise<void> {
    if ((!this.on && !this.music) || typeof AudioContext === 'undefined') return; if (!this.c) { this.c = new AudioContext({ latencyHint: 'interactive' }); this.out = speaker(this.c); }
    if (this.c.state === 'suspended') await this.c.resume().catch(() => {}); this.onWake();
  }
  set(on: boolean): void { this.on = on; if (on) void this.wake(); else { this.purr(false); this.rest(); } }
  /** `every` is the shortest gap in seconds, for sounds triggered by continuous movement. */
  play(name: Sfx, every = 0.03): void { this.run(name, every); }
  voice(s: Species, high = 1): void { this.run(`voice-${s}`, 0.25, high); }
  private run(name: string, every: number, high = 1): void {
    if (!this.on) return; const now = performance.now() / 1000; if (now - (this.lastAt[name] ?? -9) < every) return; this.lastAt[name] = now; this.log.push(name); if (this.log.length > 200) this.log.shift();
    const list = this.takes[name], c = this.c; if (!list || !c || c.state !== 'running') return; let k = Math.floor(Math.random() * list.length); if (k === this.lastTake[name]) k = (k + 1) % list.length; this.lastTake[name] = k; // never the same take twice running
    const s = c.createBufferSource(), tune = name === 'sticker' || name === 'finish' || name === 'catch' ? 0 : list.length > 1 ? T.VOICE_WANDER : T.VOICE_WANDER * 2; s.buffer = list[k]; s.playbackRate.value = high * (1 + (Math.random() * 2 - 1) * tune); s.connect(this.out!); s.start(); // melodies stay in tune
    if (!DULL.has(name)) this.onPlay(list[k].duration / s.playbackRate.value + 0.12);
  }
  /** The purr loops while a finger strokes, fading in and out. Cats and guinea pigs each have their own. */
  purr(on: boolean, s: Species = 'cat'): void {
    const c = this.c, name = s === 'guinea' ? 'purr-guinea' : 'purr', b = this.takes[name]?.[0]; if (!c || c.state !== 'running') return;
    if (on && b && !this.purrs[name]) { const n = c.createBufferSource(), g = (this.purrs[name] = c.createGain()); n.buffer = b; n.loop = true; n.loopStart = 0.05; n.loopEnd = b.duration - 0.05; g.gain.value = 0; n.connect(g).connect(this.out!); n.start(); }
    for (const [k, g] of Object.entries(this.purrs)) g.gain.setTargetAtTime(on && this.on && k === name ? 1 : 0, c.currentTime, on ? 0.12 : 0.25);
  }
}
