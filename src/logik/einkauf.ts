// Einkaufsliste: Zutaten aus Rezepten übernehmen und gleiche Zutaten zusammenfassen.
import { ZUTATEN } from '../daten/zutaten';
import type { EinkaufPosten, Einheit, Rezept } from '../typen';
import { mengeText, zutatText } from './menge';
import { basis, istOptional } from './vorrat';

let zaehler = 0;
export function neueId(): string {
  zaehler = (zaehler + 1) % 1000;
  return `${Date.now().toString(36)}${zaehler.toString(36)}`;
}

/** Gramm/Kilogramm und Deziliter/Liter sind ineinander umrechenbar. */
function inBasis(menge: number, einheit: Einheit): { menge: number; einheit: Einheit } {
  if (einheit === 'kg') return { menge: menge * 1000, einheit: 'g' };
  if (einheit === 'l') return { menge: menge * 10, einheit: 'dl' };
  return { menge, einheit };
}

export interface Optionen {
  grundvorrat: Set<string>;
  vorrat: Set<string>;
  mitOptionalen?: boolean;
}

/** Posten für ein Rezept (Grundvorrat wird weggelassen, Vorrat als erledigt markiert). */
export function postenAusRezept(rezept: Rezept, portionen: number, opt: Optionen): EinkaufPosten[] {
  const faktor = portionen / rezept.portionen;
  const posten: EinkaufPosten[] = [];
  for (const zl of rezept.zutaten) {
    if (opt.grundvorrat.has(zl.zutat) || opt.grundvorrat.has(basis(zl.zutat))) continue;
    if (!opt.mitOptionalen && istOptional(zl.notiz)) continue;
    const m = zl.menge === null ? null : inBasis(zl.menge * faktor, zl.einheit);
    posten.push({
      id: neueId(),
      text: '',
      zutat: zl.zutat,
      menge: m ? m.menge : null,
      einheit: m ? m.einheit : zl.einheit,
      erledigt: opt.vorrat.has(basis(zl.zutat)),
      quelle: rezept.titel,
    });
  }
  return posten;
}

/** Fasst neue Posten mit vorhandenen (nicht erledigten) zusammen. */
export function zusammenfuehren(bestehend: EinkaufPosten[], neu: EinkaufPosten[]): EinkaufPosten[] {
  const liste = bestehend.map((p) => ({ ...p }));
  for (const p of neu) {
    const treffer = p.zutat
      ? liste.find((q) => q.zutat === p.zutat && q.erledigt === p.erledigt &&
          (q.einheit === p.einheit || q.menge === null || p.menge === null))
      : undefined;
    if (!treffer) {
      liste.push({ ...p });
      continue;
    }
    if (treffer.menge !== null && treffer.menge !== undefined && p.menge !== null && p.menge !== undefined) {
      treffer.menge += p.menge;
    } else if (p.menge !== null && p.menge !== undefined) {
      treffer.menge = p.menge;
      treffer.einheit = p.einheit;
    }
    if (p.quelle && !(treffer.quelle ?? '').split(', ').includes(p.quelle)) {
      treffer.quelle = treffer.quelle ? `${treffer.quelle}, ${p.quelle}` : p.quelle;
    }
  }
  return liste;
}

export function postenText(p: EinkaufPosten): { menge: string; name: string } {
  if (!p.zutat) return { menge: '', name: p.text };
  const einheit = p.einheit ?? '';
  return { menge: mengeText(p.menge ?? null, einheit), name: zutatText(p.zutat, p.menge ?? null, einheit) };
}

export function postenKategorie(p: EinkaufPosten): string {
  return (p.zutat && ZUTATEN[p.zutat]?.k) || 'andere';
}

/** Liste als Text, z. B. zum Teilen per WhatsApp. */
export function alsText(posten: EinkaufPosten[]): string {
  return posten
    .filter((p) => !p.erledigt)
    .map((p) => {
      const t = postenText(p);
      return `• ${t.menge ? `${t.menge} ` : ''}${t.name}`;
    })
    .join('\n');
}
