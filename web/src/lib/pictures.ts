/** The part of a screenshot that a pattern was read from. Kept in this browser only. */
export interface PictureRef { id: string; /** Ticks in the pattern. */ start: number; length: number }

const NAME = 'pattern-cloner', STORE = 'pictures', urls = new Map<string, string>();
const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, fail) => { r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
async function store(mode: IDBTransactionMode) {
  const open = indexedDB.open(NAME, 1);
  open.onupgradeneeded = () => open.result.createObjectStore(STORE);
  return (await done(open)).transaction(STORE, mode).objectStore(STORE);
}

/** Usable at once. False when it could not be kept for the next visit. */
export async function keepPicture(id: string, blob: Blob): Promise<boolean> {
  urls.set(id, URL.createObjectURL(blob));
  // Safari may refuse blobs in a private window, but takes plain bytes.
  try { const bytes = await blob.arrayBuffer(); await done((await store('readwrite')).put(bytes, id)); return true; } catch { return false; }
}
export async function pictureUrl(id: string): Promise<string | null> {
  if (!urls.has(id)) try { const b = await done<ArrayBuffer | undefined>((await store('readonly')).get(id)); if (b) urls.set(id, URL.createObjectURL(new Blob([b], { type: 'image/jpeg' }))); } catch { /* shown without picture */ }
  return urls.get(id) ?? null;
}
/** Removes pictures that no pattern uses any more. */
export async function tidyPictures(used: string[]) {
  try { const s = await store('readwrite'); for (const k of await done(s.getAllKeys())) if (!used.includes(String(k))) s.delete(k); } catch { /* next time */ }
}
