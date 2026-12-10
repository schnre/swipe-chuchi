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

  // Ergänzungen für Teil 5–8
  randen: { n: 'Randen', k: 'gemuese' },
  rosenkohl: { n: 'Rosenkohl', k: 'gemuese' },
  schwarzwurzeln: { n: 'Schwarzwurzeln', k: 'gemuese' },
  krautstiele: { n: 'Krautstiele (Mangold)', k: 'gemuese' },
  kardy: { n: 'Kardy (Karde)', k: 'gemuese' },
  blumenkohl: { n: 'Blumenkohl', k: 'gemuese' },
  spargeln: { n: 'weisse Spargeln', k: 'gemuese' },
  spargeln_gruen: { n: 'grüne Spargeln', k: 'gemuese', v: 'spargeln' },
  morcheln: { n: 'Morcheln, getrocknet', k: 'vorrat' },
  marroni: { n: 'Marroni, geschält und vorgegart', k: 'gemuese' },
  brennnessel: { n: 'junge Brennnesseln', k: 'kraeuter' },
  meerrettich: { n: 'Meerrettich', k: 'gewuerze' },
  rhabarber: { n: 'Rhabarber', k: 'obst' },
  aprikosen: { n: 'Aprikosen', k: 'obst' },
  kirschen: { n: 'Kirschen', k: 'obst' },
  rindsragout: { n: 'Rindsragout (Voressen)', k: 'fleisch', f: 1 },
  rindsfilet: { n: 'Rindsfilet', k: 'fleisch', f: 1 },
  rehragout: { n: 'Rehragout (Rehpfeffer)', k: 'fleisch', f: 1 },
  hirschgeschnetzeltes: { n: 'Hirschgeschnetzeltes', k: 'fleisch', f: 1 },
  kaninchen: { n: 'Kaninchen (Chüngel)', k: 'fleisch', f: 1 },
  lammgigot: { n: 'Lammgigot', k: 'fleisch', f: 1 },
  schweinshals: { n: 'Schweinshals (Braten)', k: 'fleisch', f: 1 },
  schweinskotelett: { n: 'Schweinskotelett', p: 'Schweinskoteletts', k: 'fleisch', f: 1 },
  schinken_roh: { n: 'Rollschinken, roh geräuchert', k: 'fleisch', f: 1 },
  kalberwurst: { n: 'Glarner Kalberwurst', p: 'Glarner Kalberwürste', k: 'fleisch', f: 1 },
  longeole: { n: 'Longeole (Genfer Wurst)', k: 'fleisch', f: 1 },
  wienerli: { n: 'Wienerli', p: 'Wienerli', k: 'fleisch', f: 1 },
  quark: { n: 'Magerquark', k: 'milch' },
  erbsen_gelb: { n: 'gelbe Schälerbsen', k: 'vorrat' },
  spaetzli: { n: 'Spätzli (Kühlregal)', k: 'vorrat' },
  konfituere: { n: 'Konfitüre', k: 'backen' },
  aprikosenkonfituere: { n: 'Aprikosenkonfitüre', k: 'backen', v: 'konfituere' },
  johannisbeergelee: { n: 'Johannisbeergelee', k: 'backen' },
  lebkuchengewuerz: { n: 'Lebkuchengewürz', k: 'gewuerze' },
  apfelmost: { n: 'Apfelmost (Süssmost)', k: 'getraenke' },
  madeira: { n: 'Madeira', k: 'getraenke' },
  cognac: { n: 'Cognac', k: 'getraenke' },
  // Ergänzungen für Teil 9
  preiselbeeren: { n: 'Preiselbeeren (Glas)', k: 'backen' },
  rehruecken: { n: 'Rehrückenfilet', k: 'fleisch', f: 1 },
  wildfond: { n: 'Wildfond', k: 'vorrat', v: 'fleischbouillon' },
  lammkoteletts: { n: 'Lammkotelett', p: 'Lammkoteletts', k: 'fleisch', f: 1 },
  kalbsnierli: { n: 'Kalbsnierli', k: 'fleisch', f: 1 },
  kalbshaxe_ganz: { n: 'ganze Kalbshaxe', k: 'fleisch', f: 1 },
  ochsenschwanz: { n: 'Ochsenschwanz', k: 'fleisch', f: 1 },
  rindszunge: { n: 'Rindszunge', k: 'fleisch', f: 1 },
  schweinshaxe: { n: 'Schweinshaxe (Gnagi)', p: 'Schweinshaxen', k: 'fleisch', f: 1 },
  schueblig: { n: 'St. Galler Schüblig', p: 'St. Galler Schüblige', k: 'fleisch', f: 1 },
  toastbrot: { n: 'Toastbrot', k: 'brot' },
  cocktailkirschen: { n: 'Cocktailkirsche', p: 'Cocktailkirschen', k: 'backen' },
  bier: { n: 'Bier', k: 'getraenke' },
};
