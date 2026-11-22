// Swipe-Stapel: Filter, stabile Mischung und Reihenfolge (reine Logik, ohne DOM).
import type { Gang, Kueche, Rezept, Saison } from '../typen';
import { aktuelleSaison, leererFilter, passt, type Filter } from './filter';

export interface SwipeFilter {
  kueche: Kueche[];
  gang: Gang[];
  maxZeit: number | null;
  vegetarisch: boolean;
  saisonJetzt: boolean;
}

export function leererSwipeFilter(): SwipeFilter {
  return { kueche: [], gang: [], maxZeit: null, vegetarisch: false, saisonJetzt: false };
}

const KUECHEN_OK: Kueche[] = ['schweiz', 'thai', 'italien', 'andere'];
const GAENGE_OK: Gang[] = ['hauptgang', 'vorspeise', 'suppe', 'beilage', 'dessert', 'zmorge'];

/** Macht aus gespeichertem JSON einen gültigen Swipe-Filter. */
export function swipeFilterNormalisieren(roh: unknown): SwipeFilter {
  const f = leererSwipeFilter();
  if (!roh || typeof roh !== 'object') return f;
  const r = roh as Partial<Record<keyof SwipeFilter, unknown>>;
  if (Array.isArray(r.kueche)) f.kueche = r.kueche.filter((k): k is Kueche => KUECHEN_OK.includes(k));
  if (Array.isArray(r.gang)) f.gang = r.gang.filter((g): g is Gang => GAENGE_OK.includes(g));
  if (typeof r.maxZeit === 'number' && r.maxZeit > 0) f.maxZeit = r.maxZeit;
  f.vegetarisch = r.vegetarisch === true;
  f.saisonJetzt = r.saisonJetzt === true;
  return f;
}

export function swipeFilterAktiv(f: SwipeFilter): number {
  return f.kueche.length + f.gang.length + (f.maxZeit ? 1 : 0) + (f.vegetarisch ? 1 : 0) + (f.saisonJetzt ? 1 : 0);
}

/** Übersetzt in den allgemeinen Rezeptfilter, damit dieselbe Logik gilt wie in der Liste. */
export function alsFilter(f: SwipeFilter, saison: Saison = aktuelleSaison()): Filter {
  return {
    ...leererFilter(),
    kueche: [...f.kueche], gang: [...f.gang], maxZeit: f.maxZeit, vegetarisch: f.vegetarisch,
    saison: f.saisonJetzt ? [saison] : [],
  };
}

/** Kleiner, schneller Hash (FNV-1a + Durchmischung) für eine stabile Zufallsreihenfolge. */
export function hash(text: string): number {
  let x = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    x ^= text.charCodeAt(i);
    x = Math.imul(x, 0x01000193);
  }
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return x >>> 0;
}

/**
 * Mischt stabil: Die Reihenfolge hängt nur vom Startwert und der Rezept-ID ab.
 * Dadurch bleiben die Karten in derselben Reihenfolge, auch wenn Filter wechseln
 * oder Rezepte wegfallen.
 */
export function stabilMischen<T extends { id: string }>(liste: readonly T[], startwert: number): T[] {
  return liste
    .map((r) => ({ r, k: hash(`${startwert}:${r.id}`) }))
    .sort((a, b) => a.k - b.k || (a.r.id < b.r.id ? -1 : a.r.id > b.r.id ? 1 : 0))
    .map((x) => x.r);
}

export interface StapelErgebnis {
  /** Noch nicht bewertete Rezepte in Swipe-Reihenfolge. */
  stapel: Rezept[];
  /** Alle Rezepte, die zum Filter passen (bewertet oder nicht). */
  passend: number;
}

/**
 * Baut den Stapel: passende, noch nicht geswipte Rezepte, stabil gemischt.
 * «vorne»: IDs, die zuoberst liegen sollen (z. B. eben rückgängig gemacht), erste zuerst.
 */
export function stapelBauen(
  rezepte: readonly Rezept[], f: SwipeFilter, geswipt: { has(id: string): boolean }, startwert: number,
  vorne: readonly string[] = [], saison: Saison = aktuelleSaison(),
): StapelErgebnis {
  const filter = alsFilter(f, saison);
  const leer = new Set<string>();
  const passend = rezepte.filter((r) => passt(r, filter, leer));
  const offen = stabilMischen(passend.filter((r) => !geswipt.has(r.id)), startwert);
  const rang = new Map(vorne.map((id, i) => [id, i]));
  const oben = offen.filter((r) => rang.has(r.id)).sort((a, b) => rang.get(a.id)! - rang.get(b.id)!);
  return { stapel: [...oben, ...offen.filter((r) => !rang.has(r.id))], passend: passend.length };
}

/** Entscheidet beim Loslassen: weg (rechts/links) oder zurückfedern. Geschwindigkeit in px/ms. */
export function wurfRichtung(dx: number, vx: number, breite: number): 1 | -1 | 0 {
  const schwelle = Math.max(80, breite * 0.32);
  if (Math.abs(dx) >= schwelle) return dx > 0 ? 1 : -1;
  // Schneller Wisch: genug Tempo, mindestens etwas Weg, gleiche Richtung
  if (Math.abs(vx) >= 0.5 && Math.abs(dx) >= 24 && Math.sign(vx) === Math.sign(dx)) return vx > 0 ? 1 : -1;
  return 0;
}
