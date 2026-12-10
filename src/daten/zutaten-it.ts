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

  // Ergänzungen für Teil 4–7 (ohne Fisch und Meeresfrüchte)
  fenchel: { n: 'Fenchel', p: 'Fenchel', k: 'gemuese' },
  radicchio: { n: 'Radicchio', k: 'gemuese' },
  artischocken: { n: 'Artischocke', p: 'Artischocken', k: 'gemuese' },
  steinpilze_frisch: { n: 'frische Steinpilze', k: 'gemuese', v: 'pilze' },
  pfirsiche: { n: 'Pfirsich', p: 'Pfirsiche', k: 'obst' },
  salsiccia: { n: 'Salsiccia (italienische Bratwurst)', p: 'Salsicce', k: 'fleisch', f: 1 },
  cotechino: { n: 'Cotechino (Kochwurst)', k: 'fleisch', f: 1 },
  cinghiale: { n: 'Wildschweinragout', k: 'fleisch', f: 1 },
  entrecote: { n: 'Rindsentrecôte', p: 'Rindsentrecôtes', k: 'fleisch', f: 1 },
  schweinsnierstueck: { n: 'Schweinsnierstück (Karree)', k: 'fleisch', f: 1 },
  lammschulter: { n: 'Lammschulter', k: 'fleisch', f: 1 },
  pouletleber: { n: 'Geflügelleber', k: 'fleisch', f: 1 },
  bresaola: { n: 'Bresaola', k: 'fleisch', f: 1 },
  speck_tirol: { n: 'Südtiroler Speck', k: 'fleisch', f: 1 },
  provolone: { n: 'Provolone', k: 'kaese' },
  fontina: { n: 'Fontina', k: 'kaese' },
  gorgonzola: { n: 'Gorgonzola', k: 'kaese' },
  stracchino: { n: 'Stracchino (Crescenza)', k: 'kaese' },
  tagliatelle: { n: 'Tagliatelle', k: 'vorrat', v: 'nudeln' },
  pappardelle: { n: 'Pappardelle', k: 'vorrat', v: 'nudeln' },
  rigatoni: { n: 'Rigatoni', k: 'vorrat', v: 'penne' },
  ditalini: { n: 'Ditalini (kleine Suppenpasta)', k: 'vorrat' },
  pasta_mista: { n: 'Pasta mista (gemischte kurze Pasta)', k: 'vorrat' },
  pizzoccheri: { n: 'Pizzoccheri (Buchweizennudeln)', k: 'vorrat' },
  kichererbsen: { n: 'Kichererbsen (Dose)', k: 'vorrat' },
  farro: { n: 'Farro (Emmer/Dinkel)', k: 'vorrat' },
  cannoli_schalen: { n: 'Cannoli-Schale', p: 'Cannoli-Schalen', k: 'backen' },
  pistazien: { n: 'Pistazien, geschält', k: 'backen' },
  bittermandelaroma: { n: 'Bittermandelaroma', k: 'backen' },
  zuckerstreusel: { n: 'Zuckerstreusel', k: 'backen' },
  fenchelsamen: { n: 'Fenchelsamen', k: 'gewuerze' },
  wodka: { n: 'Wodka', k: 'getraenke' },
  grappa: { n: 'Grappa', k: 'getraenke' },
  rum: { n: 'Rum', k: 'getraenke' },
  vin_santo: { n: 'Vin Santo', k: 'getraenke', v: 'marsala' },
  // Ergänzungen für Teil 8
  artischockenherzen: { n: 'Artischockenherzen (Glas)', k: 'vorrat' },
  salame_piccante: { n: 'scharfe Salami', k: 'fleisch', f: 1 },
  schweinsbauch: { n: 'Schweinsbauch mit Schwarte', k: 'fleisch', f: 1 },
  schweinsrippli: { n: 'Schweinsrippchen, frisch', k: 'fleisch', f: 1 },
  t_bone: { n: 'T-Bone-Steak', k: 'fleisch', f: 1 },
  pfeffer_gruen: { n: 'grüner Pfeffer (eingelegt)', k: 'gewuerze' },
};
