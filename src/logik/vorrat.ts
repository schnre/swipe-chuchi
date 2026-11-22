// «Was habe ich zu Hause?» – bewertet Rezepte nach den vorhandenen Zutaten.
import { ZUTATEN } from '../daten/zutaten';
import type { Rezept } from '../typen';

/** Grundform einer Zutat (z. B. «Kartoffeln, festkochend» → «Kartoffeln»). */
export function basis(id: string): string {
  return ZUTATEN[id]?.v ?? id;
}

export function istOptional(notiz?: string): boolean {
  return !!notiz && /nach Belieben|zum Servieren|zum Garnieren|als Beilage/i.test(notiz);
}

export interface Bewertung {
  rezept: Rezept;
  genutzt: string[]; // Zutaten aus dem Vorrat, die das Rezept braucht
  fehlend: string[]; // Pflicht-Zutaten, die fehlen
  pflicht: number; // Anzahl Pflicht-Zutaten ohne Grundvorrat
  anteil: number; // 0..1, Anteil vorhandener Pflicht-Zutaten
}

export function bewerten(rezept: Rezept, vorrat: Set<string>, grundvorrat: Set<string>): Bewertung {
  const vorhanden = new Set([...vorrat].map(basis));
  const grund = new Set([...grundvorrat].map(basis));
  const genutzt = new Set<string>();
  const fehlend = new Set<string>();
  const pflicht = new Set<string>();
  for (const zl of rezept.zutaten) {
    const b = basis(zl.zutat);
    // Eine Prise Gewürz entscheidet nicht darüber, ob man ein Gericht kochen kann.
    const optional = istOptional(zl.notiz) || zl.einheit === 'Prise';
    if (vorhanden.has(b)) {
      genutzt.add(b);
      if (!optional) pflicht.add(b);
      continue;
    }
    if (grund.has(b) || optional) continue;
    pflicht.add(b);
    fehlend.add(b);
  }
  // Eine Zutat, die einmal optional und einmal Pflicht ist, gilt als Pflicht.
  for (const g of genutzt) fehlend.delete(g);
  const anzahl = pflicht.size;
  return {
    rezept,
    genutzt: [...genutzt],
    fehlend: [...fehlend],
    pflicht: anzahl,
    anteil: anzahl ? (anzahl - fehlend.size) / anzahl : 1,
  };
}

/** Rezepte, die mindestens eine Vorrats-Zutat nutzen, beste zuerst. */
export function vorschlaege(rezepte: Rezept[], vorrat: Set<string>, grundvorrat: Set<string>, maxFehlend = Infinity): Bewertung[] {
  if (vorrat.size === 0) return [];
  return rezepte
    .map((r) => bewerten(r, vorrat, grundvorrat))
    .filter((b) => b.genutzt.length > 0 && b.fehlend.length <= maxFehlend)
    .sort((a, b) =>
      a.fehlend.length - b.fehlend.length ||
      b.genutzt.length - a.genutzt.length ||
      b.anteil - a.anteil ||
      a.rezept.zeit - b.rezept.zeit,
    );
}
