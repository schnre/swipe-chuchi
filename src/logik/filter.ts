// Filter und Suche für die Rezeptliste.
import { ZUTATEN } from '../daten/zutaten';
import type { Anlass, Gang, Hauptzutat, Kueche, Rezept, Saison } from '../typen';

export interface Filter {
  suche: string;
  kueche: Kueche[];
  gang: Gang[];
  maxZeit: number | null; // Minuten
  schwierigkeit: number[];
  anlass: Anlass[];
  hauptzutat: Hauptzutat[];
  saison: Saison[];
  vegetarisch: boolean;
  nurFavoriten: boolean;
  nurGemeinsam: boolean; // nur gemeinsame Rezepte (Matches im Haushalt)
  sortierung: 'empfohlen' | 'zeit' | 'az';
}

export function leererFilter(): Filter {
  return {
    suche: '', kueche: [], gang: [], maxZeit: null, schwierigkeit: [], anlass: [], hauptzutat: [], saison: [],
    vegetarisch: false, nurFavoriten: false, nurGemeinsam: false, sortierung: 'empfohlen',
  };
}

export function anzahlAktiv(f: Filter): number {
  return f.kueche.length + f.gang.length + (f.maxZeit ? 1 : 0) + f.schwierigkeit.length + f.anlass.length +
    f.hauptzutat.length + f.saison.length + (f.vegetarisch ? 1 : 0) + (f.nurFavoriten ? 1 : 0) + (f.nurGemeinsam ? 1 : 0);
}

export function istVegetarisch(r: Rezept): boolean {
  return !r.zutaten.some((zl) => ZUTATEN[zl.zutat]?.f && !/nach Belieben|oder Tofu/i.test(zl.notiz ?? ''));
}

export function normal(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function suchtext(r: Rezept): string {
  return normal([r.titel, r.untertitel ?? '', ...r.zutaten.map((zl) => ZUTATEN[zl.zutat]?.n ?? zl.zutat)].join(' '));
}

const cache = new WeakMap<Rezept, string>();

export function passt(r: Rezept, f: Filter, favoriten: Set<string>, gemeinsam?: Set<string>): boolean {
  if (f.kueche.length && !f.kueche.includes(r.kueche)) return false;
  if (f.gang.length && !f.gang.includes(r.gang)) return false;
  if (f.maxZeit && r.zeit > f.maxZeit) return false;
  if (f.schwierigkeit.length && !f.schwierigkeit.includes(r.schwierigkeit)) return false;
  if (f.anlass.length && !f.anlass.some((a) => r.anlaesse.includes(a))) return false;
  if (f.hauptzutat.length && !f.hauptzutat.includes(r.hauptzutat)) return false;
  if (f.saison.length && r.saison.length && !f.saison.some((s) => r.saison.includes(s))) return false;
  if (f.vegetarisch && !istVegetarisch(r)) return false;
  if (f.nurFavoriten && !favoriten.has(r.id)) return false;
  if (f.nurGemeinsam && !gemeinsam?.has(r.id)) return false;
  const q = normal(f.suche.trim());
  if (q) {
    let t = cache.get(r);
    if (!t) {
      t = suchtext(r);
      cache.set(r, t);
    }
    if (!q.split(/\s+/).every((wort) => t!.includes(wort))) return false;
  }
  return true;
}

/** Aktuelle Saison nach Monat. */
export function aktuelleSaison(d = new Date()): Saison {
  const m = d.getMonth();
  if (m >= 2 && m <= 4) return 'fruehling';
  if (m >= 5 && m <= 7) return 'sommer';
  if (m >= 8 && m <= 10) return 'herbst';
  return 'winter';
}

export function filtern(rezepte: Rezept[], f: Filter, favoriten: Set<string>, gemeinsam?: Set<string>): Rezept[] {
  const liste = rezepte.filter((r) => passt(r, f, favoriten, gemeinsam));
  if (f.sortierung === 'az') return liste.sort((a, b) => a.titel.localeCompare(b.titel, 'de-CH'));
  if (f.sortierung === 'zeit') return liste.sort((a, b) => a.zeit - b.zeit);
  // Empfohlen: Saisonales und Favoriten zuerst, Hauptgänge vor Beilagen, sonst stabil.
  const saison = aktuelleSaison();
  const punkte = (r: Rezept) =>
    (favoriten.has(r.id) ? 4 : 0) + (r.saison.includes(saison) ? 2 : 0) + (r.gang === 'hauptgang' ? 1 : 0);
  return liste.map((r, i) => ({ r, i, p: punkte(r) })).sort((a, b) => b.p - a.p || a.i - b.i).map((x) => x.r);
}
