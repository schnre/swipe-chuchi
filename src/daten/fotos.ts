// Eigene Fotos in IndexedDB (zu gross für localStorage). Beim Hochladen auf max. 1400 px verkleinert.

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

export async function fotoSpeichern(id: string, datei: File): Promise<void> {
  const blob = await verkleinern(datei);
  await mitStore('readwrite', (s) => s.put(blob, id));
  const alt = urls.get(id);
  if (alt) URL.revokeObjectURL(alt);
  urls.set(id, URL.createObjectURL(blob));
  for (const b of beobachter) b(id);
}

export async function fotoLoeschen(id: string): Promise<void> {
  await mitStore('readwrite', (s) => s.delete(id));
  const alt = urls.get(id);
  if (alt) URL.revokeObjectURL(alt);
  urls.set(id, null);
  for (const b of beobachter) b(id);
}
