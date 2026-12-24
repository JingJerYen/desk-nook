// The game's list of sounds and the packed recordings must match, or something would silently go missing.
import { expect, test } from 'vitest';
import { SFX } from '../src/audio/names';
import { SPECIES } from '../src/pets/species';
import listen from '../public/listen.json?raw';
import page from '../public/listen.html?raw';
import text from '../public/sounds.json?raw';
const pack = JSON.parse(text) as Record<string, string[]>;
test('every sound the game asks for is packed', () => { expect(Object.keys(pack).sort()).toEqual([...SFX, ...SPECIES.map((s) => `voice-${s}`), 'purr', 'purr-guinea'].sort()); });
test('nothing on the listening page is left without a name', () => { for (const t of JSON.parse(listen) as { sound: string; id: string; state: string }[]) { expect(page, t.sound).toMatch(new RegExp(`(?<![-\\w])'?${t.sound}'?: '`)); if (['shutter', 'sticker', 'finish'].includes(t.sound)) expect(page).toContain(`'${t.id}'`); } });
test('what you hear most often has several takes', () => { for (const n of ['land', 'pop', 'munch', 'bounce', 'rustle', ...SPECIES.map((s) => `voice-${s}`)]) expect(pack[n].length, n).toBeGreaterThan(1); });
