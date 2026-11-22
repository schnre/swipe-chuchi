// Haushalt und Konto: kleiner, immer geladener Teil der Synchronisierung.
// Hält den sichtbaren Status (angemeldet, Haushalt, Mitglieder, Sync-Status) und lädt das
// eigentliche Sync-Modul (mit supabase-js) erst bei Bedarf nach.

export const KONFIGURIERT = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

export type SyncStatus = 'aus' | 'verbinde' | 'synchronisiert' | 'ausstehend' | 'offline' | 'fehler';

export interface Mitglied { id: string; name: string }
export interface Konto { id: string; email: string; name: string }
export interface HaushaltInfo { id: string; code: string; mitglieder: Mitglied[] }

export interface HaushaltStand {
  konto: Konto | null;
  haushalt: HaushaltInfo | null;
  status: SyncStatus;
  fehler: string | null;
}

const CACHE = 'chuchi:haushalt';

function laden(): HaushaltStand {
  const leer: HaushaltStand = { konto: null, haushalt: null, status: 'aus', fehler: null };
  if (!KONFIGURIERT) return leer;
  try {
    const roh = JSON.parse(localStorage.getItem(CACHE) ?? 'null');
    if (roh && typeof roh === 'object') return { ...leer, konto: roh.konto ?? null, haushalt: roh.haushalt ?? null };
  } catch { /* egal */ }
  return leer;
}

let stand = laden();
const beobachter = new Set<() => void>();

export function haushaltLesen(): HaushaltStand {
  return stand;
}

export function haushaltSetzen(teil: Partial<HaushaltStand>): void {
  const vorher = stand;
  stand = { ...stand, ...teil };
  if (vorher.konto !== stand.konto || vorher.haushalt !== stand.haushalt) {
    try {
      localStorage.setItem(CACHE, JSON.stringify({ konto: stand.konto, haushalt: stand.haushalt }));
    } catch { /* egal */ }
  }
  for (const b of beobachter) b();
}

export function haushaltBeobachten(fn: () => void): () => void {
  beobachter.add(fn);
  return () => beobachter.delete(fn);
}

/** Die anderen Mitglieder des Haushalts (ohne mich). */
export function andereMitglieder(): Mitglied[] {
  const { konto, haushalt } = stand;
  if (!konto || !haushalt) return [];
  return haushalt.mitglieder.filter((m) => m.id !== konto.id);
}

let modul: Promise<typeof import('./sync')> | undefined;

/** Lädt das Sync-Modul (supabase-js) nach. */
export function syncModul(): Promise<typeof import('./sync')> {
  if (!KONFIGURIERT) return Promise.reject(new Error('nicht konfiguriert'));
  modul ??= import('./sync').catch((e) => {
    modul = undefined;
    throw e;
  });
  return modul;
}

/** Beim App-Start: war jemand angemeldet, Synchronisierung im Hintergrund starten. */
export function haushaltStarten(): void {
  if (!KONFIGURIERT || !stand.konto) return;
  haushaltSetzen({ status: 'verbinde' });
  syncModul().then((m) => m.starten()).catch(() => haushaltSetzen({ status: 'offline' }));
}
