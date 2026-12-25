// A game with every piece of furniture and plenty of wool, for trying things on a phone without earning them first. Open the page with ?try.
// Nothing done there is kept, and the real save and album are neither read nor changed.
import { FURNITURE } from './furniture';
import { freshSave, type Save } from './store';
export const isTrial = new URLSearchParams(globalThis.location?.search).has('try');
/** The browser's database for photos. A trial starts with an empty one of its own. */
export const ALBUM = isTrial ? 'desk-nook-trial' : 'desk-nook-photos';
/** Stands in for the phone's own storage. */
export function trialBox(now = new Date()): Pick<Storage, 'getItem' | 'setItem'> {
  globalThis.indexedDB?.deleteDatabase(ALBUM); const lots = { cat: 30, dog: 30, koala: 30, capybara: 30, guinea: 30 };
  const save: Save = { ...freshSave(now), turned: true, basket: { wool: lots, made: Object.fromEntries(FURNITURE.map((id) => [id, 3])), worn: {} }, room: { at: { left: 'swing', right: 'tree', front: 'donut' } } };
  return { getItem: () => JSON.stringify(save), setItem: () => {} };
}
