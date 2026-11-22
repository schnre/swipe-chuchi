// Zusätzliche Zutaten für die neuen Rezepte (CH). Wird in zutaten.ts in ZUTATEN eingemischt.
import type { Zutat } from '../typen';

export const ZUTATEN_CH: Record<string, Zutat> = {
  // Gemüse & Kräuter
  weisskabis: { n: 'Weisskabis', k: 'gemuese' },
  rotkraut: { n: 'Rotkabis (Rotkraut)', k: 'gemuese' },
  chicoree: { n: 'Chicorée', p: 'Chicorée', k: 'gemuese' },
  nuesslisalat: { n: 'Nüsslisalat', k: 'gemuese' },
  baerlauch: { n: 'Bärlauch', k: 'kraeuter' },
  bohnenkraut: { n: 'Bohnenkraut', k: 'kraeuter' },

  // Früchte
  birnen: { n: 'Birne', p: 'Birnen', k: 'obst' },
  zwetschgen: { n: 'Zwetschgen', k: 'obst' },

  // Fleisch & Fisch
  schweinsragout: { n: 'Schweinsragout (Voressen)', k: 'fleisch', f: 1 },
  lammragout: { n: 'Lammragout', k: 'fleisch', f: 1 },
  kalbsragout: { n: 'Kalbsragout (Voressen)', k: 'fleisch', f: 1 },
  kalbsbrust: { n: 'Kalbsbrust, zum Füllen eingeschnitten', k: 'fleisch', f: 1 },
  schweinsfilet: { n: 'Schweinsfilet', k: 'fleisch', f: 1 },
  schuefeli: { n: 'Schüfeli, geräuchert', k: 'fleisch', f: 1 },
  saucisse_aux_choux: { n: 'Saucisse aux choux', k: 'fleisch', f: 1 },
  kutteln: { n: 'Kutteln, vorgekocht', k: 'fleisch', f: 1 },
  felchenfilets: { n: 'Felchenfilets', k: 'fisch', f: 1 },
  forelle: { n: 'Forelle, küchenfertig', p: 'Forellen, küchenfertig', k: 'fisch', f: 1 },

  // Käse
  schabziger: { n: 'Schabziger', k: 'kaese' },

  // Vorrat
  linsen: { n: 'braune Linsen', k: 'vorrat' },
  zopfmehl: { n: 'Zopfmehl', k: 'vorrat', v: 'mehl' },
  doerrbirnen: { n: 'Dörrbirnen', k: 'vorrat' },
  doerrzwetschgen: { n: 'Dörrzwetschgen, entsteint', k: 'vorrat' },

  // Backen
  mandelblaettchen: { n: 'Mandelblättchen', k: 'backen' },
  orangeat: { n: 'Orangeat', k: 'backen' },
  zitronat: { n: 'Zitronat', k: 'backen' },

  // Gewürze
  kuemmel: { n: 'Kümmel', k: 'gewuerze' },
  anis: { n: 'Anis, gemahlen', k: 'gewuerze' },
};
