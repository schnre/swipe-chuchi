// Zusätzliche Zutaten für die neuen Rezepte (IT). Wird in zutaten.ts in ZUTATEN eingemischt.
import type { Zutat } from '../typen';

export const ZUTATEN_IT: Record<string, Zutat> = {
  // Gemüse
  cime_di_rapa: { n: 'Cime di rapa (Stängelkohl)', k: 'gemuese' },
  schwarzkohl: { n: 'Schwarzkohl (Cavolo nero)', k: 'gemuese' },

  // Fleisch & Fisch
  kalbsleber: { n: 'Kalbsleber', k: 'fleisch', f: 1 },
  kalbskotelett: { n: 'Kalbskotelett', p: 'Kalbskoteletts', k: 'fleisch', f: 1 },
  vongole: { n: 'Venusmuscheln (Vongole)', k: 'fisch', f: 1 },
  meeresfruechte: { n: 'Meeresfrüchte-Mischung', k: 'fisch', f: 1 },
  branzino: { n: 'Wolfsbarsch (Branzino), ganz', p: 'Wolfsbarsche (Branzini), ganz', k: 'fisch', f: 1 },

  // Käse & Milch
  ricotta: { n: 'Ricotta', k: 'kaese' },
  vanilleglace: { n: 'Vanilleglace', k: 'milch' },

  // Brot & Teige
  ciabatta: { n: 'Ciabatta', k: 'brot', v: 'brot' },
  muerbeteig: { n: 'Mürbeteig', k: 'brot' },

  // Teigwaren & Vorrat
  bucatini: { n: 'Bucatini', k: 'vorrat', v: 'spaghetti' },
  trofie: { n: 'Trofie', k: 'vorrat' },
  orecchiette: { n: 'Orecchiette', k: 'vorrat' },
  cannelloni: { n: 'Cannelloni', k: 'vorrat' },
  tortellini: { n: 'Tortellini mit Fleischfüllung', k: 'vorrat', f: 1 },
  gnocchi: { n: 'Kartoffelgnocchi (Kühlregal)', k: 'vorrat' },
  weisse_bohnen: { n: 'weisse Bohnen (Cannellini, Dose)', k: 'vorrat' },
  pinienkerne: { n: 'Pinienkerne', k: 'vorrat' },

  // Backen & Süsses
  amaretti: { n: 'Amaretti', k: 'backen' },
  mandeln_ganz: { n: 'ganze Mandeln', k: 'backen' },

  // Gewürze
  safran: { n: 'Safran (Pulver oder Fäden)', k: 'gewuerze' },
};
