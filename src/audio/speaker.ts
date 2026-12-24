// The last stretch before the loudspeaker: overall volume and a limiter that only steps in when sounds pile up.
// Kept apart so the sound check can measure exactly what a phone would be sent.
import { T } from '../tuning';
export function speaker(c: BaseAudioContext): GainNode {
  const g = c.createGain(), lim = c.createDynamicsCompressor(); g.gain.value = T.VOLUME; lim.threshold.value = -4; lim.knee.value = 3; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.12; g.connect(lim).connect(c.destination); return g;
}
