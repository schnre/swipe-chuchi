// Mengen umrechnen und lesbar formatieren («1½ Zwiebeln», «1,2 kg», «3 Zehen»).
import { ZUTATEN } from '../daten/zutaten';
import type { Einheit, Zeile } from '../typen';

const BRUECHE: [number, string][] = [
  [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'],
];

const EINHEIT_MEHRZAHL: Partial<Record<Einheit, string>> = {
  Zehe: 'Zehen', Scheibe: 'Scheiben', Dose: 'Dosen', Zweig: 'Zweige', Blatt: 'Blätter',
};

/** Zahl als Bruch oder Dezimalzahl mit Komma. */
export function zahl(n: number): string {
  if (n <= 0) return '0';
  const ganz = Math.floor(n + 1e-9);
  const rest = n - ganz;
  if (rest < 0.04) return String(ganz);
  if (rest > 0.96) return String(ganz + 1);
  for (const [wert, zeichen] of BRUECHE) {
    if (Math.abs(rest - wert) < 0.04) return ganz ? `${ganz}${zeichen}` : zeichen;
  }
  return (Math.round(n * 10) / 10).toString().replace('.', ',');
}

/** Rundet eine skalierte Menge auf einen in der Küche sinnvollen Wert. */
export function runden(menge: number, einheit: Einheit): number {
  if (einheit === 'g') {
    if (menge >= 100) return Math.round(menge / 10) * 10;
    if (menge >= 20) return Math.round(menge / 5) * 5;
    return Math.max(1, Math.round(menge));
  }
  if (einheit === 'kg' || einheit === 'l' || einheit === 'dl') return Math.round(menge * 10) / 10;
  if (einheit === 'EL' || einheit === 'TL' || einheit === '' || einheit === 'Zehe' || einheit === 'Scheibe' ||
    einheit === 'Bund' || einheit === 'Zweig' || einheit === 'Blatt' || einheit === 'Stängel' || einheit === 'Dose' ||
    einheit === 'Becher' || einheit === 'Pck.' || einheit === 'Prise') {
    return Math.max(0.25, Math.round(menge * 4) / 4);
  }
  return Math.round(menge * 10) / 10;
}

/** Normalisiert grosse Mengen (1200 g → 1,2 kg; 12 dl → 1,2 l). */
export function normalisieren(menge: number, einheit: Einheit): { menge: number; einheit: Einheit } {
  if (einheit === 'g' && menge >= 1000) return { menge: menge / 1000, einheit: 'kg' };
  if (einheit === 'kg' && menge < 1) return { menge: menge * 1000, einheit: 'g' };
  if (einheit === 'dl' && menge >= 10) return { menge: menge / 10, einheit: 'l' };
  if (einheit === 'l' && menge < 1) return { menge: menge * 10, einheit: 'dl' };
  return { menge, einheit };
}

export function mengeText(menge: number | null, einheit: Einheit): string {
  if (menge === null) return '';
  const n = normalisieren(runden(menge, einheit), einheit);
  const e = n.einheit;
  const z = zahl(n.menge);
  if (!e) return z;
  const einheitText = n.menge > 1 && EINHEIT_MEHRZAHL[e] ? EINHEIT_MEHRZAHL[e] : e;
  return `${z} ${einheitText}`;
}

export function zutatText(zutat: string, menge: number | null, einheit: Einheit): string {
  const z = ZUTATEN[zutat];
  if (!z) return zutat.startsWith('frei:') ? zutat.slice(5) : zutat;
  if (einheit === '' && menge !== null && runden(menge, '') > 1 && z.p) return z.p;
  return z.n;
}

export interface ZeileAnzeige {
  menge: string;
  name: string;
  notiz?: string;
}

export function zeileAnzeigen(zeile: Zeile, faktor = 1): ZeileAnzeige {
  const menge = zeile.menge === null ? null : zeile.menge * faktor;
  return { menge: mengeText(menge, zeile.einheit), name: zutatText(zeile.zutat, menge, zeile.einheit), notiz: zeile.notiz };
}
