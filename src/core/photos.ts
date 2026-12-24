// One keepsake photo per day, kept in the browser's own database (too big for the ordinary save).
function open(): Promise<IDBDatabase> { return new Promise((ok, no) => { const r = indexedDB.open('desk-nook-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('days'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
async function run<R>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<R>): Promise<R> { const db = await open(); try { return await new Promise<R>((ok, no) => { const q = f(db.transaction('days', mode).objectStore('days')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); } finally { db.close(); } }
export const keepPhoto = (day: string, photo: Blob): Promise<unknown> => run('readwrite', (s) => s.put(photo, day)).catch(() => undefined);
export const findPhoto = (day: string): Promise<Blob | null> => run<Blob | undefined>('readonly', (s) => s.get(day)).then((b) => b ?? null).catch(() => null);
/** Hand the photo to the phone's share sheet, or download it where there is none. */
export async function sharePhoto(photo: Blob, name: string): Promise<void> {
  const file = new File([photo], `${name}.jpg`, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(photo); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
