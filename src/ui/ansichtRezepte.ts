// Rezepte: Suche, Schnellfilter, Filterblatt und Kartenraster.
import { gemeinsameRezepte, swipesBeobachten } from '../daten/swipes';
import { ANLAESSE, GAENGE, HAUPTZUTATEN, KUECHEN, SAISONS, SCHWIERIGKEITEN, ZEITEN } from '../daten/texte';
import { alleRezepte, beobachten, favoriten } from '../daten/zustand';
import { aktuelleSaison, anzahlAktiv, filtern, leererFilter, type Filter } from '../logik/filter';
import type { Kueche, Rezept } from '../typen';
import { blattOeffnen } from './blatt';
import { h, leeren } from './dom';
import { icon } from './icons';
import { rezeptBild, rezeptKarte } from './karte';
import type { Ansicht } from './router';
import { schalter, segmente, seite, suchfeld } from './seite';

const SPEICHER = 'chuchi:filter';

function filterLaden(): Filter {
  try {
    return { ...leererFilter(), ...JSON.parse(sessionStorage.getItem(SPEICHER) ?? '{}') };
  } catch {
    return leererFilter();
  }
}

export function ansichtRezepte(): Ansicht {
  let f = filterLaden();
  const filterKnopf = h('button', { class: 'nav-icon', 'aria-label': 'Filter', onClick: () => filterBlatt() });
  const s = seite('Rezepte', { rechts: [filterKnopf] });
  // Einstieg ins Swipen neben dem grossen Titel
  const titelblock = s.el.querySelector('.titelblock');
  titelblock?.classList.add('mit-aktion');
  titelblock?.append(h('a', { class: 'swipe-einstieg', href: '#/swipe' }, icon('karten'), h('span', {}, 'Swipen')));

  const suche = suchfeld('Gericht oder Zutat suchen', f.suche, (q) => { f.suche = q; aktualisieren(); });
  const kuechenLeiste = h('div', { class: 'leiste-kueche' });
  const chips = h('div', { class: 'chip-leiste', role: 'toolbar', 'aria-label': 'Schnellfilter' });
  const tipp = h('div', { class: 'tipp-bereich' });
  const kopf = h('div', { class: 'ergebnis-kopf' });
  const raster = h('div', { class: 'raster' });
  s.inhalt.append(h('div', { class: 'such-bereich' }, suche.el), kuechenLeiste, chips, tipp, kopf, raster);

  function speichern() {
    try {
      sessionStorage.setItem(SPEICHER, JSON.stringify(f));
    } catch { /* egal */ }
  }

  function kuechen() {
    const aktiv: Kueche | null = f.kueche.length === 1 ? f.kueche[0] : null;
    const werte: { wert: Kueche | null; name: string }[] = [
      { wert: null, name: 'Alle' },
      ...(['schweiz', 'thai', 'italien'] as Kueche[]).map((k) => ({ wert: k, name: `${KUECHEN[k].emoji} ${KUECHEN[k].name}` })),
    ];
    leeren(kuechenLeiste);
    kuechenLeiste.append(segmente(werte, aktiv, (k) => { f.kueche = k ? [k] : []; aktualisieren(); }, 'Küche'));
  }

  function chip(name: string, aktiv: boolean, fn: () => void) {
    return h('button', { class: `chip${aktiv ? ' aktiv' : ''}`, 'aria-pressed': String(aktiv), onClick: () => { fn(); aktualisieren(); } }, name);
  }

  function umschalten<T>(liste: T[], wert: T): T[] {
    return liste.includes(wert) ? liste.filter((x) => x !== wert) : [...liste, wert];
  }

  function schnellChips(gemeinsam: Set<string>) {
    leeren(chips);
    const saison = aktuelleSaison();
    if (gemeinsam.size) chips.append(chip(`💞 Gemeinsam · ${gemeinsam.size}`, f.nurGemeinsam, () => { f.nurGemeinsam = !f.nurGemeinsam; }));
    chips.append(
      chip('⏱ Schnell', f.maxZeit === 30, () => { f.maxZeit = f.maxZeit === 30 ? null : 30; }),
      chip('Einfach', f.schwierigkeit.length === 1 && f.schwierigkeit[0] === 1, () => { f.schwierigkeit = f.schwierigkeit[0] === 1 && f.schwierigkeit.length === 1 ? [] : [1]; }),
      chip('🌿 Vegetarisch', f.vegetarisch, () => { f.vegetarisch = !f.vegetarisch; }),
      chip(`🍂 ${SAISONS[saison]}`, f.saison.includes(saison), () => { f.saison = umschalten(f.saison, saison); }),
      chip('Hauptgang', f.gang.includes('hauptgang'), () => { f.gang = umschalten(f.gang, 'hauptgang'); }),
      chip('Suppe', f.gang.includes('suppe'), () => { f.gang = umschalten(f.gang, 'suppe'); }),
      chip('Dessert', f.gang.includes('dessert'), () => { f.gang = umschalten(f.gang, 'dessert'); }),
      chip('Für Gäste', f.anlass.includes('gaeste'), () => { f.anlass = umschalten(f.anlass, 'gaeste'); }),
      chip('Resten', f.anlass.includes('resten'), () => { f.anlass = umschalten(f.anlass, 'resten'); }),
      chip('♥ Favoriten', f.nurFavoriten, () => { f.nurFavoriten = !f.nurFavoriten; }),
    );
  }

  function zufallsKarte(liste: Rezept[]) {
    leeren(tipp);
    if (f.suche || anzahlAktiv(f) > 1 || liste.length < 3) return;
    const kandidaten = liste.filter((r) => r.gang === 'hauptgang');
    if (!kandidaten.length) return;
    const tag = Math.floor(Date.now() / 86400000);
    let r = kandidaten[tag % kandidaten.length];
    const bildBox = h('div', { class: 'heute-bild' }, rezeptBild(r, '', true));
    const titel = h('h2', { class: 'heute-titel' }, r.titel);
    const unter = h('p', { class: 'heute-unter' }, r.untertitel ?? '');
    const link = h('a', { class: 'heute', href: `#/rezept/${r.id}` }, bildBox,
      h('div', { class: 'heute-text' }, h('span', { class: 'heute-label' }, 'Was koche ich heute?'), titel, unter));
    const wuerfel = h('button', {
      class: 'heute-wuerfel', 'aria-label': 'Anderen Vorschlag', onClick: (e: Event) => {
        e.preventDefault();
        let neu = r;
        while (kandidaten.length > 1 && neu === r) neu = kandidaten[Math.floor(Math.random() * kandidaten.length)];
        r = neu;
        link.href = `#/rezept/${r.id}`;
        bildBox.replaceChildren(rezeptBild(r, '', true));
        titel.textContent = r.titel;
        unter.textContent = r.untertitel ?? '';
        wuerfel.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 420, easing: 'ease-out' });
      },
    }, icon('wuerfel'));
    link.append(wuerfel);
    tipp.append(link);
  }

  function aktualisieren() {
    const gemeinsam = new Set(gemeinsameRezepte());
    if (!gemeinsam.size) f.nurGemeinsam = false;
    speichern();
    const fav = favoriten();
    const liste = filtern(alleRezepte(), f, fav, gemeinsam);
    kuechen();
    schnellChips(gemeinsam);
    zufallsKarte(liste);
    const n = anzahlAktiv(f) - (f.kueche.length === 1 ? 1 : 0);
    filterKnopf.replaceChildren(icon('regler'), n > 0 ? h('span', { class: 'badge' }, String(n)) : '');
    leeren(kopf);
    const sortNamen = { empfohlen: 'Empfohlen', zeit: 'Schnellste zuerst', az: 'A–Z' } as const;
    kopf.append(
      h('span', { class: 'ergebnis-zahl' }, liste.length === 1 ? '1 Rezept' : `${liste.length} Rezepte`),
      h('button', {
        class: 'sortier-knopf', onClick: () => {
          const reihe: Filter['sortierung'][] = ['empfohlen', 'zeit', 'az'];
          f.sortierung = reihe[(reihe.indexOf(f.sortierung) + 1) % reihe.length];
          aktualisieren();
        },
      }, `↕ ${sortNamen[f.sortierung]}`),
    );
    leeren(raster);
    if (!liste.length) {
      raster.append(h('div', { class: 'leer' }, h('div', { class: 'leer-emoji' }, '🔍'), h('h3', {}, 'Nichts gefunden'),
        h('p', {}, 'Versuche eine andere Suche oder weniger Filter.'),
        h('button', { class: 'knopf-sekundaer', onClick: () => { f = { ...leererFilter(), sortierung: f.sortierung }; suche.input.value = ''; aktualisieren(); } }, 'Filter zurücksetzen')));
      return;
    }
    raster.append(...liste.map((r) => rezeptKarte(r)));
  }

  function filterBlatt() {
    const zaehler = h('span', { class: 'blatt-zaehler' });
    const inhalt = h('div', { class: 'filter-blatt' });
    const neuZeichnen = () => {
      leeren(inhalt);
      const gemeinsam = new Set(gemeinsameRezepte());
      const liste = filtern(alleRezepte(), f, favoriten(), gemeinsam);
      zaehler.textContent = `${liste.length} Treffer`;
      const chipGruppe = <T extends string | number>(titel: string, werte: Record<string, string>, aktiv: T[], setzen: (w: T[]) => void, umwandeln: (k: string) => T) =>
        h('div', { class: 'filter-gruppe' }, h('h3', { class: 'gruppe-titel' }, titel),
          h('div', { class: 'chip-wolke' }, Object.entries(werte).map(([k, name]) => {
            const w = umwandeln(k);
            return h('button', {
              class: `chip${aktiv.includes(w) ? ' aktiv' : ''}`, 'aria-pressed': String(aktiv.includes(w)),
              onClick: () => { setzen(umschalten(aktiv, w)); neuZeichnen(); aktualisieren(); },
            }, name);
          })));
      const kuechenNamen = Object.fromEntries((['schweiz', 'thai', 'italien'] as Kueche[]).map((k) => [k, `${KUECHEN[k].emoji} ${KUECHEN[k].name}`]));
      inhalt.append(
        chipGruppe('Küche', kuechenNamen, f.kueche, (w) => { f.kueche = w; }, (k) => k as Kueche),
        h('div', { class: 'filter-gruppe' }, h('h3', { class: 'gruppe-titel' }, 'Zeit'),
          segmente(ZEITEN, f.maxZeit, (w) => { f.maxZeit = w; neuZeichnen(); aktualisieren(); }, 'Zeit')),
        chipGruppe('Schwierigkeit', SCHWIERIGKEITEN as Record<string, string>, f.schwierigkeit, (w) => { f.schwierigkeit = w; }, Number),
        chipGruppe('Gang', GAENGE, f.gang, (w) => { f.gang = w; }, (k) => k as Filter['gang'][number]),
        chipGruppe('Anlass', ANLAESSE, f.anlass, (w) => { f.anlass = w; }, (k) => k as Filter['anlass'][number]),
        chipGruppe('Hauptzutat', HAUPTZUTATEN, f.hauptzutat, (w) => { f.hauptzutat = w; }, (k) => k as Filter['hauptzutat'][number]),
        chipGruppe('Saison', SAISONS, f.saison, (w) => { f.saison = w; }, (k) => k as Filter['saison'][number]),
        h('div', { class: 'gruppe' },
          h('label', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Nur vegetarisch'),
            schalter(f.vegetarisch, (an) => { f.vegetarisch = an; neuZeichnen(); aktualisieren(); }, 'Nur vegetarisch')),
          h('label', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Nur Favoriten'),
            schalter(f.nurFavoriten, (an) => { f.nurFavoriten = an; neuZeichnen(); aktualisieren(); }, 'Nur Favoriten')),
          gemeinsam.size ? h('label', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Nur gemeinsame Rezepte'),
            schalter(f.nurGemeinsam, (an) => { f.nurGemeinsam = an; neuZeichnen(); aktualisieren(); }, 'Nur gemeinsame Rezepte')) : null),
      );
    };
    neuZeichnen();
    blattOeffnen({
      titel: 'Filter', gross: true,
      inhalt: [h('div', { class: 'blatt-info' }, zaehler), inhalt],
      links: { text: 'Zurücksetzen', fn: () => { f = { ...leererFilter(), suche: f.suche, sortierung: f.sortierung }; aktualisieren(); } },
      rechts: { text: 'Fertig' },
    });
  }

  aktualisieren();
  beobachten(() => { if (s.el.isConnected) aktualisieren(); });
  let matchesVeraltet = false;
  swipesBeobachten(() => {
    if (s.el.isConnected) aktualisieren();
    else matchesVeraltet = true;
  });

  return {
    el: s.el,
    titel: 'Rezepte',
    anzeigen(params) {
      const k = params.get('kueche');
      if (k && k in KUECHEN) {
        f = { ...f, kueche: [k as Kueche] };
        matchesVeraltet = true;
      }
      if (params.get('gemeinsam') === '1' && gemeinsameRezepte().length) {
        f = { ...f, nurGemeinsam: true };
        matchesVeraltet = true;
      }
      if (matchesVeraltet) {
        matchesVeraltet = false;
        aktualisieren();
      }
    },
  };
}

