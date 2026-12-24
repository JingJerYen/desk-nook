// The game's list of sounds and the packed recordings must match, or something would silently go missing.
import { expect, test } from 'vitest';
import { SFX } from '../src/audio/names';
import { SPECIES } from '../src/pets/species';
import text from '../public/sounds.json?raw';
const pack = JSON.parse(text) as Record<string, string[]>;
test('every sound the game asks for is packed', () => { expect(Object.keys(pack).sort()).toEqual([...SFX, ...SPECIES.map((s) => `voice-${s}`), 'purr', 'purr-guinea'].sort()); });
test('what you hear most often has several takes', () => { for (const n of ['land', 'pop', 'munch', 'brush', 'bounce', 'rustle', ...SPECIES.map((s) => `voice-${s}`)]) expect(pack[n].length, n).toBeGreaterThan(1); });
