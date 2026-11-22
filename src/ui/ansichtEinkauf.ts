// Einkaufsliste: nach Abteilungen gruppiert, abhaken, eigene Artikel, teilen.
import { KATEGORIEN } from '../daten/zutaten';
import { aendern, beobachten, zustand } from '../daten/zustand';
import { alsText, neueId, postenKategorie, postenText } from '../logik/einkauf';
import type { EinkaufPosten, Kategorie } from '../typen';
import { aktionen } from './blatt';
import { h, leeren } from './dom';
import { icon } from './icons';
import type { Ansicht } from './router';
import { leer, seite } from './seite';
import { toast } from './toast';

export function ansichtEinkauf(): Ansicht {
  const menue = h('button', { class: 'nav-icon', 'aria-label': 'Liste bearbeiten', onClick: () => listenMenue() }, icon('ellipse'));
  const teilenKnopf = h('button', { class: 'nav-icon', 'aria-label': 'Liste teilen', onClick: () => teilen() }, icon('teilen'));
  const s = seite('Einkauf', { rechts: [teilenKnopf, menue] });
  const eingabe = h('input', { class: 'neu-input', placeholder: 'Artikel hinzufügen', 'aria-label': 'Artikel hinzufügen', enterkeyhint: 'done' }) as HTMLInputElement;
  const formular = h('form', { class: 'neu-zeile' }, h('span', { class: 'neu-plus' }, icon('plus')), eingabe);
  formular.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = eingabe.value.trim();
    if (!t) return;
    aendern((z) => { z.einkauf.unshift({ id: neueId(), text: t, erledigt: false }); });
    eingabe.value = '';
  });
  const liste = h('div', {});
  s.inhalt.append(h('div', { class: 'gruppe' }, formular), liste);

  function umschalten(id: string) {
    aendern((z) => { const p = z.einkauf.find((x) => x.id === id); if (p) p.erledigt = !p.erledigt; });
  }

  function zeile(p: EinkaufPosten): HTMLElement {
    const t = postenText(p);
    const el = h('div', { class: `zeile einkauf-zeile${p.erledigt ? ' erledigt' : ''}` },
      h('button', { class: 'kreis', role: 'checkbox', 'aria-checked': String(p.erledigt), 'aria-label': t.name, onClick: () => umschalten(p.id) }, icon('haken')),
      h('div', { class: 'zeile-text', onClick: () => umschalten(p.id) },
        h('div', { class: 'zeile-titel' }, t.menge ? h('span', { class: 'menge' }, `${t.menge} `) : null, t.name),
        p.quelle ? h('div', { class: 'zeile-unter' }, p.quelle) : null),
      h('button', { class: 'zeile-aktion', 'aria-label': `${t.name} löschen`, onClick: () => loeschen(p) }, icon('kreuz')));
    return el;
  }

  function loeschen(p: EinkaufPosten) {
    const index = zustand().einkauf.findIndex((x) => x.id === p.id);
    aendern((z) => { z.einkauf = z.einkauf.filter((x) => x.id !== p.id); });
    toast('Gelöscht', { text: 'Rückgängig', fn: () => aendern((z) => { z.einkauf.splice(index, 0, p); }) });
  }

  function zeichnen() {
    leeren(liste);
    const alle = zustand().einkauf;
    if (!alle.length) {
      liste.append(leer('🛒', 'Die Liste ist leer', 'Füge Zutaten aus einem Rezept oder aus dem Wochenplan hinzu – oder tippe oben einen Artikel ein.',
        h('a', { class: 'knopf-sekundaer', href: '#/woche' }, 'Zum Wochenplan')));
      return;
    }
    const offen = alle.filter((p) => !p.erledigt);
    const erledigt = alle.filter((p) => p.erledigt);
    const gruppen = new Map<string, EinkaufPosten[]>();
    for (const p of offen) {
      const k = postenKategorie(p);
      if (!gruppen.has(k)) gruppen.set(k, []);
      gruppen.get(k)!.push(p);
    }
    const rang = (k: string) => (k === 'andere' ? -1 : KATEGORIEN[k as Kategorie]?.reihenfolge ?? 99);
    for (const [k, posten] of [...gruppen.entries()].sort((a, b) => rang(a[0]) - rang(b[0]))) {
      const kat = KATEGORIEN[k as Kategorie];
      liste.append(h('div', { class: 'gruppe-block' },
        h('h3', { class: 'gruppe-titel' }, kat ? `${kat.emoji}  ${kat.name}` : '✏️  Eigene Artikel'),
        h('div', { class: 'gruppe' }, posten.map(zeile))));
    }
    if (!offen.length) liste.append(leer('🎉', 'Alles eingekauft', 'Super! Die erledigten Artikel findest du unten.'));
    if (erledigt.length) {
      liste.append(h('details', { class: 'erledigt-block' },
        h('summary', { class: 'gruppe-titel' }, `Erledigt · ${erledigt.length}`, icon('weiter', 'kategorie-pfeil')),
        h('div', { class: 'gruppe' }, erledigt.map(zeile)),
        h('button', { class: 'text-knopf gefahr', onClick: () => aendern((z) => { z.einkauf = z.einkauf.filter((p) => !p.erledigt); }) }, 'Erledigte löschen')));
    }
  }

  function teilen() {
    const text = alsText(zustand().einkauf);
    if (!text) {
      toast('Nichts zu teilen');
      return;
    }
    const voll = `Einkaufsliste\n${text}`;
    if (navigator.share) navigator.share({ title: 'Einkaufsliste', text: voll }).catch(() => {});
    else navigator.clipboard?.writeText(voll).then(() => toast('Liste kopiert'), () => toast('Kopieren nicht möglich'));
  }

  function listenMenue() {
    aktionen('Einkaufsliste', [
      { text: 'Liste teilen oder kopieren', fn: teilen },
      { text: 'Alle als erledigt markieren', fn: () => aendern((z) => { z.einkauf.forEach((p) => { p.erledigt = true; }); }) },
      { text: 'Erledigte löschen', fn: () => aendern((z) => { z.einkauf = z.einkauf.filter((p) => !p.erledigt); }) },
      { text: 'Ganze Liste löschen', gefahr: true, fn: () => {
        const alt = zustand().einkauf;
        aendern((z) => { z.einkauf = []; });
        toast('Liste gelöscht', { text: 'Rückgängig', fn: () => aendern((z) => { z.einkauf = alt; }) });
      } },
    ]);
  }

  zeichnen();
  beobachten(() => { if (s.el.isConnected) zeichnen(); });
  return { el: s.el, titel: 'Einkauf', anzeigen() { zeichnen(); } };
}
