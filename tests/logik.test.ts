import { describe, expect, it } from 'vitest';
import { REZEPTE } from '../src/daten/rezepte';
import { STANDARD_GRUNDVORRAT } from '../src/daten/zutaten';
import { postenAusRezept, zusammenfuehren } from '../src/logik/einkauf';
import { filtern, istVegetarisch, leererFilter } from '../src/logik/filter';
import { mengeText, zahl, zeileAnzeigen } from '../src/logik/menge';
import { zeileLesen } from '../src/logik/parser';
import { bewerten, vorschlaege } from '../src/logik/vorrat';
import { kalenderwoche, montag, iso } from '../src/logik/datum';

const r = (id: string) => REZEPTE.find((x) => x.id === id)!;
const gv = new Set(STANDARD_GRUNDVORRAT);

describe('Mengen', () => {
  it('formatiert Brüche und Kommazahlen', () => {
    expect(zahl(1.5)).toBe('1½');
    expect(zahl(0.25)).toBe('¼');
    expect(zahl(2)).toBe('2');
    expect(zahl(1.2)).toBe('1,2');
  });
  it('rechnet Einheiten um und rundet', () => {
    expect(mengeText(1200, 'g')).toBe('1,2 kg');
    expect(mengeText(12, 'dl')).toBe('1,2 l');
    expect(mengeText(333.3, 'g')).toBe('330 g');
    expect(mengeText(3, 'Zehe')).toBe('3 Zehen');
  });
  it('nutzt die Mehrzahl bei Stückzahlen', () => {
    expect(zeileAnzeigen({ menge: 1, einheit: '', zutat: 'zwiebel' }, 2).name).toBe('Zwiebeln');
    expect(zeileAnzeigen({ menge: 1, einheit: '', zutat: 'zwiebel' }).name).toBe('Zwiebel');
  });
});

describe('Vorrat', () => {
  it('Varianten zählen als vorhanden (Kartoffeln = festkochende Kartoffeln)', () => {
    const b = bewerten(r('roesti'), new Set(['kartoffeln']), gv);
    expect(b.genutzt).toContain('kartoffeln');
    expect(b.fehlend).toEqual([]);
  });
  it('Optionale Zutaten fehlen nicht', () => {
    const b = bewerten(r('aelplermagronen'), new Set(['kartoffeln', 'magronen', 'rahm', 'milch', 'appenzeller', 'zwiebel', 'aepfel']), gv);
    expect(b.fehlend).toEqual([]);
  });
  it('sortiert Rezepte mit weniger fehlenden Zutaten nach vorne', () => {
    const liste = vorschlaege(REZEPTE, new Set(['spaghetti', 'knoblauch', 'chili', 'petersilie']), gv);
    expect(liste[0].rezept.id).toBe('aglio-olio');
  });
});

describe('Einkaufsliste', () => {
  it('lässt den Grundvorrat weg und skaliert', () => {
    const p = postenAusRezept(r('aglio-olio'), 8, { grundvorrat: gv, vorrat: new Set() });
    expect(p.find((x) => x.zutat === 'salz')).toBeUndefined();
    expect(p.find((x) => x.zutat === 'spaghetti')!.menge).toBe(800);
  });
  it('fasst gleiche Zutaten zusammen (auch kg/g)', () => {
    const a = postenAusRezept(r('roesti'), 4, { grundvorrat: gv, vorrat: new Set() });
    const b = postenAusRezept(r('kartoffelgratin'), 4, { grundvorrat: gv, vorrat: new Set() });
    const liste = zusammenfuehren(a, b);
    const k = liste.filter((x) => x.zutat === 'kartoffeln_fest');
    expect(k).toHaveLength(1);
    expect(k[0].menge).toBe(2000);
    expect(k[0].quelle).toContain('Rösti');
  });
  it('markiert Vorhandenes als erledigt', () => {
    const p = postenAusRezept(r('aglio-olio'), 4, { grundvorrat: gv, vorrat: new Set(['spaghetti']) });
    expect(p.find((x) => x.zutat === 'spaghetti')!.erledigt).toBe(true);
  });
});

describe('Filter', () => {
  it('filtert nach Küche, Zeit und Suche', () => {
    const f = { ...leererFilter(), kueche: ['thai' as const], maxZeit: 30 };
    const liste = filtern(REZEPTE, f, new Set());
    expect(liste.length).toBeGreaterThan(3);
    expect(liste.every((x) => x.kueche === 'thai' && x.zeit <= 30)).toBe(true);
    expect(filtern(REZEPTE, { ...leererFilter(), suche: 'kokos poulet' }, new Set()).map((x) => x.id)).toContain('tom-kha-gai');
    expect(filtern(REZEPTE, { ...leererFilter(), suche: 'alplermagronen' }, new Set()).map((x) => x.id)).toContain('aelplermagronen');
  });
  it('erkennt vegetarische Rezepte', () => {
    expect(istVegetarisch(r('kaesefondue'))).toBe(true);
    expect(istVegetarisch(r('zuercher-geschnetzeltes'))).toBe(false);
    expect(istVegetarisch(r('gelbes-curry'))).toBe(true);
  });
});

describe('Parser für eigene Rezepte', () => {
  it('liest Menge, Einheit, Zutat und Notiz', () => {
    expect(zeileLesen('200 g Mehl')).toEqual({ menge: 200, einheit: 'g', zutat: 'mehl' });
    expect(zeileLesen('1½ Zwiebeln, gehackt')).toEqual({ menge: 1.5, einheit: '', zutat: 'zwiebel', notiz: 'gehackt' });
    expect(zeileLesen('2 dl Vollrahm')?.zutat).toBe('rahm');
    expect(zeileLesen('3 Zehen Knoblauch')).toEqual({ menge: 3, einheit: 'Zehe', zutat: 'knoblauch' });
    expect(zeileLesen('1 Prise Safran')?.zutat).toBe('frei:Safran');
  });
});

describe('Datum', () => {
  it('Montag und Kalenderwoche', () => {
    expect(iso(montag(new Date(2026, 10, 22)))).toBe('2026-11-16');
    expect(kalenderwoche(new Date(2026, 10, 23))).toBe(48);
  });
});
