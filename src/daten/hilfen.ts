import type { Einheit, Rezept, Zeile } from '../typen';

/** Kurzschreibweise für eine Zutatenzeile. */
export function z(menge: number | null, einheit: Einheit, zutat: string, notiz?: string): Zeile {
  return notiz ? { menge, einheit, zutat, notiz } : { menge, einheit, zutat };
}

/** Ordnet Zeilen einer Gruppe zu (z. B. «Sauce»). */
export function gruppe(name: string, ...zeilen: Zeile[]): Zeile[] {
  return zeilen.map((zl) => ({ ...zl, gruppe: name }));
}

type Eingabe = Omit<Rezept, 'zutaten' | 'portionen'> & { portionen?: number; zutaten: (Zeile | Zeile[])[] };

export function rezept(r: Eingabe): Rezept {
  return { ...r, portionen: r.portionen ?? 4, zutaten: r.zutaten.flat() };
}
