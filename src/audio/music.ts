// The theme song at home. It fades out when a pet goes onto the desk or the koala needs quiet, and picks up where it left off.
import { T } from '../tuning';
import type { Sound } from './sound';
interface Song { id: string; title: string; start: number; end: number }
export const THEME = 'stroll';
export class Music {
  private buffer: AudioBuffer | null = null; private song: Song | null = null; private asked = false; private playing: { s: AudioBufferSourceNode; g: GainNode; since: number } | null = null; private at = 0; private wanted = false;
  constructor(private sound: Sound, private on: boolean) { sound.music = on; sound.onWake = () => void this.update(); }
  /** Whether this screen has music. */
  scene(wanted: boolean): void { this.wanted = wanted; void this.update(); }
  set(on: boolean): void { this.on = on; void this.update(); this.sound.setMusic(on); }
  get isPlaying(): boolean { return !!this.playing; }
  private async load(c: BaseAudioContext): Promise<void> {
    if (this.asked) return; this.asked = true;
    try { const list = (await (await fetch('music/index.json')).json()) as Song[], song = list.find((s) => s.id === THEME) ?? list[0], r = await fetch(`music/${song.id}.mp3`); if (!r.ok) throw new Error(String(r.status)); this.buffer = await c.decodeAudioData(await r.arrayBuffer()); this.song = song; void this.update(); } catch (e) { console.warn('no music', e); this.asked = false; } // a quiet nook, not a broken one; the next touch tries again
  }
  private async update(): Promise<void> {
    const line = this.sound.line, play = this.on && this.wanted; if (!line || line.c.state !== 'running') return; const { c, out } = line, { buffer: b, song } = this;
    if (play && !b) { void this.load(c); return; }
    if (play && !this.playing && b && song) { const s = c.createBufferSource(), g = c.createGain(), len = song.end - song.start; s.buffer = b; s.loop = true; s.loopStart = song.start; s.loopEnd = song.end; g.gain.value = 0; g.gain.setTargetAtTime(T.MUSIC_VOLUME, c.currentTime, T.MUSIC_FADE_IN / 3); s.connect(g).connect(out); s.start(0, song.start + (this.at % len)); this.playing = { s, g, since: c.currentTime - (this.at % len) }; }
    if (!play && this.playing && song) { const { s, g, since } = this.playing; this.at = (c.currentTime - since) % (song.end - song.start); g.gain.setTargetAtTime(0, c.currentTime, T.MUSIC_FADE_OUT / 3); s.stop(c.currentTime + T.MUSIC_FADE_OUT * 1.7); this.playing = null; }
  }
}
