// Liest frei eingegebene Zutatenzeilen («200 g Mehl», «1½ Zwiebeln, gehackt») für eigene Rezepte.
// Bekannte Zutaten werden dem Katalog zugeordnet (dann funktionieren Vorrat und Einkaufsliste),
// alles andere wird als «frei:<Name>» gespeichert.
import { ZUTATEN } from '../daten/zutaten';
import type { Einheit, Zeile } from '../typen';
import { normal } from './filter';
import { zeileAnzeigen } from './menge';

const EINHEITEN: Record<string, Einheit> = {
  g: 'g', gr: 'g', gramm: 'g', kg: 'kg', dl: 'dl', l: 'l', liter: 'l', ml: 'dl', cl: 'dl',
  el: 'EL', essloeffel: 'EL', tl: 'TL', teeloeffel: 'TL', prise: 'Prise', prisen: 'Prise', bund: 'Bund',
  dose: 'Dose', dosen: 'Dose', zehe: 'Zehe', zehen: 'Zehe', scheibe: 'Scheibe', scheiben: 'Scheibe',
  pck: 'Pck.', 'pck.': 'Pck.', paeckchen: 'Pck.', zweig: 'Zweig', zweige: 'Zweig', blatt: 'Blatt', blaetter: 'Blatt',
  cm: 'cm', stangel: 'Stängel', staengel: 'Stängel', becher: 'Becher',
};

const BRUCH: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

function ascii(s: string): string {
  return normal(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
}

function zahlLesen(s: string): number | null {
  const m = s.match(/^(\d+)?\s*([¼½¾⅓⅔])$/);
  if (m) return (m[1] ? Number(m[1]) : 0) + BRUCH[m[2]];
  const b = s.match(/^(\d+)\/(\d+)$/);
  if (b) return Number(b[1]) / Number(b[2]);
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

// Umgangssprachliche Namen → Katalog
const ALIASSE: Record<string, string> = {
  mehl: 'mehl', rahm: 'rahm', sahne: 'rahm', kartoffel: 'kartoffeln', ei: 'eier', zwiebel: 'zwiebel', tomate: 'tomaten',
  knoblauchzehe: 'knoblauch', knoblauchzehen: 'knoblauch', karotte: 'rueebli', karotten: 'rueebli', moehre: 'rueebli',
  hackfleisch: 'hackfleisch', poulet: 'pouletbrust', haehnchen: 'pouletbrust', paprika: 'peperoni', reis: 'reis',
  oel: 'oel', olivenoel: 'olivenoel', bouillon: 'bouillon', bruehe: 'bouillon', kaese: 'reibkaese', zucker: 'zucker',
  salz: 'salz', pfeffer: 'pfeffer', butter: 'butter', milch: 'milch', speck: 'speck', schinken: 'schinken',
};

let index: Map<string, string> | null = null;
function zutatenIndex(): Map<string, string> {
  if (!index) {
    index = new Map();
    for (const [id, z] of Object.entries(ZUTATEN)) {
      for (const name of [z.n, z.p]) if (name) index.set(ascii(name), id);
    }
    for (const [k, id] of Object.entries(ALIASSE)) if (!index.has(k)) index.set(k, id);
  }
  return index;
}

export function zutatFinden(name: string): string {
  const n = ascii(name.trim());
  const idx = zutatenIndex();
  if (idx.has(n)) return idx.get(n)!;
  // Längster Katalogname, der als ganzes Wort im Text vorkommt («Rüebli, geschält» → rueebli)
  let best = '';
  let bestId = '';
  for (const [k, id] of idx) {
    if (k.length > best.length && new RegExp(`(^|\\s)${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|\\s|,)`).test(n)) {
      best = k;
      bestId = id;
    }
  }
  return bestId || `frei:${name.trim()}`;
}

export function zeileLesen(text: string): Zeile | null {
  let t = text.trim().replace(/^[-•*]\s*/, '');
  if (!t) return null;
  let menge: number | null = null;
  let einheit: Einheit = '';
  const m = t.match(/^(\d+\s*[¼½¾⅓⅔]|[¼½¾⅓⅔]|\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (m) {
    menge = zahlLesen(m[1].replace(/\s+/g, ''));
    t = m[2];
    const e = t.match(/^([A-Za-zÄÖÜäöü.]+)\s+(.*)$/);
    if (e && EINHEITEN[ascii(e[1])]) {
      const roh = ascii(e[1]);
      einheit = EINHEITEN[roh];
      if (roh === 'ml' && menge !== null) menge /= 100;
      if (roh === 'cl' && menge !== null) menge /= 10;
      t = e[2];
    }
  }
  const [name, ...rest] = t.split(',');
  const notiz = rest.join(',').trim();
  const zutat = zutatFinden(name);
  return notiz ? { menge, einheit, zutat, notiz } : { menge, einheit, zutat };
}

/** Zeile zurück in Text (für das Bearbeiten). */
export function zeileSchreiben(z: Zeile): string {
  const a = zeileAnzeigen(z);
  return [a.menge, a.name].filter(Boolean).join(' ') + (a.notiz ? `, ${a.notiz}` : '');
}
