// Meine: Favoriten, zuletzt angesehen, eigene Rezepte, Einstellungen, Datensicherung, Info.
import { KATEGORIEN, STANDARD_GRUNDVORRAT, ZUTATEN } from '../daten/zutaten';
import { haushaltLesen } from '../daten/haushalt';
import { gemeinsameRezepte, haushaltStatus, swipesBeobachten } from '../daten/swipes';
import { aendern, beobachten, ersetzen, grundvorrat, normalisieren, rezeptNachId, zustand } from '../daten/zustand';
import type { Kategorie, Rezept } from '../typen';
import { blattOeffnen } from './blatt';
import { h, leeren } from './dom';
import { haushaltBereich } from './haushaltBereich';
import { icon } from './icons';
import { rezeptKarte, rezeptZeile } from './karte';
import type { Ansicht } from './router';
import { gruppe, segmente, seite, stepper } from './seite';
import { toast } from './toast';

export function themaAnwenden(): void {
  const t = zustand().thema;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t === 'hell' ? 'light' : 'dark');
}

export function ansichtMeine(): Ansicht {
  const s = seite('Meine');
  const inhalt = h('div', {});
  const haushalt = haushaltBereich();
  s.inhalt.append(inhalt);

  function karussell(titel: string, rezepte: Rezept[], mehr?: string) {
    if (!rezepte.length) return null;
    return h('div', { class: 'gruppe-block' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { class: 'abschnitt' }, titel), mehr ? h('a', { class: 'text-knopf', href: mehr }, 'Alle') : null),
      h('div', { class: 'karussell' }, rezepte.map((r) => rezeptKarte(r))));
  }

  /** Gemeinsame Rezepte (Matches), neuester zuerst, mit Einstieg ins Swipen. */
  function gemeinsamBlock(): HTMLElement {
    const rezepte = gemeinsameRezepte().map(rezeptNachId).filter((r): r is Rezept => !!r);
    if (rezepte.length) {
      return h('div', { class: 'gruppe-block gemeinsam-block' },
        h('div', { class: 'abschnitt-kopf' }, h('h2', { class: 'abschnitt' }, `Gemeinsame Rezepte · ${rezepte.length}`),
          h('span', { class: 'abschnitt-links' },
            rezepte.length > 2 ? h('a', { class: 'text-knopf', href: '#/rezepte?gemeinsam=1' }, 'Alle') : null,
            h('a', { class: 'text-knopf', href: '#/swipe' }, 'Swipen'))),
        h('div', { class: 'karussell' }, rezepte.map((r) => rezeptKarte(r))));
    }
    const st = haushaltStatus();
    const text = st.haushalt && st.partnerName
      ? `Swipt beide durch die Rezepte – was dir und ${st.partnerName} gefällt, landet hier.`
      : st.konfiguriert
        ? 'Swipe durch die Rezepte und verbinde dich unten im Haushalt mit deinem Partner – was euch beiden gefällt, landet hier.'
        : 'Swipe durch die Rezepte – was euch beiden gefällt, landet hier, sobald ihr als Haushalt verbunden seid.';
    return h('div', { class: 'hinweis-karte gemeinsam-hinweis' }, h('div', { class: 'hinweis-emoji' }, '💞'),
      h('div', { class: 'hinweis-text' }, h('strong', {}, 'Gemeinsame Rezepte'), h('p', {}, text),
        h('a', { class: 'swipe-einstieg', href: '#/swipe' }, icon('karten'), h('span', {}, 'Swipen'))));
  }

  function zeichnen() {
    const z = zustand();
    leeren(inhalt);
    const fav = z.favoriten.map(rezeptNachId).filter((r): r is Rezept => !!r);
    const zuletzt = z.zuletzt.map(rezeptNachId).filter((r): r is Rezept => !!r);

    inhalt.append(
      gemeinsamBlock(),
      karussell(`Favoriten · ${fav.length}`, fav) ??
        h('div', { class: 'hinweis-karte' }, h('div', { class: 'hinweis-emoji' }, '♥'),
          h('div', {}, h('strong', {}, 'Noch keine Favoriten'), h('p', {}, 'Tippe bei einem Rezept auf das Herz, um es hier zu sammeln.'))),
      karussell('Zuletzt angesehen', zuletzt) ?? '',
      gruppe('Eigene Rezepte', [
        ...z.eigeneRezepte.map((r) => rezeptZeile(r)),
        h('a', { class: 'zeile zeile-knopf akzent', href: '#/neu' }, icon('plus', 'zeile-icon'), h('span', { class: 'zeile-text' }, 'Neues Rezept erfassen')),
      ], z.eigeneRezepte.length ? null : 'Erfasse deine eigenen Lieblingsrezepte – oder kopiere ein bestehendes Rezept und passe es an.'),
      haushalt,
      gruppe('Einstellungen', [
        h('div', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Darstellung'),
          segmente([{ wert: 'auto' as const, name: 'Auto' }, { wert: 'hell' as const, name: 'Hell' }, { wert: 'dunkel' as const, name: 'Dunkel' }],
            z.thema, (t) => { aendern((x) => { x.thema = t; }); themaAnwenden(); }, 'Darstellung')),
        h('div', { class: 'zeile' }, h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, 'Portionen'), h('span', { class: 'zeile-unter' }, 'Standard für den Wochenplan')),
          stepper(z.standardPortionen, 1, 12, (n) => aendern((x) => { x.standardPortionen = n; }))),
        h('button', { class: 'zeile zeile-knopf', onClick: () => grundvorratBearbeiten() },
          h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, 'Grundvorrat'), h('span', { class: 'zeile-unter' }, `${grundvorrat().size} Zutaten, die immer da sind`)),
          icon('weiter', 'zeile-pfeil')),
      ]),
      gruppe('Daten', [
        h('button', { class: 'zeile zeile-knopf', onClick: exportieren }, h('span', { class: 'zeile-text' }, 'Daten exportieren'), icon('pfeilRunter', 'zeile-pfeil')),
        h('button', { class: 'zeile zeile-knopf', onClick: importieren }, h('span', { class: 'zeile-text' }, 'Daten importieren'), icon('pfeilHoch', 'zeile-pfeil')),
      ], haushaltLesen().konto
        ? 'Alle Daten liegen auch auf diesem Gerät und sind offline verfügbar. Der Export ist eine zusätzliche Sicherung. Eigene Fotos sind nicht im Export enthalten.'
        : 'Favoriten, Notizen, eigene Rezepte, Wochenplan und Einkaufsliste werden nur auf diesem Gerät gespeichert. Mit dem Export kannst du sie auf ein anderes Gerät übertragen. Eigene Fotos sind nicht im Export enthalten.'),
      gruppe('Über Chuchi', [
        h('div', { class: 'zeile info-text' },
          h('p', {}, 'Die Rezepte in Chuchi sind eigene Rezepte im Stil der klassischen Schweizer, Thai- und italienischen Küche. Chuchi ist nicht mit Betty Bossi oder dem Tiptopf verbunden; der Link «Original bei Betty Bossi suchen» öffnet nur eine Websuche.'),
          h('p', {}, 'Die Fotos stammen aus der deutschsprachigen Wikipedia und stehen unter freien Lizenzen. Urheber und Lizenz stehen jeweils unter dem Bild.')),
      ]),
    );
  }

  function grundvorratBearbeiten() {
    const auswahl = new Set(grundvorrat());
    const kandidaten = Object.keys(ZUTATEN).filter((id) => !ZUTATEN[id].v && ['vorrat', 'gewuerze', 'backen', 'milch', 'asia', 'gemuese', 'getraenke'].includes(ZUTATEN[id].k));
    const proKat = new Map<Kategorie, string[]>();
    for (const id of kandidaten) {
      const k = ZUTATEN[id].k;
      if (!proKat.has(k)) proKat.set(k, []);
      proKat.get(k)!.push(id);
    }
    const koerper = h('div', {}, h('p', { class: 'blatt-info' }, 'Diese Zutaten zählen bei «Zu Hause» immer als vorhanden und kommen nicht auf die Einkaufsliste.'),
      [...proKat.entries()].sort((a, b) => KATEGORIEN[a[0]].reihenfolge - KATEGORIEN[b[0]].reihenfolge).map(([k, ids]) =>
        h('div', { class: 'filter-gruppe' }, h('h3', { class: 'gruppe-titel' }, `${KATEGORIEN[k].emoji}  ${KATEGORIEN[k].name}`),
          h('div', { class: 'chip-wolke' }, ids.sort((a, b) => ZUTATEN[a].n.localeCompare(ZUTATEN[b].n, 'de-CH')).map((id) => {
            const b = h('button', { class: `chip${auswahl.has(id) ? ' aktiv' : ''}`, 'aria-pressed': String(auswahl.has(id)) }, ZUTATEN[id].n);
            b.addEventListener('click', () => {
              if (auswahl.has(id)) auswahl.delete(id); else auswahl.add(id);
              b.classList.toggle('aktiv', auswahl.has(id));
              b.setAttribute('aria-pressed', String(auswahl.has(id)));
            });
            return b;
          })))));
    blattOeffnen({
      titel: 'Grundvorrat', gross: true, inhalt: koerper,
      links: { text: 'Standard', fn: () => aendern((z) => { z.grundvorrat = null; }) },
      rechts: { text: 'Sichern', fn: () => aendern((z) => { z.grundvorrat = [...auswahl]; }) },
    });
    void STANDARD_GRUNDVORRAT;
  }

  function exportieren() {
    const blob = new Blob([JSON.stringify(zustand(), null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `chuchi-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    toast('Export erstellt');
  }

  function importieren() {
    const input = h('input', { type: 'file', accept: 'application/json,.json' }) as HTMLInputElement;
    input.addEventListener('change', async () => {
      const datei = input.files?.[0];
      if (!datei) return;
      try {
        const neu = normalisieren(JSON.parse(await datei.text()));
        if (!confirm(haushaltLesen().haushalt
          ? 'Alle Daten durch den Import ersetzen? Im Haushalt gilt das auch für die geteilten Daten.'
          : 'Alle Daten auf diesem Gerät durch den Import ersetzen?')) return;
        ersetzen(neu);
        themaAnwenden();
        toast('Daten importiert');
      } catch {
        toast('Die Datei konnte nicht gelesen werden');
      }
    });
    input.click();
  }

  zeichnen();
  beobachten(() => { if (s.el.isConnected) zeichnen(); });
  swipesBeobachten(() => { if (s.el.isConnected) zeichnen(); });
  return { el: s.el, titel: 'Meine', anzeigen() { zeichnen(); } };
}
