// App-Zustand im localStorage: Favoriten, Notizen, eigene Rezepte, Vorrat, Wochenplan, Einkauf.
// Jeder Zugriff ist abgesichert; ohne Speicher läuft die App im Arbeitsspeicher weiter.
import type { AppZustand, Rezept } from '../typen';
import { REZEPTE } from './rezepte';
import { STANDARD_GRUNDVORRAT } from './zutaten';

const SCHLUESSEL = 'chuchi:v1';

export function leererZustand(): AppZustand {
  return {
    version: 1, favoriten: [], notizen: {}, eigeneRezepte: [], vorrat: [], grundvorrat: null,
    plan: {}, einkauf: [], standardPortionen: 4, thema: 'auto', zuletzt: [],
  };
}

/** Macht aus beliebigem (importiertem/altem) JSON einen gültigen Zustand. */
export function normalisieren(roh: unknown): AppZustand {
  const z = leererZustand();
  if (!roh || typeof roh !== 'object') return z;
  const r = roh as Partial<AppZustand>;
  if (Array.isArray(r.favoriten)) z.favoriten = r.favoriten.filter((x) => typeof x === 'string');
  if (r.notizen && typeof r.notizen === 'object') z.notizen = r.notizen;
  if (Array.isArray(r.eigeneRezepte)) z.eigeneRezepte = r.eigeneRezepte.filter((x) => x && typeof x.id === 'string');
  if (Array.isArray(r.vorrat)) z.vorrat = r.vorrat.filter((x) => typeof x === 'string');
  if (Array.isArray(r.grundvorrat)) z.grundvorrat = r.grundvorrat;
  if (r.plan && typeof r.plan === 'object') z.plan = r.plan;
  if (Array.isArray(r.einkauf)) z.einkauf = r.einkauf;
  if (typeof r.standardPortionen === 'number' && r.standardPortionen > 0) z.standardPortionen = r.standardPortionen;
  if (r.thema === 'hell' || r.thema === 'dunkel' || r.thema === 'auto') z.thema = r.thema;
  if (Array.isArray(r.zuletzt)) z.zuletzt = r.zuletzt.slice(0, 12);
  return z;
}

let zustandCache: AppZustand | null = null;
const beobachter = new Set<() => void>();

export function zustand(): AppZustand {
  if (!zustandCache) {
    try {
      const roh = localStorage.getItem(SCHLUESSEL);
      zustandCache = roh ? normalisieren(JSON.parse(roh)) : leererZustand();
    } catch {
      zustandCache = leererZustand();
    }
  }
  return zustandCache;
}

let speicherTimer: ReturnType<typeof setTimeout> | undefined;

export function speichernJetzt(): void {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(zustand()));
  } catch {
    /* Speicher voll oder gesperrt: im Arbeitsspeicher weiterarbeiten */
  }
}

/** Ändert den Zustand, speichert gebündelt und benachrichtigt die Ansichten. */
export function aendern(fn: (z: AppZustand) => void): void {
  fn(zustand());
  clearTimeout(speicherTimer);
  speicherTimer = setTimeout(speichernJetzt, 150);
  for (const b of beobachter) b();
}

export function beobachten(fn: () => void): () => void {
  beobachter.add(fn);
  return () => beobachter.delete(fn);
}

export function ersetzen(neu: AppZustand): void {
  zustandCache = neu;
  speichernJetzt();
  for (const b of beobachter) b();
}

// Abgeleitete Werte

export function alleRezepte(): Rezept[] {
  return [...zustand().eigeneRezepte, ...REZEPTE];
}

export function rezeptNachId(id: string): Rezept | undefined {
  return alleRezepte().find((r) => r.id === id);
}

export function grundvorrat(): Set<string> {
  return new Set(zustand().grundvorrat ?? STANDARD_GRUNDVORRAT);
}

export function favoriten(): Set<string> {
  return new Set(zustand().favoriten);
}

export function favoritUmschalten(id: string): boolean {
  let jetzt = false;
  aendern((z) => {
    const i = z.favoriten.indexOf(id);
    if (i >= 0) z.favoriten.splice(i, 1);
    else {
      z.favoriten.unshift(id);
      jetzt = true;
    }
  });
  return jetzt;
}
