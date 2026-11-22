// Zu Hause: Vorrat wählen → passende Rezepte, sortiert nach fehlenden Zutaten.
import { KATEGORIEN, ZUTATEN } from '../daten/zutaten';
import { aendern, alleRezepte, beobachten, grundvorrat, zustand } from '../daten/zustand';
import { normal } from '../logik/filter';
import { vorschlaege, type Bewertung } from '../logik/vorrat';
import type { Kategorie } from '../typen';
import { h, leeren } from './dom';
import { icon } from './icons';
import { rezeptBild } from './karte';
import type { Ansicht } from './router';
import { leer, segmente, seite, suchfeld } from './seite';

// Zutaten, die man typischerweise «zu Hause hat» – oben in jeder Kategorie.
const BELIEBT = ['kartoffeln', 'zwiebel', 'knoblauch', 'rueebli', 'tomaten', 'lauch', 'champignons', 'peperoni', 'zucchetti', 'eier', 'milch',
  'rahm', 'gruyere', 'parmesan', 'reibkaese', 'hackfleisch', 'pouletbrust', 'speck', 'spaghetti', 'hoernli', 'reis', 'jasminreis', 'aepfel',
  'zitrone', 'kokosmilch', 'passata', 'brot'];

/** Im Vorrat klingt die Mehrzahl natürlicher («Eier», «Zwiebeln»). */
function anzeigeName(id: string): string {
  return ZUTATEN[id]?.p ?? ZUTATEN[id]?.n ?? id;
}

export function ansichtZuhause(): Ansicht {
  const s = seite('Zu Hause', {
    untertitel: h('p', { class: 'titel-unter' }, 'Wähle, was du da hast – Chuchi zeigt dir, was du daraus kochen kannst.'),
  });
  let modus: 'vorschlaege' | 'zutaten' = zustand().vorrat.length ? 'vorschlaege' : 'zutaten';
  let maxFehlend = 2;
  let suche = '';

  const auswahl = h('div', { class: 'vorrat-auswahl' });
  const umschalter = h('div', { class: 'umschalter' });
  const inhalt = h('div', {});
  const such = suchfeld('Zutat suchen, z. B. Lauch', '', (q) => { suche = q; if (modus !== 'zutaten') { modus = 'zutaten'; } zeichnen(); });
  s.inhalt.append(h('div', { class: 'such-bereich' }, such.el), auswahl, umschalter, inhalt);

  const vorrat = () => new Set(zustand().vorrat);
  function umschalten(id: string) {
    aendern((z) => {
      const i = z.vorrat.indexOf(id);
      if (i >= 0) z.vorrat.splice(i, 1);
      else z.vorrat.push(id);
    });
  }

  function auswahlZeichnen() {
    leeren(auswahl);
    const v = zustand().vorrat;
    if (!v.length) return;
    auswahl.append(
      h('div', { class: 'auswahl-kopf' },
        h('span', {}, `Im Vorrat · ${v.length}`),
        h('button', { class: 'text-knopf', onClick: () => aendern((z) => { z.vorrat = []; }) }, 'Alle entfernen')),
      h('div', { class: 'chip-wolke' }, v.map((id) =>
        h('button', { class: 'chip aktiv chip-x', 'aria-label': `${anzeigeName(id)} entfernen`, onClick: () => umschalten(id) },
          anzeigeName(id), h('span', { class: 'chip-kreuz', 'aria-hidden': 'true' }, '×')))),
    );
  }

  function umschalterZeichnen(anzahl: number) {
    leeren(umschalter);
    umschalter.append(segmente([
      { wert: 'vorschlaege' as const, name: anzahl ? `Vorschläge (${anzahl})` : 'Vorschläge' },
      { wert: 'zutaten' as const, name: 'Zutaten wählen' },
    ], modus, (m) => { modus = m; zeichnen(); }, 'Ansicht'));
  }

  function bewertungZeile(b: Bewertung): HTMLElement {
    const r = b.rezept;
    const prozent = Math.round(b.anteil * 100);
    const ring = h('div', { class: `ring${b.fehlend.length === 0 ? ' voll' : ''}`, style: `--p:${prozent}`, 'aria-label': `${prozent} % vorhanden` },
      h('span', {}, b.fehlend.length === 0 ? '✓' : `${prozent}%`));
    const name = (id: string) => ZUTATEN[id]?.n ?? id;
    return h('a', { class: 'vorschlag', href: `#/rezept/${r.id}` },
      rezeptBild(r, 'bild-mittel'),
      h('div', { class: 'vorschlag-text' },
        h('div', { class: 'zeile-titel' }, r.titel),
        h('div', { class: 'vorschlag-hat' }, h('span', { class: 'gruen' }, '✓ '), b.genutzt.map(name).join(', ')),
        b.fehlend.length
          ? h('div', { class: 'vorschlag-fehlt' }, h('span', {}, 'Es fehlt: '), b.fehlend.map(name).join(', '))
          : h('div', { class: 'vorschlag-alles' }, 'Du hast alles!')),
      ring);
  }

  function vorschlaegeZeichnen(liste: Bewertung[]) {
    if (!zustand().vorrat.length) {
      inhalt.append(leer('🧺', 'Noch nichts im Vorrat', 'Tippe unter «Zutaten wählen» an, was du zu Hause hast.',
        h('button', { class: 'knopf-primaer', onClick: () => { modus = 'zutaten'; zeichnen(); } }, 'Zutaten wählen')));
      return;
    }
    inhalt.append(h('div', { class: 'filter-zeile' }, h('span', { class: 'gruppe-titel' }, 'Fehlende Zutaten höchstens'),
      segmente([{ wert: 0, name: '0' }, { wert: 1, name: '1' }, { wert: 2, name: '2' }, { wert: 3, name: '3' }, { wert: 99, name: 'Alle' }],
        maxFehlend, (w) => { maxFehlend = w; zeichnen(); }, 'Fehlende Zutaten')));
    if (!liste.length) {
      inhalt.append(leer('🤔', 'Kein passendes Rezept', 'Erlaube mehr fehlende Zutaten oder wähle weitere Zutaten aus.'));
      return;
    }
    inhalt.append(h('div', { class: 'vorschlaege' }, liste.slice(0, 40).map(bewertungZeile)),
      h('p', { class: 'gruppe-fuss' }, 'Salz, Pfeffer, Öl, Butter, Mehl und Zucker zählen als Grundvorrat. Anpassen unter «Meine».'));
  }

  function zutatenZeichnen() {
    const v = vorrat();
    const gv = grundvorrat();
    const q = normal(suche.trim());
    // Nur Grundformen anzeigen (Varianten wie «festkochend» zählen automatisch mit)
    const ids = Object.keys(ZUTATEN).filter((id) => !ZUTATEN[id].v && !gv.has(id) && id !== 'wasser');
    if (q) {
      const treffer = ids.filter((id) => normal(`${ZUTATEN[id].n} ${ZUTATEN[id].p ?? ''}`).includes(q));
      inhalt.append(treffer.length
        ? h('div', { class: 'chip-wolke gross' }, treffer.map((id) => zutatChip(id, v)))
        : leer('🔍', 'Keine Zutat gefunden', 'Versuche einen anderen Begriff.'));
      return;
    }
    inhalt.append(h('h3', { class: 'gruppe-titel' }, 'Häufig'), h('div', { class: 'chip-wolke gross' }, BELIEBT.filter((id) => ZUTATEN[id]).map((id) => zutatChip(id, v))));
    const proKat = new Map<Kategorie, string[]>();
    for (const id of ids) {
      if (BELIEBT.includes(id)) continue;
      const k = ZUTATEN[id].k;
      if (!proKat.has(k)) proKat.set(k, []);
      proKat.get(k)!.push(id);
    }
    const sortiert = [...proKat.entries()].sort((a, b) => KATEGORIEN[a[0]].reihenfolge - KATEGORIEN[b[0]].reihenfolge);
    for (const [k, liste] of sortiert) {
      const det = h('details', { class: 'kategorie' },
        h('summary', {}, h('span', { class: 'kategorie-emoji' }, KATEGORIEN[k].emoji), KATEGORIEN[k].name,
          h('span', { class: 'kategorie-zahl' }, String(liste.filter((id) => v.has(id)).length || '')), icon('weiter', 'kategorie-pfeil')),
        h('div', { class: 'chip-wolke gross' }, liste.sort((a, b) => anzeigeName(a).localeCompare(anzeigeName(b), 'de-CH')).map((id) => zutatChip(id, v))));
      inhalt.append(det);
    }
  }

  function zutatChip(id: string, v: Set<string>) {
    const an = v.has(id);
    return h('button', { class: `chip${an ? ' aktiv' : ''}`, 'aria-pressed': String(an), onClick: () => umschalten(id) },
      an ? '✓ ' : '', anzeigeName(id));
  }

  // Offene Kategorien beim Neuzeichnen behalten
  function zeichnen() {
    const offen = new Set([...inhalt.querySelectorAll('details[open] summary')].map((x) => x.textContent));
    const liste = vorschlaege(alleRezepte(), vorrat(), grundvorrat(), maxFehlend);
    auswahlZeichnen();
    umschalterZeichnen(liste.length);
    leeren(inhalt);
    if (modus === 'vorschlaege') vorschlaegeZeichnen(liste);
    else zutatenZeichnen();
    for (const d of inhalt.querySelectorAll('details')) if (offen.has(d.querySelector('summary')!.textContent)) (d as HTMLDetailsElement).open = true;
  }

  zeichnen();
  beobachten(() => { if (s.el.isConnected) zeichnen(); });
  return { el: s.el, titel: 'Zu Hause', anzeigen() { zeichnen(); } };
}

