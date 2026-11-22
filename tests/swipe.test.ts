import { describe, expect, it } from 'vitest';
import { REZEPTE } from '../src/daten/rezepte';
import { istVegetarisch } from '../src/logik/filter';
import {
  alsFilter, hash, leererSwipeFilter, stabilMischen, stapelBauen, swipeFilterAktiv, swipeFilterNormalisieren, wurfRichtung,
} from '../src/logik/swipe';

const keine = new Set<string>();

describe('Swipe-Filter', () => {
  it('normalisiert ungültige Werte', () => {
    expect(swipeFilterNormalisieren(null)).toEqual(leererSwipeFilter());
    expect(swipeFilterNormalisieren('quatsch')).toEqual(leererSwipeFilter());
    const f = swipeFilterNormalisieren({ kueche: ['thai', 'mars', 3], gang: ['suppe', 'x'], maxZeit: -5, vegetarisch: 'ja', saisonJetzt: true });
    expect(f).toEqual({ kueche: ['thai'], gang: ['suppe'], maxZeit: null, vegetarisch: false, saisonJetzt: true });
  });

  it('zählt aktive Filter', () => {
    expect(swipeFilterAktiv(leererSwipeFilter())).toBe(0);
    expect(swipeFilterAktiv({ kueche: ['thai', 'schweiz'], gang: [], maxZeit: 30, vegetarisch: true, saisonJetzt: true })).toBe(5);
  });

  it('übersetzt «Saison jetzt» in die aktuelle Saison', () => {
    expect(alsFilter({ ...leererSwipeFilter(), saisonJetzt: true }, 'winter').saison).toEqual(['winter']);
    expect(alsFilter(leererSwipeFilter(), 'winter').saison).toEqual([]);
  });
});

describe('Stabile Mischung', () => {
  it('ist deterministisch pro Startwert und vollständig', () => {
    const a = stabilMischen(REZEPTE, 42).map((r) => r.id);
    const b = stabilMischen([...REZEPTE].reverse(), 42).map((r) => r.id);
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual(REZEPTE.map((r) => r.id).sort());
  });

  it('ändert sich mit dem Startwert', () => {
    const a = stabilMischen(REZEPTE, 1).map((r) => r.id);
    const b = stabilMischen(REZEPTE, 2).map((r) => r.id);
    expect(a).not.toEqual(b);
  });

  it('behält die relative Reihenfolge, wenn Rezepte wegfallen', () => {
    const voll = stabilMischen(REZEPTE, 7).map((r) => r.id);
    const teil = stabilMischen(REZEPTE.filter((_, i) => i % 3 !== 0), 7).map((r) => r.id);
    expect(teil).toEqual(voll.filter((id) => teil.includes(id)));
  });

  it('hash streut', () => {
    expect(hash('a')).not.toBe(hash('b'));
    expect(hash('x')).toBe(hash('x'));
  });
});

describe('Stapel', () => {
  it('lässt bereits geswipte Rezepte weg und behält die Position', () => {
    const { stapel, passend } = stapelBauen(REZEPTE, leererSwipeFilter(), keine, 5, [], 'winter');
    expect(passend).toBe(REZEPTE.length);
    const geswipt = new Set(stapel.slice(0, 3).map((r) => r.id));
    const danach = stapelBauen(REZEPTE, leererSwipeFilter(), geswipt, 5, [], 'winter');
    expect(danach.stapel.map((r) => r.id)).toEqual(stapel.slice(3).map((r) => r.id));
    expect(danach.passend).toBe(REZEPTE.length);
  });

  it('filtert nach Küche, Zeit und vegetarisch', () => {
    const f = { ...leererSwipeFilter(), kueche: ['thai' as const], maxZeit: 45, vegetarisch: true };
    const { stapel } = stapelBauen(REZEPTE, f, keine, 1, [], 'winter');
    for (const r of stapel) {
      expect(r.kueche).toBe('thai');
      expect(r.zeit).toBeLessThanOrEqual(45);
      expect(istVegetarisch(r)).toBe(true);
    }
  });

  it('legt rückgängig gemachte Karten zuoberst', () => {
    const { stapel } = stapelBauen(REZEPTE, leererSwipeFilter(), keine, 9, [], 'winter');
    const letzte = stapel[stapel.length - 1].id;
    const neu = stapelBauen(REZEPTE, leererSwipeFilter(), keine, 9, [letzte, 'gibt-es-nicht'], 'winter');
    expect(neu.stapel[0].id).toBe(letzte);
    expect(neu.stapel).toHaveLength(stapel.length);
  });

  it('meldet leeren Stapel, wenn alles bewertet ist', () => {
    const alle = new Set(REZEPTE.map((r) => r.id));
    const { stapel, passend } = stapelBauen(REZEPTE, leererSwipeFilter(), alle, 3);
    expect(stapel).toHaveLength(0);
    expect(passend).toBe(REZEPTE.length);
  });
});

describe('Wurf', () => {
  it('entscheidet nach Weg oder Tempo', () => {
    expect(wurfRichtung(200, 0, 360)).toBe(1);
    expect(wurfRichtung(-200, 0, 360)).toBe(-1);
    expect(wurfRichtung(40, 0.1, 360)).toBe(0);
    expect(wurfRichtung(40, 0.9, 360)).toBe(1);
    expect(wurfRichtung(-40, -0.9, 360)).toBe(-1);
    expect(wurfRichtung(40, -0.9, 360)).toBe(0); // Gegenrichtung
    expect(wurfRichtung(10, 2, 360)).toBe(0); // zu wenig Weg
  });
});
