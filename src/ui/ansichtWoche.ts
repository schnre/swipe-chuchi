// Wochenplan: Montag bis Sonntag, Rezepte pro Tag, Einkaufsliste für die ganze Woche.
import { aendern, alleRezepte, beobachten, favoriten, grundvorrat, rezeptNachId, zustand } from '../daten/zustand';
import { ausIso, iso, kalenderwoche, kurzDatum, montag, plusTage, WOCHENTAGE } from '../logik/datum';
import { postenAusRezept, zusammenfuehren } from '../logik/einkauf';
import { normal } from '../logik/filter';
import type { Rezept } from '../typen';
import { aktionen, blattOeffnen } from './blatt';
import { h, leeren } from './dom';
import { icon } from './icons';
import { rezeptZeile } from './karte';
import type { Ansicht } from './router';
import { seite, stepper, suchfeld } from './seite';
import { toast } from './toast';

export function ansichtWoche(): Ansicht {
  let start = montag(new Date());
  const kopfText = h('div', { class: 'wochen-text' });
  const wochenwahl = h('div', { class: 'wochenwahl' },
    h('button', { class: 'nav-icon', 'aria-label': 'Vorherige Woche', onClick: () => { start = plusTage(start, -7); zeichnen(); } }, icon('zurueck')),
    kopfText,
    h('button', { class: 'nav-icon', 'aria-label': 'Nächste Woche', onClick: () => { start = plusTage(start, 7); zeichnen(); } }, icon('weiter')));
  const menue = h('button', { class: 'nav-icon', 'aria-label': 'Woche bearbeiten', onClick: () => wochenMenue() }, icon('ellipse'));
  const s = seite('Woche', { rechts: [menue] });
  const tage = h('div', { class: 'tage' });
  const aktionsLeiste = h('div', { class: 'knopf-reihe' },
    h('button', { class: 'knopf-primaer', onClick: () => einkaufFuerWoche() }, icon('korb'), 'Einkaufsliste'),
    h('button', { class: 'knopf-sekundaer', onClick: () => zufaelligFuellen() }, icon('wuerfel'), 'Vorschläge'));
  s.inhalt.append(wochenwahl, aktionsLeiste, tage);

  const tagesDaten = () => Array.from({ length: 7 }, (_, i) => plusTage(start, i));

  function zeichnen() {
    const ende = plusTage(start, 6);
    const dieseWoche = iso(start) === iso(montag(new Date()));
    leeren(kopfText);
    kopfText.append(h('strong', {}, dieseWoche ? 'Diese Woche' : `KW ${kalenderwoche(start)}`),
      h('span', {}, `${kurzDatum(start)} – ${kurzDatum(ende)}`));
    leeren(tage);
    const heute = iso(new Date());
    for (const [i, d] of tagesDaten().entries()) {
      const key = iso(d);
      const eintraege = zustand().plan[key] ?? [];
      const zeilen = eintraege.map((e, idx) => {
        const r = rezeptNachId(e.rezeptId);
        if (!r) return null;
        return rezeptZeile(r, {
          unter: `${e.portionen} Portionen`,
          rechts: h('button', {
            class: 'zeile-aktion', 'aria-label': 'Optionen', onClick: (ev: Event) => {
              ev.preventDefault();
              ev.stopPropagation();
              eintragMenue(key, idx, r);
            },
          }, icon('ellipse')),
        });
      });
      tage.append(h('div', { class: `tag${key === heute ? ' heute' : ''}${key < heute ? ' vorbei' : ''}` },
        h('div', { class: 'tag-kopf' },
          h('div', {}, h('span', { class: 'tag-name' }, WOCHENTAGE[i]), h('span', { class: 'tag-datum' }, key === heute ? 'Heute' : kurzDatum(d))),
          h('button', { class: 'tag-plus', 'aria-label': `Rezept für ${WOCHENTAGE[i]} hinzufügen`, onClick: () => rezeptWaehlen(key) }, icon('plus'))),
        zeilen.length ? h('div', { class: 'gruppe' }, zeilen)
          : h('button', { class: 'tag-leer', onClick: () => rezeptWaehlen(key) }, 'Noch nichts geplant')));
    }
  }

  function eintragMenue(key: string, idx: number, r: Rezept) {
    aktionen(r.titel, [
      { text: 'Rezept öffnen', fn: () => { location.hash = `#/rezept/${r.id}`; } },
      { text: 'Portionen ändern', fn: () => portionenAendern(key, idx) },
      { text: 'Auf anderen Tag verschieben', fn: () => verschieben(key, idx) },
      { text: 'Aus dem Plan entfernen', gefahr: true, fn: () => aendern((z) => { z.plan[key]?.splice(idx, 1); if (!z.plan[key]?.length) delete z.plan[key]; }) },
    ]);
  }

  function portionenAendern(key: string, idx: number) {
    let n = zustand().plan[key]?.[idx]?.portionen ?? 4;
    blattOeffnen({
      titel: 'Portionen',
      inhalt: h('div', { class: 'gruppe' }, h('div', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Portionen'), stepper(n, 1, 24, (x) => { n = x; }))),
      links: { text: 'Abbrechen' },
      rechts: { text: 'Sichern', fn: () => aendern((z) => { const e = z.plan[key]?.[idx]; if (e) e.portionen = n; }) },
    });
  }

  function verschieben(key: string, idx: number) {
    const b = blattOeffnen({
      titel: 'Verschieben auf',
      inhalt: h('div', { class: 'gruppe' }, tagesDaten().map((d, i) => h('button', {
        class: 'zeile zeile-knopf', onClick: () => {
          aendern((z) => {
            const [e] = z.plan[key]?.splice(idx, 1) ?? [];
            if (!z.plan[key]?.length) delete z.plan[key];
            if (e) (z.plan[iso(d)] ??= []).push(e);
          });
          b.schliessen();
        },
      }, h('span', { class: 'zeile-text' }, `${WOCHENTAGE[i]}, ${kurzDatum(d)}`)))),
      links: { text: 'Abbrechen' }, rechts: null,
    });
  }

  function rezeptWaehlen(key: string) {
    const fav = favoriten();
    let q = '';
    const liste = h('div', { class: 'gruppe' });
    const fuellen = () => {
      leeren(liste);
      const n = normal(q.trim());
      const treffer = alleRezepte()
        .filter((r) => !n || normal(r.titel).includes(n))
        .sort((a, b) => Number(fav.has(b.id)) - Number(fav.has(a.id)) || Number(b.gang === 'hauptgang') - Number(a.gang === 'hauptgang'))
        .slice(0, 60);
      liste.append(...treffer.map((r) => rezeptZeile(r, {
        unter: fav.has(r.id) ? '♥ Favorit' : undefined,
        rechts: icon('plus', 'zeile-pfeil'),
        onClick: () => {
          aendern((z) => { (z.plan[key] ??= []).push({ rezeptId: r.id, portionen: z.standardPortionen }); });
          b.schliessen();
        },
      })));
    };
    const such = suchfeld('Rezept suchen', '', (x) => { q = x; fuellen(); });
    such.input.setAttribute('autofocus', '');
    fuellen();
    const d = ausIso(key);
    const b = blattOeffnen({
      titel: `${WOCHENTAGE[(d.getDay() + 6) % 7]}, ${kurzDatum(d)}`, gross: true,
      inhalt: [h('div', { class: 'such-bereich' }, such.el), liste],
      links: { text: 'Abbrechen' }, rechts: null,
    });
  }

  function einkaufFuerWoche() {
    const gv = grundvorrat();
    const vorrat = new Set(zustand().vorrat);
    let neu: ReturnType<typeof postenAusRezept> = [];
    let anzahl = 0;
    for (const d of tagesDaten()) {
      for (const e of zustand().plan[iso(d)] ?? []) {
        const r = rezeptNachId(e.rezeptId);
        if (!r) continue;
        anzahl++;
        neu = zusammenfuehren(neu, postenAusRezept(r, e.portionen, { grundvorrat: gv, vorrat }));
      }
    }
    if (!anzahl) {
      toast('Diese Woche ist noch nichts geplant');
      return;
    }
    aendern((z) => { z.einkauf = zusammenfuehren(z.einkauf, neu); });
    toast(`Zutaten für ${anzahl} ${anzahl === 1 ? 'Gericht' : 'Gerichte'} hinzugefügt`, { text: 'Anzeigen', fn: () => { location.hash = '#/einkauf'; } });
  }

  function zufaelligFuellen() {
    const fav = favoriten();
    const geplant = new Set(Object.values(zustand().plan).flat().map((e) => e.rezeptId));
    const pool = alleRezepte().filter((r) => r.gang === 'hauptgang' && !geplant.has(r.id));
    // Favoriten doppelt gewichten, Abwechslung bei Küche und Hauptzutat
    const gewichtet = pool.flatMap((r) => (fav.has(r.id) ? [r, r] : [r]));
    const leer = tagesDaten().filter((d) => iso(d) >= iso(new Date()) && !(zustand().plan[iso(d)]?.length));
    if (!leer.length) {
      toast('Alle Tage sind schon geplant');
      return;
    }
    const gewaehlt: Rezept[] = [];
    for (let i = 0; i < leer.length && gewichtet.length; i++) {
      for (let versuch = 0; versuch < 30; versuch++) {
        const r = gewichtet[Math.floor(Math.random() * gewichtet.length)];
        const letztes = gewaehlt.at(-1);
        if (gewaehlt.includes(r)) continue;
        if (letztes && versuch < 20 && (letztes.hauptzutat === r.hauptzutat || (r.zeit > 60 && ![5, 6].includes((leer[i].getDay() + 6) % 7)))) continue;
        gewaehlt.push(r);
        break;
      }
    }
    aendern((z) => {
      gewaehlt.forEach((r, i) => { z.plan[iso(leer[i])] = [{ rezeptId: r.id, portionen: z.standardPortionen }]; });
    });
    toast(gewaehlt.length === 1 ? '1 Vorschlag eingeplant' : `${gewaehlt.length} Vorschläge eingeplant`, {
      text: 'Rückgängig', fn: () => aendern((z) => { for (const d of leer) delete z.plan[iso(d)]; }),
    });
  }

  function wochenMenue() {
    aktionen('Woche', [
      { text: 'Zur aktuellen Woche', fn: () => { start = montag(new Date()); zeichnen(); } },
      { text: 'Leere Tage mit Vorschlägen füllen', fn: zufaelligFuellen },
      { text: 'Einkaufsliste für die Woche', fn: einkaufFuerWoche },
      { text: 'Woche leeren', gefahr: true, fn: () => {
        if (!confirm('Alle Einträge dieser Woche entfernen?')) return;
        aendern((z) => { for (const d of tagesDaten()) delete z.plan[iso(d)]; });
      } },
    ]);
  }

  zeichnen();
  beobachten(() => { if (s.el.isConnected) zeichnen(); });
  return {
    el: s.el,
    titel: 'Woche',
    anzeigen(params) {
      const d = params.get('d');
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) start = montag(ausIso(d));
      zeichnen();
    },
  };
}
