import { describe, expect, it } from 'vitest';
import {
  aenderungenErkennen, codeNormalisieren, eintraegeMischen, ersteVerbindungMischen, GETEILTE_TEILE,
  matchesBerechnen, PERSOENLICHE_TEILE, stabil, werteAusZustand, zustandAusStand,
  type Aenderung, type Teile,
} from '../src/daten/mischen';
import { leererZustand } from '../src/daten/zustand';
import type { AppZustand, EinkaufPosten } from '../src/typen';

const posten = (id: string, text: string, erledigt = false): EinkaufPosten => ({ id, text, erledigt });

/** Simuliert ein Gerät: lokaler Zustand + Stand, erkennt Änderungen wie sync.ts. */
function geraet(name: string, start?: AppZustand) {
  let z = start ?? leererZustand();
  const stand: Teile = {};
  let uhr = 1000;
  const erkennen = () => aenderungenErkennen(stand, werteAusZustand(z, GETEILTE_TEILE), uhr++, name);
  erkennen();
  return {
    get z() { return z; },
    stand,
    tick(ms: number) { uhr += ms; },
    aendern(fn: (z: AppZustand) => void): Aenderung[] {
      fn(z);
      return erkennen();
    },
    empfangen(a: Aenderung[]) {
      erkennen();
      const neu = eintraegeMischen(stand, a);
      z = zustandAusStand(z, stand, GETEILTE_TEILE);
      return neu;
    },
  };
}

describe('Sync: Änderungen erkennen', () => {
  it('erkennt neue, geänderte und gelöschte Einträge', () => {
    const stand: Teile = {};
    const z = leererZustand();
    z.einkauf = [posten('a', 'Milch'), posten('b', 'Brot')];
    expect(aenderungenErkennen(stand, werteAusZustand(z, ['einkauf']), 1, 'g')).toHaveLength(2);
    expect(aenderungenErkennen(stand, werteAusZustand(z, ['einkauf']), 2, 'g')).toHaveLength(0);
    z.einkauf[0].erledigt = true;
    z.einkauf.pop();
    const a = aenderungenErkennen(stand, werteAusZustand(z, ['einkauf']), 3, 'g');
    expect(a.map((x) => [x.schluessel, !!x.eintrag.d])).toEqual([['a', false], ['b', true]]);
  });

  it('vergleicht unabhängig von der Schlüsselreihenfolge (jsonb)', () => {
    expect(stabil({ b: 1, a: [{ y: 2, x: 1 }] })).toBe(stabil({ a: [{ x: 1, y: 2 }], b: 1 }));
  });

  it('kopiert Werte, damit spätere Änderungen am Zustand den Stand nicht verfälschen', () => {
    const stand: Teile = {};
    const z = leererZustand();
    z.einkauf = [posten('a', 'Milch')];
    aenderungenErkennen(stand, werteAusZustand(z, ['einkauf']), 1, 'g');
    z.einkauf[0].erledigt = true;
    expect(aenderungenErkennen(stand, werteAusZustand(z, ['einkauf']), 2, 'g')).toHaveLength(1);
  });
});

describe('Sync: gleichzeitige Änderungen', () => {
  it('beide haken im Laden verschiedene Artikel ab – beides bleibt', () => {
    const start = leererZustand();
    start.einkauf = [posten('a', 'Milch'), posten('b', 'Brot'), posten('c', 'Käse')];
    const anna = geraet('anna', structuredClone(start));
    const beat = geraet('beat', structuredClone(start));
    anna.empfangen(beat.aendern(() => {})); // gleicher Ausgangsstand

    const vonAnna = anna.aendern((z) => { z.einkauf[0].erledigt = true; });
    const vonBeat = beat.aendern((z) => { z.einkauf[1].erledigt = true; z.einkauf.unshift(posten('d', 'Eier')); });
    anna.empfangen(vonBeat);
    beat.empfangen(vonAnna);

    for (const g of [anna, beat]) {
      const e = Object.fromEntries(g.z.einkauf.map((p) => [p.id, p.erledigt]));
      expect(e).toEqual({ a: true, b: true, c: false, d: false });
    }
    expect(anna.z.einkauf[0].id).toBe('d'); // neue Posten erscheinen oben
  });

  it('Vorrat und Wochenplan gleichzeitig ändern', () => {
    const anna = geraet('anna');
    const beat = geraet('beat');
    const a = anna.aendern((z) => { z.vorrat.push('milch', 'eier'); });
    const b = beat.aendern((z) => { z.plan['2026-11-23'] = [{ rezeptId: 'roesti', portionen: 2 }]; });
    anna.empfangen(b);
    beat.empfangen(a);
    for (const g of [anna, beat]) {
      expect(g.z.vorrat.sort()).toEqual(['eier', 'milch']);
      expect(g.z.plan['2026-11-23']).toEqual([{ rezeptId: 'roesti', portionen: 2 }]);
    }
  });

  it('gleicher Eintrag: der spätere gewinnt, auf beiden Geräten gleich', () => {
    const anna = geraet('anna');
    const beat = geraet('beat');
    const a = anna.aendern((z) => { z.notizen.roesti = 'mehr Butter'; });
    beat.tick(50);
    const b = beat.aendern((z) => { z.notizen.roesti = 'weniger Salz'; });
    anna.empfangen(b);
    beat.empfangen(a);
    expect(anna.z.notizen.roesti).toBe('weniger Salz');
    expect(beat.z.notizen.roesti).toBe('weniger Salz');
  });

  it('Löschen gewinnt gegen ältere Änderung, nicht gegen neuere', () => {
    const start = leererZustand();
    start.einkauf = [posten('a', 'Milch')];
    const anna = geraet('anna', structuredClone(start));
    const beat = geraet('beat', structuredClone(start));
    beat.empfangen(anna.aendern(() => {}));
    anna.empfangen(Object.entries(beat.stand.einkauf).map(([schluessel, eintrag]) => ({ teil: 'einkauf', schluessel, eintrag })));
    const loeschen = anna.aendern((z) => { z.einkauf = []; });
    beat.tick(100);
    const abhaken = beat.aendern((z) => { z.einkauf[0].erledigt = true; });
    beat.empfangen(loeschen);
    anna.empfangen(abhaken);
    expect(anna.z.einkauf.map((p) => p.erledigt)).toEqual([true]);
    expect(beat.z.einkauf.map((p) => p.erledigt)).toEqual([true]);
  });

  it('eigenes Echo ändert nichts', () => {
    const anna = geraet('anna');
    const a = anna.aendern((z) => { z.vorrat.push('milch'); });
    expect(anna.empfangen(a)).toEqual([]);
    expect(anna.z.vorrat).toEqual(['milch']);
  });
});

describe('Sync: erste Verbindung', () => {
  it('beitreten: Server-Daten bleiben, lokale kommen dazu, lokale Löschungen zählen nicht', () => {
    const entfernt: Teile = {
      vorrat: { milch: { w: 1, t: 5, g: 'p' } },
      notizen: { roesti: { w: 'vom Partner', t: 5, g: 'p' } },
      einkauf: { x: { t: 5, g: 'p', d: 1 } },
    };
    const lokal: Teile = {
      vorrat: { eier: { w: 1, t: 1, g: 'ich' }, milch: { t: 9, g: 'ich', d: 1 } },
      notizen: { roesti: { w: 'meine', t: 9, g: 'ich' }, fondue: { w: 'neu', t: 1, g: 'ich' } },
      einkauf: { x: { w: posten('x', 'Brot'), t: 1, g: 'ich' } },
    };
    const { stand, hochladen } = ersteVerbindungMischen(lokal, entfernt, 100, 'ich');
    expect(Object.keys(stand.vorrat).filter((k) => !stand.vorrat[k].d).sort()).toEqual(['eier', 'milch']);
    expect(stand.notizen.roesti.w).toBe('vom Partner');
    expect(stand.notizen.fondue.w).toBe('neu');
    expect(stand.einkauf.x.d).toBeUndefined();
    expect(hochladen.map((a) => `${a.teil}/${a.schluessel}`).sort()).toEqual(['einkauf/x', 'notizen/fondue', 'vorrat/eier']);
    expect(hochladen.every((a) => a.eintrag.t > 5)).toBe(true);
  });

  it('gründen (leerer Server): alles Lokale wird hochgeladen', () => {
    const z = leererZustand();
    z.vorrat = ['milch'];
    z.grundvorrat = ['salz'];
    const lokal: Teile = {};
    aenderungenErkennen(lokal, werteAusZustand(z, GETEILTE_TEILE), 1, 'ich');
    const { hochladen } = ersteVerbindungMischen(lokal, {}, 2, 'ich');
    expect(hochladen.map((a) => a.teil).sort()).toEqual(['grundvorrat', 'vorrat']);
  });
});

describe('Sync: Zustand aufbauen', () => {
  it('persönliche Teile übernehmen und Reihenfolge der Favoriten erhalten', () => {
    const z = leererZustand();
    z.favoriten = ['b', 'a'];
    const stand: Teile = {};
    aenderungenErkennen(stand, werteAusZustand(z, PERSOENLICHE_TEILE), 1, 'g');
    eintraegeMischen(stand, [
      { teil: 'favoriten', schluessel: 'c', eintrag: { w: 1, t: 5, g: 'h' } },
      { teil: 'thema', schluessel: '_', eintrag: { w: 'dunkel', t: 5, g: 'h' } },
      { teil: 'portionen', schluessel: '_', eintrag: { w: 2, t: 5, g: 'h' } },
    ]);
    const neu = zustandAusStand(z, stand, PERSOENLICHE_TEILE);
    expect(neu.favoriten).toEqual(['c', 'b', 'a']);
    expect(neu.thema).toBe('dunkel');
    expect(neu.standardPortionen).toBe(2);
  });

  it('Grundvorrat-Grabstein heisst wieder Standard', () => {
    const z = leererZustand();
    z.grundvorrat = ['salz'];
    const stand: Teile = {};
    aenderungenErkennen(stand, werteAusZustand(z, ['grundvorrat']), 1, 'g');
    eintraegeMischen(stand, [{ teil: 'grundvorrat', schluessel: '_', eintrag: { t: 9, g: 'h', d: 1 } }]);
    expect(zustandAusStand(z, stand, ['grundvorrat']).grundvorrat).toBeNull();
  });
});

describe('Swipes', () => {
  it('Match nur, wenn alle mögen; neuester zuerst', () => {
    const ich = { a: { g: true, t: 1 }, b: { g: true, t: 2 }, c: { g: false, t: 3 }, d: { g: true, t: 4, d: 1 as const } };
    const partner = { a: { g: true, t: 10 }, b: { g: true, t: 5 }, c: { g: true, t: 3 }, d: { g: true, t: 4 } };
    expect(matchesBerechnen(ich, [partner])).toEqual(['a', 'b']);
    expect(matchesBerechnen(ich, [])).toEqual([]);
  });
});

describe('Einladungscode', () => {
  it('normalisiert Eingaben', () => {
    expect(codeNormalisieren(' abc-def ')).toBe('ABCDEF');
    expect(codeNormalisieren('ab c2 3x')).toBe('ABC23X');
  });
});
