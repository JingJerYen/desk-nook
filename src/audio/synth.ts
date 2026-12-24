// Two building blocks every sound is made from: a gliding tone and a shaped burst of noise.
// They take any audio context, so the same recipes can be rendered offline and measured.
export interface Tone { type?: OscillatorType; f: [number, number][]; at?: number; attack?: number; hold?: number; dur: number; gain: number; low?: number; band?: [number, number]; vibrato?: [number, number] }
export interface Noise { at?: number; attack?: number; hold?: number; dur: number; gain: number; band?: [number, number]; high?: number; low?: number; to?: number }

/** `f` lists [time, frequency] points; the pitch glides through them. */
export function tone(c: BaseAudioContext, out: AudioNode, t0: number, o: Tone): void {
  const t = t0 + (o.at ?? 0), osc = c.createOscillator(), g = c.createGain(); osc.type = o.type ?? 'sine';
  o.f.forEach(([at, f], i) => (i ? osc.frequency.exponentialRampToValueAtTime(f, t + at) : osc.frequency.setValueAtTime(f, t)));
  if (o.vibrato) { const lfo = c.createOscillator(), d = c.createGain(); lfo.frequency.value = o.vibrato[0]; d.gain.value = o.vibrato[1]; lfo.connect(d).connect(osc.frequency); lfo.start(t); lfo.stop(t + o.dur + 0.05); }
  shape(g, t, o.attack ?? 0.01, o.hold ?? 0, o.dur, o.gain); osc.connect(filter(c, o, t, g)); g.connect(out); osc.start(t); osc.stop(t + o.dur + 0.05);
}
const beds = new WeakMap<BaseAudioContext, AudioBuffer>();
function bed(c: BaseAudioContext): AudioBuffer { let b = beds.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; beds.set(c, b); } return b; }
export function noise(c: BaseAudioContext, out: AudioNode, t0: number, o: Noise): void {
  const t = t0 + (o.at ?? 0), src = c.createBufferSource(), g = c.createGain(); src.buffer = bed(c); src.loop = true;
  shape(g, t, o.attack ?? 0.004, o.hold ?? 0, o.dur, o.gain); src.connect(filter(c, o, t, g)); g.connect(out); src.start(t, Math.random()); src.stop(t + o.dur + 0.05);
}
/** `hold` keeps a voice sounding; without it everything decays like a plucked string. */
function shape(g: GainNode, t: number, attack: number, hold: number, dur: number, gain: number): void { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); if (hold) g.gain.exponentialRampToValueAtTime(gain * 0.75, t + attack + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function filter(c: BaseAudioContext, o: { band?: [number, number]; high?: number; low?: number; to?: number; dur: number }, t: number, end: AudioNode): AudioNode {
  if (!o.band && !o.high && !o.low) return end; const f = c.createBiquadFilter(), hz = o.band?.[0] ?? o.high ?? o.low!; f.type = o.band ? 'bandpass' : o.high ? 'highpass' : 'lowpass'; f.frequency.setValueAtTime(hz, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.dur); if (o.band) f.Q.value = o.band[1]; f.connect(end); return f;
}
