// Swipes («gefällt mir» / «gefällt mir nicht») pro Rezept und gemeinsame Rezepte («Matches»).
// Eigene Swipes liegen immer lokal; mit Haushalt werden sie synchronisiert (siehe sync.ts),
// und die Swipes der anderen Mitglieder kommen dazu. Nur Matches werden nach aussen gezeigt.
import { andereMitglieder, haushaltBeobachten, haushaltLesen, KONFIGURIERT } from './haushalt';
import { matchesBerechnen, swipeMischen, type Swipe, type SwipeKarte } from './mischen';

const SCHLUESSEL = 'chuchi:swipes';

interface Gespeichert {
  meine: SwipeKarte;
  andere: Record<string, SwipeKarte>; // Benutzer-ID → Swipes
}

function laden(): Gespeichert {
  try {
    const roh = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null');
    if (roh && typeof roh === 'object') return { meine: roh.meine ?? {}, andere: roh.andere ?? {} };
  } catch { /* egal */ }
  return { meine: {}, andere: {} };
}

let daten: Gespeichert | undefined;
const d = (): Gespeichert => (daten ??= laden());

function speichern(): void {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(d()));
  } catch { /* Speicher voll: im Arbeitsspeicher weiter */ }
}

const swipeBeobachter = new Set<() => void>();
const matchBeobachter = new Set<(rezeptId: string) => void>();
let lokalHaken: ((rezeptId: string) => void) | null = null;

function aktuelleMatches(): string[] {
  const andere = andereMitglieder().map((m) => d().andere[m.id] ?? {});
  return matchesBerechnen(d().meine, andere);
}

let bekannteMatches = new Set<string>();
let matchesInitialisiert = false;

/** Nach jeder Änderung: Beobachter informieren und neue Matches melden (ausser «still»). */
function geaendert(still = false): void {
  speichern();
  const jetzt = aktuelleMatches();
  const neu = matchesInitialisiert && !still ? jetzt.filter((id) => !bekannteMatches.has(id)) : [];
  bekannteMatches = new Set(jetzt);
  matchesInitialisiert = true;
  for (const fn of swipeBeobachter) fn();
  for (const id of neu.reverse()) for (const fn of matchBeobachter) fn(id);
}

// Öffentliche API

export function swipeSetzen(rezeptId: string, gefaellt: boolean): void {
  const alt = d().meine[rezeptId];
  d().meine[rezeptId] = { g: gefaellt, t: Math.max(Date.now(), (alt?.t ?? 0) + 1) };
  geaendert();
  lokalHaken?.(rezeptId);
}

export function swipeZuruecknehmen(rezeptId: string): void {
  const alt = d().meine[rezeptId];
  if (!alt || alt.d) return;
  d().meine[rezeptId] = { g: false, t: Math.max(Date.now(), alt.t + 1), d: 1 };
  geaendert();
  lokalHaken?.(rezeptId);
}

/** Meine Swipes: Rezept-ID → gefällt (true) / gefällt nicht (false). */
export function meineSwipes(): Map<string, boolean> {
  const m = new Map<string, boolean>();
  for (const [id, s] of Object.entries(d().meine)) if (!s.d) m.set(id, s.g);
  return m;
}

/** Rezepte, die alle im Haushalt mögen, neuester Match zuerst. */
export function gemeinsameRezepte(): string[] {
  return aktuelleMatches();
}

export function istGemeinsam(rezeptId: string): boolean {
  return aktuelleMatches().includes(rezeptId);
}

export function swipesBeobachten(fn: () => void): () => void {
  swipeBeobachter.add(fn);
  return () => swipeBeobachter.delete(fn);
}

/** Meldet jeden neuen Match (eigener Swipe oder Swipe des Partners per Realtime). */
export function matchBeobachten(fn: (rezeptId: string) => void): () => void {
  if (!matchesInitialisiert) {
    bekannteMatches = new Set(aktuelleMatches());
    matchesInitialisiert = true;
  }
  matchBeobachter.add(fn);
  return () => matchBeobachter.delete(fn);
}

export function haushaltStatus(): { angemeldet: boolean; haushalt: boolean; partnerName: string | null; konfiguriert: boolean } {
  const s = haushaltLesen();
  const andere = andereMitglieder();
  return {
    angemeldet: !!s.konto,
    haushalt: !!s.haushalt,
    partnerName: andere.length ? andere.map((m) => m.name || 'Unbekannt').join(', ') : null,
    konfiguriert: KONFIGURIERT,
  };
}

// Schnittstelle für sync.ts

export interface SwipeZeile { user_id: string; rezept_id: string; gefaellt: boolean; geloescht: boolean; zeit: number }

/** sync.ts meldet sich hier an, um eigene Swipes hochzuladen. */
export function swipeSyncHaken(fn: ((rezeptId: string) => void) | null): void {
  lokalHaken = fn;
}

export function eigenerSwipe(rezeptId: string): Swipe | undefined {
  return d().meine[rezeptId];
}

export function eigeneSwipeIds(): string[] {
  return Object.keys(d().meine);
}

/** Swipes vom Server übernehmen. «still» = erstes Laden, keine Match-Meldungen. */
export function swipesEmpfangen(zeilen: SwipeZeile[], meineId: string, still = false): void {
  let etwas = false;
  for (const z of zeilen) {
    if (typeof z.rezept_id !== 'string' || typeof z.user_id !== 'string') continue;
    const s: Swipe = { g: !!z.gefaellt, t: Number(z.zeit) || 0, ...(z.geloescht ? { d: 1 as const } : {}) };
    const karte = z.user_id === meineId ? d().meine : (d().andere[z.user_id] ??= {});
    if (swipeMischen(karte, z.rezept_id, s)) etwas = true;
  }
  if (etwas) geaendert(still);
}

/** Beim Verlassen des Haushalts: Swipes der anderen vergessen. */
export function andereSwipesVergessen(): void {
  d().andere = {};
  geaendert(true);
}

// Mitglieder ändern sich → Matches neu berechnen (ohne Meldung).
haushaltBeobachten(() => {
  if (!matchesInitialisiert) return;
  const jetzt = aktuelleMatches();
  if (jetzt.length !== bekannteMatches.size || jetzt.some((id) => !bekannteMatches.has(id))) geaendert(true);
});
