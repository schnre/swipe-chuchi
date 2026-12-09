// Gemeinsame Typen für Rezepte, Zutaten und den gespeicherten App-Zustand.

export type Kueche = 'schweiz' | 'thai' | 'italien' | 'andere';
export type Gang = 'hauptgang' | 'vorspeise' | 'suppe' | 'beilage' | 'dessert' | 'zmorge';
export type Anlass = 'alltag' | 'schnell' | 'gaeste' | 'festlich' | 'resten' | 'kinder';
export type Saison = 'fruehling' | 'sommer' | 'herbst' | 'winter';
export type Hauptzutat =
  | 'kartoffeln' | 'teigwaren' | 'reis' | 'getreide' | 'kaese' | 'eier' | 'gemuese'
  | 'poulet' | 'rind' | 'kalb' | 'schwein' | 'lamm' | 'wild' | 'wurst' | 'fisch' | 'crevetten' | 'suess';

export type Einheit =
  | '' | 'g' | 'kg' | 'dl' | 'l' | 'EL' | 'TL' | 'Prise' | 'Bund' | 'Dose' | 'Zehe'
  | 'Scheibe' | 'Pck.' | 'Zweig' | 'Blatt' | 'cm' | 'Stängel' | 'Becher';

/** Eine Zutatenzeile. menge = null heisst «nach Belieben» bzw. ohne Mengenangabe. */
export interface Zeile {
  menge: number | null;
  einheit: Einheit;
  zutat: string; // Schlüssel in ZUTATEN
  notiz?: string;
  gruppe?: string; // z. B. «Sauce», «Teig»
}

export interface Rezept {
  id: string;
  titel: string;
  untertitel?: string;
  kueche: Kueche;
  gang: Gang;
  zeit: number; // Minuten gesamt
  aktiv?: number; // Minuten Arbeitszeit
  schwierigkeit: 1 | 2 | 3;
  anlaesse: Anlass[];
  saison: Saison[]; // leer = ganzjährig
  hauptzutat: Hauptzutat;
  portionen: number;
  zutaten: Zeile[];
  schritte: string[];
  tipp?: string;
  wiki?: string; // Artikeltitel auf de.wikipedia.org für das Bild
  emoji: string;
  eigenes?: boolean;
}

export type Kategorie =
  | 'gemuese' | 'kraeuter' | 'obst' | 'fleisch' | 'fisch' | 'milch' | 'kaese'
  | 'vorrat' | 'backen' | 'asia' | 'gewuerze' | 'brot' | 'getraenke';

export interface Zutat {
  n: string; // Name (Einzahl bzw. Stoffname)
  p?: string; // Mehrzahl, wenn ohne Einheit gezählt
  k: Kategorie;
  b?: 1; // Grundvorrat (Standard)
  f?: 1; // Fleisch/Fisch → nicht vegetarisch
  v?: string; // Variante von (zählt beim Vorrat als gleichwertig)
}

export interface PlanEintrag {
  rezeptId: string;
  portionen: number;
}

export interface EinkaufPosten {
  id: string;
  text: string;
  zutat?: string;
  menge?: number | null;
  einheit?: Einheit;
  erledigt: boolean;
  quelle?: string; // Rezepttitel
}

export interface AppZustand {
  version: 1;
  favoriten: string[];
  notizen: Record<string, string>;
  eigeneRezepte: Rezept[];
  vorrat: string[]; // Zutaten-IDs, die zu Hause sind
  grundvorrat: string[] | null; // null = Standard aus Katalog
  plan: Record<string, PlanEintrag[]>; // ISO-Datum → Einträge
  einkauf: EinkaufPosten[];
  standardPortionen: number;
  thema: 'auto' | 'hell' | 'dunkel';
  zuletzt: string[];
}
