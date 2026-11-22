// Eigene Fotos in IndexedDB (zu gross für localStorage). Beim Hochladen auf max. 1400 px verkleinert.
// Mit Haushalt lädt sync.ts sie zusätzlich in Supabase Storage; IndexedDB bleibt der lokale Cache.

const DB = 'chuchi-fotos';
const STORE = 'fotos';

function oeffnen(): Promise<IDBDatabase> {
  return new Promise((ok, fehler) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fehler(req.error);
  });
}

async function mitStore<T>(modus: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await oeffnen();
  return new Promise((ok, fehler) => {
    const tx = db.transaction(STORE, modus);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fehler(req.error);
  });
}

const urls = new Map<string, string | null>();
const beobachter = new Set<(id: string) => void>();
let syncHaken: ((id: string) => void) | null = null;

/** sync.ts meldet sich an, um lokale Foto-Änderungen hochzuladen. */
export function fotoSyncHaken(fn: ((id: string) => void) | null): void {
  syncHaken = fn;
}

export function fotoBeobachten(fn: (id: string) => void): () => void {
  beobachter.add(fn);
  return () => beobachter.delete(fn);
}

export async function fotoUrl(id: string): Promise<string | null> {
  if (urls.has(id)) return urls.get(id)!;
  try {
    const blob = await mitStore<Blob | undefined>('readonly', (s) => s.get(id));
    const url = blob ? URL.createObjectURL(blob) : null;
    urls.set(id, url);
    return url;
  } catch {
    return null;
  }
}

export function fotoBekannt(id: string): string | null | undefined {
  return urls.get(id);
}

async function verkleinern(datei: File, max = 1400): Promise<Blob> {
  const bild = await createImageBitmap(datei);
  const f = Math.min(1, max / Math.max(bild.width, bild.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bild.width * f);
  canvas.height = Math.round(bild.height * f);
  canvas.getContext('2d')!.drawImage(bild, 0, 0, canvas.width, canvas.height);
  return new Promise((ok) => canvas.toBlob((b) => ok(b ?? datei), 'image/jpeg', 0.85));
}

async function ablegen(id: string, blob: Blob | null): Promise<void> {
  if (blob) await mitStore('readwrite', (s) => s.put(blob, id));
  else await mitStore('readwrite', (s) => s.delete(id));
  const alt = urls.get(id);
  if (alt) URL.revokeObjectURL(alt);
  urls.set(id, blob ? URL.createObjectURL(blob) : null);
  for (const b of beobachter) b(id);
}

export async function fotoSpeichern(id: string, datei: File): Promise<void> {
  await ablegen(id, await verkleinern(datei));
  syncHaken?.(id);
}

export async function fotoLoeschen(id: string): Promise<void> {
  await ablegen(id, null);
  syncHaken?.(id);
}

/** Foto vom Server übernehmen (ohne erneutes Hochladen). null = löschen. */
export function fotoVomServer(id: string, blob: Blob | null): Promise<void> {
  return ablegen(id, blob);
}

export async function fotoBlob(id: string): Promise<Blob | undefined> {
  return mitStore<Blob | undefined>('readonly', (s) => s.get(id));
}

export async function fotoIds(): Promise<string[]> {
  const keys = await mitStore<IDBValidKey[]>('readonly', (s) => s.getAllKeys());
  return keys.filter((k): k is string => typeof k === 'string');
}
