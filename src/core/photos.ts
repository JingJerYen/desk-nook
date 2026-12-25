// The album: every photo you take, kept in the browser's own database because pictures are too big for the ordinary save.
// Each one is two records: a card (words, day, little print) that the album reads all at once, and the whole picture, read only when you open it.
import type { Species } from '../pets/species';
import { T } from '../tuning';
import { ALBUM } from './trial';
/** `id` is the moment it was taken. `focus` says where in the picture the pet is, from 0 to 1, so a print never cuts it off. */
export interface Shot { id: number; day: string; pet: Species | null; say: string; w: number; h: number; focus: [number, number]; bytes: number; small: Blob | null; /** From before the album, when only the day was written down. */ dayOnly?: true }
type Stores = { shots: IDBObjectStore; full: IDBObjectStore };
const MIDDLE: [number, number] = [0.5, 0.55];

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open(ALBUM, 2);
    r.onupgradeneeded = (e) => {
      if (e.oldVersion >= 2) return; const db = r.result, shots = db.createObjectStore('shots', { keyPath: 'id' }), full = db.createObjectStore('full'); shots.createIndex('day', 'day'); if (!db.objectStoreNames.contains('days')) return;
      r.transaction!.objectStore('days').openCursor().onsuccess = (q) => { // the diary used to keep one photo a day; they move into the album as they are, and get their little print later
        const c = (q.target as IDBRequest<IDBCursorWithValue | null>).result; if (!c) { db.deleteObjectStore('days'); return; } const day = String(c.key), [y, m, d] = day.split('-').map(Number), id = new Date(y, m - 1, d, 12).getTime(), photo = c.value as Blob;
        shots.put({ id, day, pet: null, say: '', w: 0, h: 0, focus: MIDDLE, bytes: photo.size, small: null, dayOnly: true } satisfies Shot); full.put(photo, id); c.continue();
      };
    };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
/** Resolves once everything is safely written, so a full phone is reported and never overlooked. */
async function run<R>(mode: IDBTransactionMode, work: (s: Stores) => IDBRequest<R> | void): Promise<R | undefined> {
  const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction(['shots', 'full'], mode), q = work({ shots: t.objectStore('shots'), full: t.objectStore('full') }); t.oncomplete = () => ok(q ? q.result : undefined); t.onabort = () => no(t.error); }); } finally { db.close(); }
}

/** Part of a picture, drawn smaller. WebP takes a third of the room; browsers that cannot write it give JPEG. */
async function draw(i: ImageBitmap, [x, y, w, h]: number[], wide: number, quality: number, type = 'image/webp'): Promise<Blob> {
  const c = document.createElement('canvas'), k = Math.min(1, wide / w); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(i, x, y, w, h, 0, 0, c.width, c.height);
  const to = (t: string) => new Promise<Blob | null>((r) => c.toBlob(r, t, quality)), got = await to(type), b = got?.type === type ? got : await to('image/jpeg'); if (!b) throw new Error('the picture could not be written'); return b;
}
/** The same photos under the day they were taken, in the order given. */
export const byDay = (all: Shot[]): [string, Shot[]][] => { const days = new Map<string, Shot[]>(); for (const s of all) { const d = days.get(s.day); if (d) d.push(s); else days.set(s.day, [s]); } return [...days]; };
/** The part of a picture that a frame of this shape shows, with the pet as near the middle as it can be. */
export function crop(w: number, h: number, shape: number, [u, v]: [number, number]): [number, number, number, number] { const cw = Math.min(w, h * shape), ch = Math.min(h, w / shape), fit = (at: number, all: number, part: number) => Math.min(all - part, Math.max(0, at * all - part / 2)); return [fit(u, w, cw), fit(v, h, ch), cw, ch]; }
async function pack(photo: Blob, focus: [number, number]): Promise<{ full: Blob; small: Blob; w: number; h: number }> {
  const i = await createImageBitmap(photo), { width: w, height: h } = i, k = Math.min(1, T.PHOTO_LONG / Math.max(w, h));
  try { return { full: await draw(i, [0, 0, w, h], w * k, T.PHOTO_QUALITY), small: await draw(i, crop(w, h, T.PRINT_SHAPE, focus), T.PRINT_WIDE, T.PRINT_QUALITY), w: Math.round(w * k), h: Math.round(h * k) }; } finally { i.close(); }
}

/** Throws when the phone has no room left, so whoever asked can say so. */
export async function keepPhoto(photo: Blob, about: Pick<Shot, 'day' | 'pet' | 'say' | 'focus'>, now = Date.now()): Promise<Shot> {
  const { full, small, w, h } = await pack(photo, about.focus), shot: Shot = { ...about, id: now, w, h, bytes: full.size + small.size, small };
  await run('readwrite', (s) => { s.full.add(full, now); s.shots.add(shot); }); void navigator.storage?.persist?.().catch(() => false); return shot; // asks the browser not to clear these when the phone runs low
}
/** Newest first; with a day, only that day's. */
export async function listPhotos(day?: string): Promise<Shot[]> {
  const all = ((await run<Shot[]>('readonly', (s) => (day ? s.shots.index('day').getAll(day) : s.shots.getAll()))) ?? []).reverse();
  for (const [i, s] of all.entries()) if (!s.small) try { const p = await wholePhoto(s.id); if (!p) continue; const { full, small, w, h } = await pack(p, s.focus), light = full.size < p.size ? full : p, next = (all[i] = { ...s, small, w, h, bytes: light.size + small.size }); await run('readwrite', (q) => { q.full.put(light, s.id); q.shots.put(next); }); } catch (e) { console.warn('an old photo stays as it was', e); }
  return all;
}
export const wholePhoto = async (id: number): Promise<Blob | null> => (await run<Blob | undefined>('readonly', (s) => s.full.get(id))) ?? null;
/** Only its card, with the little print. Null when it has been thrown away. */
export const onePhoto = async (id: number): Promise<Shot | null> => (await run<Shot | undefined>('readonly', (s) => s.shots.get(id))) ?? null;
export const dropPhoto = (id: number): Promise<unknown> => run('readwrite', (s) => { s.shots.delete(id); s.full.delete(id); });
export const reword = async (shot: Shot, say: string): Promise<Shot> => { const next = { ...shot, say }; await run('readwrite', (s) => { s.shots.put(next); }); return next; };

/** Photos leave the game as JPEG, which every phone and app can open. */
export async function asJpeg(photo: Blob): Promise<Blob> { if (photo.type === 'image/jpeg') return photo; const i = await createImageBitmap(photo); try { return await draw(i, [0, 0, i.width, i.height], i.width, 0.92, 'image/jpeg'); } finally { i.close(); } }
export function savePhoto(photo: Blob, name: string): void { const a = document.createElement('a'); a.href = URL.createObjectURL(photo); a.download = `${name}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/** Hand the photo to the phone's share sheet, or download it where there is none. */
export async function sharePhoto(photo: Blob, name: string): Promise<void> {
  const file = new File([photo], `${name}.jpg`, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  savePhoto(photo, name);
}
