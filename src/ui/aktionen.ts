// Gemeinsame Aktionen: Rezept in den Wochenplan legen, Zutaten auf die Einkaufsliste setzen.
import { aendern, grundvorrat, zustand } from '../daten/zustand';
import { iso, kurzDatum, montag, plusTage, WOCHENTAGE } from '../logik/datum';
import { postenAusRezept, zusammenfuehren } from '../logik/einkauf';
import type { Rezept } from '../typen';
import { blattOeffnen } from './blatt';
import { h } from './dom';
import { icon } from './icons';
import { stepper } from './seite';
import { toast } from './toast';

export function aufEinkaufsliste(r: Rezept, portionen: number): number {
  const neu = postenAusRezept(r, portionen, { grundvorrat: grundvorrat(), vorrat: new Set(zustand().vorrat) });
  aendern((z) => { z.einkauf = zusammenfuehren(z.einkauf, neu); });
  const offen = neu.filter((p) => !p.erledigt).length;
  toast(`${offen} Zutaten auf der Einkaufsliste`, { text: 'Anzeigen', fn: () => { location.hash = '#/einkauf'; } });
  return offen;
}

export function zumPlan(r: Rezept, portionenStart?: number, vorgabeTag?: string): void {
  let portionen = portionenStart ?? zustand().standardPortionen;
  const heute = new Date();
  const start = montag(heute);
  const tage = Array.from({ length: 14 }, (_, i) => plusTage(start, i)).filter((d) => iso(d) >= iso(heute));
  const liste = h('div', { class: 'gruppe' }, tage.map((d) => {
    const key = iso(d);
    const belegt = zustand().plan[key]?.length ?? 0;
    const name = key === iso(heute) ? 'Heute' : key === iso(plusTage(heute, 1)) ? 'Morgen' : WOCHENTAGE[(d.getDay() + 6) % 7];
    return h('button', {
      class: `zeile zeile-knopf${key === vorgabeTag ? ' gewaehlt' : ''}`, onClick: () => {
        aendern((z) => { (z.plan[key] ??= []).push({ rezeptId: r.id, portionen }); });
        b.schliessen();
        toast(`${r.titel} am ${name === 'Heute' || name === 'Morgen' ? name.toLowerCase() : name} eingeplant`, { text: 'Woche', fn: () => { location.hash = `#/woche?d=${key}`; } });
      },
    }, h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, name), h('span', { class: 'zeile-unter' }, kurzDatum(d))),
    belegt ? h('span', { class: 'zaehler-pille' }, `${belegt} geplant`) : null, icon('plus', 'zeile-pfeil'));
  }));
  const b = blattOeffnen({
    titel: 'Zum Wochenplan',
    inhalt: [
      h('div', { class: 'gruppe' }, h('div', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Portionen'),
        stepper(portionen, 1, 20, (n) => { portionen = n; }))),
      h('h3', { class: 'gruppe-titel' }, 'Tag wählen'),
      liste,
    ],
    links: { text: 'Abbrechen' },
    rechts: null,
  });
}
