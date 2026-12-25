// The theme songs at home, one for each pet. A song fades out when its pet leaves, goes onto the desk or needs quiet, and later picks up where it left off.
import type { Species } from '../pets/species';
import { T } from '../tuning';
import type { Sound } from './sound';
/** `pets` says whose theme it is; that is decided in music/songs.mjs. */
interface Song { id: string; pets: Species[]; start: number; end: number }
export class Music {
  private songs: Song[] = []; /** Only the current song is kept unpacked: a minute of music takes a lot of memory. */ private have: { song: Song; buffer: AudioBuffer } | null = null; private busy = false;
  private playing: { song: Song; s: AudioBufferSourceNode; g: GainNode; since: number } | null = null; private left = new Map<string, number>(); private pet: Species | null = null;
  constructor(private sound: Sound, private on: boolean) { sound.music = on; sound.onWake = () => this.update(); }
  /** Whose theme this screen has, or null for none. Pets that share a song pass it on without a break. */
  scene(pet: Species | null): void { this.pet = pet; this.update(); }
  set(on: boolean): void { this.on = on; this.update(); this.sound.setMusic(on); }
  /** The song you hear now. */
  get now(): string | null { return this.playing?.song.id ?? null; }
  private get wanted(): Song | null { return (this.on && this.songs.find((s) => s.pets.includes(this.pet!))) || null; }
  private async load(c: BaseAudioContext): Promise<void> {
    if (this.busy) return; this.busy = true; const get = async (f: string) => { const r = await fetch(`music/${f}`); if (!r.ok) throw new Error(`${f} ${r.status}`); return r; };
    try { if (!this.songs.length) this.songs = (await (await get('index.json')).json()) as Song[]; const song = this.wanted; if (song) this.have = { song, buffer: await c.decodeAudioData(await (await get(`${song.id}.mp3`)).arrayBuffer()) }; this.busy = false; this.update(); } catch (e) { console.warn('no music', e); this.busy = false; } // a quiet nook, not a broken one; the next touch tries again
  }
  private update(): void {
    const line = this.sound.line; if (!line || line.c.state !== 'running') return; const { c, out } = line, want = this.wanted, p = this.playing;
    if (p && p.song !== want) { this.left.set(p.song.id, (c.currentTime - p.since) % (p.song.end - p.song.start)); p.g.gain.setTargetAtTime(0, c.currentTime, T.MUSIC_FADE_OUT / 3); p.s.stop(c.currentTime + T.MUSIC_FADE_OUT * 1.7); this.playing = null; }
    if (!this.on || !this.pet || this.playing) return; if (!want || this.have?.song !== want) { if (want || !this.songs.length) void this.load(c); return; } // also when you moved on to another pet while a song was loading
    const { start, end } = want, from = this.left.get(want.id) ?? 0, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.have.buffer; s.loop = true; s.loopStart = start; s.loopEnd = end; g.gain.value = 0; g.gain.setTargetAtTime(T.MUSIC_VOLUME, c.currentTime, T.MUSIC_FADE_IN / 3); s.connect(g).connect(out); s.start(0, start + from); this.playing = { song: want, s, g, since: c.currentTime - from };
  }
}
