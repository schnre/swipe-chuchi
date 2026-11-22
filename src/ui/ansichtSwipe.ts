// Swipen: Rezeptkarten nach links (nein) oder rechts (ja) wischen. Mögen alle im Haushalt
// ein Rezept, wird es ein gemeinsames Rezept («Match»). Speicherung und Sync: daten/swipes.ts.
import { haushaltBeobachten } from '../daten/haushalt';
import { gemeinsameRezepte, haushaltStatus, meineSwipes, swipesBeobachten, swipeSetzen, swipeZuruecknehmen } from '../daten/swipes';
import { GAENGE, KUECHEN, SAISONS, SCHWIERIGKEITEN, ZEITEN, zeitText } from '../daten/texte';
import { alleRezepte, beobachten } from '../daten/zustand';
import { aktuelleSaison, istVegetarisch } from '../logik/filter';
import {
  leererSwipeFilter, stapelBauen, swipeFilterAktiv, swipeFilterNormalisieren, wurfRichtung, type SwipeFilter,
} from '../logik/swipe';
import type { Gang, Kueche, Rezept } from '../typen';
import { blattOeffnen } from './blatt';
import { h, leeren } from './dom';
import { icon } from './icons';
import { rezeptBild } from './karte';
import type { Ansicht } from './router';
import { schalter, segmente } from './seite';

const FILTER_SCHLUESSEL = 'chuchi:swipe-filter';
const START_SCHLUESSEL = 'chuchi:swipe-start';
const HINWEIS_SCHLUESSEL = 'chuchi:swipe-hinweis-zu';
const SICHTBAR = 3; // sichtbare Karten im Stapel
const VORLADEN = 2; // weitere, unsichtbare Karten, damit die Bilder schon laden

/** Verlauf dieser Sitzung (für «Rückgängig»), bleibt beim Wechsel der Ansicht erhalten. */
const verlauf: { id: string; richtung: 1 | -1 }[] = [];

function filterLaden(): SwipeFilter {
  try {
    return swipeFilterNormalisieren(JSON.parse(localStorage.getItem(FILTER_SCHLUESSEL) ?? 'null'));
  } catch {
    return leererSwipeFilter();
  }
}

function filterSpeichern(f: SwipeFilter) {
  try {
    localStorage.setItem(FILTER_SCHLUESSEL, JSON.stringify(f));
  } catch { /* egal */ }
}

/** Startwert für die Mischung: fest für die Sitzung (Tab), danach neu. */
function startwertLesen(): number {
  const neu = Math.floor(Math.random() * 2 ** 31) + 1;
  try {
    const alt = Number(sessionStorage.getItem(START_SCHLUESSEL));
    if (alt > 0) return alt;
    sessionStorage.setItem(START_SCHLUESSEL, String(neu));
  } catch { /* ohne Speicher: fest für diese Seite */ }
  return neu;
}

function sitzungLesen(k: string): boolean {
  try { return sessionStorage.getItem(k) === '1'; } catch { return false; }
}
function sitzungSetzen(k: string) {
  try { sessionStorage.setItem(k, '1'); } catch { /* egal */ }
}

const begrenzen = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const KUECHEN_WAHL: Kueche[] = ['schweiz', 'italien', 'thai'];

export function ansichtSwipe(): Ansicht {
  const bewegungArm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let f = filterLaden();
  const startwert = startwertLesen();
  let vorne: string[] = []; // rückgängig gemachte Karten zuoberst
  let stapel: Rezept[] = [];
  const karten = new Map<string, HTMLElement>();

  // ---------- Gerüst ----------
  const zurueck = h('button', {
    class: 'nav-zurueck', 'aria-label': 'Zurück',
    onClick: () => (history.length > 1 ? history.back() : (location.hash = '#/rezepte')),
  }, icon('zurueck'), h('span', {}, 'Rezepte'));
  const filterKnopf = h('button', { class: 'nav-icon', 'aria-label': 'Filter', onClick: () => filterBlatt() });
  const navbar = h('header', { class: 'navbar kompakt' },
    h('div', { class: 'navbar-links' }, zurueck),
    h('div', { class: 'navbar-titel' }, 'Swipen'),
    h('div', { class: 'navbar-rechts' }, filterKnopf));

  const chips = h('div', { class: 'chip-leiste swipe-chips', role: 'toolbar', 'aria-label': 'Schnellfilter' });
  const hinweis = h('div', { class: 'swipe-hinweis-bereich' });
  const zaehler = h('p', { class: 'swipe-zaehler', 'aria-live': 'polite' });
  const stapelEl = h('div', { class: 'swipe-stapel', role: 'group', 'aria-label': 'Rezeptkarten' });
  const leerEl = h('div', { class: 'swipe-leer' });
  const ansage = h('p', { class: 'nur-sr', 'aria-live': 'assertive' });

  const neinKnopf = h('button', { class: 'swipe-knopf nein', 'aria-label': 'Gefällt mir nicht (Pfeil links)', onClick: () => wegwerfen(-1) }, icon('kreuz')) as HTMLButtonElement;
  const undoKnopf = h('button', { class: 'swipe-knopf klein', 'aria-label': 'Rückgängig (Rücktaste)', onClick: () => rueckgaengig() }, icon('rueckgaengig')) as HTMLButtonElement;
  const jaKnopf = h('button', { class: 'swipe-knopf ja', 'aria-label': 'Gefällt mir (Pfeil rechts)', onClick: () => wegwerfen(1) }, icon('herzVoll')) as HTMLButtonElement;

  const el = h('section', { class: 'swipe-seite' }, navbar,
    h('div', { class: 'swipe-kopf' }, chips, hinweis),
    h('div', { class: 'swipe-buehne' }, stapelEl, leerEl),
    h('div', { class: 'swipe-unten' }, zaehler, h('div', { class: 'swipe-knoepfe' }, neinKnopf, undoKnopf, jaKnopf)),
    ansage);

  // ---------- Filter ----------
  function umschalten<T>(liste: T[], wert: T): T[] {
    return liste.includes(wert) ? liste.filter((x) => x !== wert) : [...liste, wert];
  }

  function filterGeaendert() {
    filterSpeichern(f);
    alles();
  }

  function chip(name: string, aktiv: boolean, fn: () => void) {
    return h('button', { class: `chip${aktiv ? ' aktiv' : ''}`, 'aria-pressed': String(aktiv), onClick: () => { fn(); filterGeaendert(); } }, name);
  }

  function chipsZeichnen() {
    const saison = aktuelleSaison();
    leeren(chips);
    chips.append(
      ...KUECHEN_WAHL.map((k) => chip(`${KUECHEN[k].emoji} ${KUECHEN[k].name}`, f.kueche.includes(k), () => { f.kueche = umschalten(f.kueche, k); })),
      chip('🌿 Vegetarisch', f.vegetarisch, () => { f.vegetarisch = !f.vegetarisch; }),
      chip('⏱ ≤ 30 Min.', f.maxZeit === 30, () => { f.maxZeit = f.maxZeit === 30 ? null : 30; }),
      chip(`🍂 ${SAISONS[saison]}`, f.saisonJetzt, () => { f.saisonJetzt = !f.saisonJetzt; }),
      chip('Hauptgang', f.gang.includes('hauptgang'), () => { f.gang = umschalten(f.gang, 'hauptgang'); }),
      chip('Dessert', f.gang.includes('dessert'), () => { f.gang = umschalten(f.gang, 'dessert'); }),
    );
    const n = swipeFilterAktiv(f);
    filterKnopf.replaceChildren(icon('regler'), n > 0 ? h('span', { class: 'badge' }, String(n)) : '');
  }

  function filterBlatt() {
    const info = h('span', { class: 'blatt-zaehler' });
    const inhalt = h('div', { class: 'filter-blatt' });
    const neu = () => {
      filterGeaendert();
      zeichnenBlatt();
    };
    const gruppe = <T extends string>(titel: string, werte: Record<string, string>, aktiv: T[], setzen: (w: T[]) => void) =>
      h('div', { class: 'filter-gruppe' }, h('h3', { class: 'gruppe-titel' }, titel),
        h('div', { class: 'chip-wolke' }, Object.entries(werte).map(([k, name]) => {
          const an = aktiv.includes(k as T);
          return h('button', { class: `chip${an ? ' aktiv' : ''}`, 'aria-pressed': String(an), onClick: () => { setzen(umschalten(aktiv, k as T)); neu(); } }, name);
        })));
    function zeichnenBlatt() {
      leeren(inhalt);
      info.textContent = stapel.length === 1 ? '1 Karte offen' : `${stapel.length} Karten offen`;
      const kuechen = Object.fromEntries(KUECHEN_WAHL.map((k) => [k, `${KUECHEN[k].emoji} ${KUECHEN[k].name}`]));
      inhalt.append(
        gruppe<Kueche>('Küche', kuechen, f.kueche, (w) => { f.kueche = w; }),
        gruppe<Gang>('Gang', GAENGE, f.gang, (w) => { f.gang = w; }),
        h('div', { class: 'filter-gruppe' }, h('h3', { class: 'gruppe-titel' }, 'Max. Zeit'),
          segmente(ZEITEN, f.maxZeit, (w) => { f.maxZeit = w; neu(); }, 'Maximale Zeit')),
        h('div', { class: 'gruppe' },
          h('label', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Nur vegetarisch'),
            schalter(f.vegetarisch, (an) => { f.vegetarisch = an; neu(); }, 'Nur vegetarisch')),
          h('label', { class: 'zeile' }, h('span', { class: 'zeile-text' },
            h('span', { class: 'zeile-titel' }, 'Passt zur Saison'), h('span', { class: 'zeile-unter' }, `Jetzt: ${SAISONS[aktuelleSaison()]}`)),
          schalter(f.saisonJetzt, (an) => { f.saisonJetzt = an; neu(); }, 'Passt zur Saison'))),
      );
    }
    zeichnenBlatt();
    blattOeffnen({
      titel: 'Was möchtest du swipen?', gross: true,
      inhalt: [h('div', { class: 'blatt-info' }, info), inhalt],
      links: { text: 'Zurücksetzen', fn: () => { f = leererSwipeFilter(); filterGeaendert(); } },
      rechts: { text: 'Fertig' },
    });
  }

  // ---------- Hinweis ohne Haushalt ----------
  function hinweisZeichnen() {
    leeren(hinweis);
    const st = haushaltStatus();
    if ((st.haushalt && st.partnerName) || sitzungLesen(HINWEIS_SCHLUESSEL)) return;
    let text: string;
    let link = true;
    if (!st.konfiguriert) {
      text = 'Swipe ruhig los – gemeinsame Rezepte gibt es, sobald ihr als Haushalt verbunden seid.';
      link = false;
    } else if (!st.haushalt) {
      text = 'Verbinde dich in «Meine» mit deinem Partner, damit ihr Matches seht.';
    } else {
      text = 'Lade deinen Partner in «Meine» in den Haushalt ein, damit ihr Matches seht.';
    }
    hinweis.append(h('div', { class: 'swipe-hinweis' },
      h('span', { class: 'swipe-hinweis-icon', 'aria-hidden': 'true' }, '💞'),
      h('p', {}, text, link ? ' ' : '', link ? h('a', { href: '#/meine' }, 'Zu «Meine»') : ''),
      h('button', { class: 'swipe-hinweis-zu', 'aria-label': 'Hinweis ausblenden', onClick: () => { sitzungSetzen(HINWEIS_SCHLUESSEL); hinweisZeichnen(); } }, icon('kreuz'))));
  }

  // ---------- Karten ----------
  function karteBauen(r: Rezept): HTMLElement {
    const k = KUECHEN[r.kueche];
    const pillen = [h('span', { class: 'swipe-pille' }, `${k.emoji} ${k.name}`)];
    if (istVegetarisch(r)) pillen.push(h('span', { class: 'swipe-pille gruen' }, '🌿 Vegetarisch'));
    const karte = h('article', { class: 'swipe-karte', 'data-id': r.id, 'aria-roledescription': 'Rezeptkarte', 'aria-label': `${r.titel}. Antippen für das Rezept.` },
      rezeptBild(r, 'swipe-bild', true),
      h('span', { class: 'stempel stempel-ja', 'aria-hidden': 'true' }, 'JA'),
      h('span', { class: 'stempel stempel-nein', 'aria-hidden': 'true' }, 'NEIN'),
      h('div', { class: 'swipe-info' },
        h('div', { class: 'swipe-pillen' }, pillen),
        h('h2', { class: 'swipe-titel' }, r.titel),
        r.untertitel ? h('p', { class: 'swipe-unter' }, r.untertitel) : null,
        h('p', { class: 'swipe-meta' }, icon('uhr'), ` ${zeitText(r.zeit)}  ·  ${SCHWIERIGKEITEN[r.schwierigkeit]}`)));
    karte.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && karte.classList.contains('oben')) {
        e.preventDefault();
        oeffnen(r.id);
      }
    });
    return karte;
  }

  function oeffnen(id: string) {
    location.hash = `#/rezept/${encodeURIComponent(id)}`;
  }

  function zeichnen() {
    const swipes = meineSwipes();
    vorne = vorne.filter((id) => !swipes.has(id));
    const erg = stapelBauen(alleRezepte(), f, swipes, startwert, vorne);
    stapel = erg.stapel;
    const sichtbar = stapel.slice(0, SICHTBAR + VORLADEN);
    const ids = new Set(sichtbar.map((r) => r.id));
    for (const [id, k] of karten) {
      if (!ids.has(id) && k !== zug?.karte) {
        k.remove();
        karten.delete(id);
      }
    }
    sichtbar.forEach((r, i) => {
      let k = karten.get(r.id);
      if (!k) {
        k = karteBauen(r);
        karten.set(r.id, k);
      }
      const oben = i === 0;
      k.dataset.tiefe = String(Math.min(i, SICHTBAR));
      k.style.zIndex = String(10 - i);
      k.classList.toggle('oben', oben);
      k.tabIndex = oben ? 0 : -1;
      if (oben) k.removeAttribute('aria-hidden');
      else k.setAttribute('aria-hidden', 'true');
      if (k !== zug?.karte) {
        k.style.transform = '';
        k.style.transition = '';
      }
      if (k.parentNode !== stapelEl) stapelEl.append(k);
    });

    // Zähler und leerer Zustand
    const matches = gemeinsameRezepte().length;
    leeren(zaehler);
    if (stapel.length) zaehler.append(stapel.length === 1 ? 'Noch 1 Rezept' : `Noch ${stapel.length} Rezepte`);
    if (matches) {
      if (stapel.length) zaehler.append('  ·  ');
      zaehler.append(h('a', { href: '#/meine' }, `♥ ${matches} gemeinsam`));
    }
    const leer = stapel.length === 0;
    neinKnopf.disabled = leer;
    jaKnopf.disabled = leer;
    undoKnopf.disabled = !verlauf.some((v) => swipes.has(v.id));
    leerEl.classList.toggle('sichtbar', leer);
    leeren(leerEl);
    if (leer) {
      const keinTreffer = erg.passend === 0;
      leerEl.append(h('div', { class: 'leer' },
        h('div', { class: 'leer-emoji' }, keinTreffer ? '🔍' : '🎉'),
        h('h3', {}, keinTreffer ? 'Keine Rezepte' : 'Alles geswipt'),
        h('p', {}, keinTreffer
          ? 'Für diese Auswahl gibt es keine Rezepte. Versuche es mit weniger Filtern.'
          : `Du hast alle ${erg.passend === 1 ? 'passenden Rezepte' : `${erg.passend} passenden Rezepte`} bewertet. Ändere den Filter, um weitere zu entdecken.`),
        h('button', { class: 'knopf-primaer', onClick: () => filterBlatt() }, 'Filter ändern'),
        swipeFilterAktiv(f) ? h('button', { class: 'text-knopf', onClick: () => { f = leererSwipeFilter(); filterGeaendert(); } }, 'Filter zurücksetzen') : null,
        matches ? h('a', { class: 'text-knopf', href: '#/meine' }, `Gemeinsame Rezepte ansehen (${matches})`) : null));
    }
  }

  function alles() {
    chipsZeichnen();
    hinweisZeichnen();
    zeichnen();
  }

  // ---------- Werfen, Zurückfedern, Rückgängig ----------
  function wegwerfen(richtung: 1 | -1, von?: { dx: number; dy: number; vx: number; vy: number }) {
    const r = stapel[0];
    const k = r && karten.get(r.id);
    if (!r || !k) return;
    karten.delete(r.id);
    if (zug?.karte === k) zug = null;
    k.classList.remove('oben', 'zieht');
    k.classList.add('fliegt');
    k.removeAttribute('tabindex');
    k.setAttribute('aria-hidden', 'true');
    k.style.zIndex = '20';
    (k.querySelector(richtung === 1 ? '.stempel-ja' : '.stempel-nein') as HTMLElement).style.opacity = '1';
    (k.querySelector(richtung === 1 ? '.stempel-nein' : '.stempel-ja') as HTMLElement).style.opacity = '0';

    const breite = stapelEl.clientWidth || 360;
    const dx = von?.dx ?? 0;
    const dy = von?.dy ?? 0;
    const zielX = richtung * (window.innerWidth / 2 + breite * 1.1);
    const tempo = Math.max(Math.abs(von?.vx ?? 0), 1.6); // px/ms
    const dauer = bewegungArm.matches ? 160 : begrenzen(Math.abs(zielX - dx) / tempo, 200, 420);
    const zielY = dy + (von?.vy ?? 0) * dauer * 0.5;
    if (bewegungArm.matches) {
      k.style.transition = `opacity ${dauer}ms linear`;
      void k.offsetWidth;
      k.style.opacity = '0';
    } else {
      k.style.transition = `transform ${dauer}ms cubic-bezier(0.25, 0.6, 0.4, 1), opacity ${dauer}ms ease-in`;
      void k.offsetWidth;
      k.style.transform = `translate3d(${zielX}px, ${zielY}px, 0) rotate(${richtung * 28}deg)`;
      k.style.opacity = '0.4';
    }
    setTimeout(() => k.remove(), dauer + 60);

    verlauf.push({ id: r.id, richtung });
    if (verlauf.length > 100) verlauf.shift();
    ansage.textContent = `${r.titel}: ${richtung === 1 ? 'gefällt mir' : 'gefällt mir nicht'}`;
    swipeSetzen(r.id, richtung === 1); // löst zeichnen() über swipesBeobachten aus
  }

  function rueckgaengig() {
    const swipes = meineSwipes();
    while (verlauf.length) {
      const v = verlauf.pop()!;
      if (!swipes.has(v.id)) continue;
      vorne = [v.id, ...vorne.filter((x) => x !== v.id)];
      swipeZuruecknehmen(v.id);
      zeichnen();
      const k = karten.get(v.id);
      if (k && !bewegungArm.matches) {
        const breite = stapelEl.clientWidth || 360;
        k.animate([
          { transform: `translate3d(${v.richtung * (window.innerWidth / 2 + breite)}px, 40px, 0) rotate(${v.richtung * 24}deg)` },
          { transform: 'translate3d(0, 0, 0) rotate(0deg)' },
        ], { duration: 380, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.08)' });
      }
      const r = stapel[0];
      ansage.textContent = r ? `Rückgängig: ${r.titel}` : 'Rückgängig';
      return;
    }
    zeichnen();
  }

  // ---------- Gesten (Pointer Events: Finger, Maus, Stift) ----------
  interface Zug {
    karte: HTMLElement; pid: number; x0: number; y0: number; dx: number; dy: number;
    aktiv: boolean; untenGegriffen: boolean; breite: number; proben: { x: number; y: number; t: number }[];
  }
  let zug: Zug | null = null;
  let rahmen = 0;

  function malen() {
    rahmen = 0;
    const z = zug;
    if (!z || !z.aktiv) return;
    const winkel = bewegungArm.matches ? 0 : begrenzen((z.dx / z.breite) * 16, -22, 22) * (z.untenGegriffen ? -1 : 1);
    z.karte.style.transform = `translate3d(${z.dx}px, ${z.dy}px, 0) rotate(${winkel}deg)`;
    const p = begrenzen(z.dx / Math.max(80, z.breite * 0.32), -1, 1);
    (z.karte.querySelector('.stempel-ja') as HTMLElement).style.opacity = String(Math.max(0, p));
    (z.karte.querySelector('.stempel-nein') as HTMLElement).style.opacity = String(Math.max(0, -p));
    // Nächste Karte rückt nach
    const naechste = stapel[1] && karten.get(stapel[1].id);
    if (naechste) {
      const a = Math.abs(p);
      naechste.style.transition = 'none';
      naechste.style.transform = `translate3d(0, ${(1 - a) * 20}px, 0) scale(${0.95 + 0.05 * a})`;
    }
  }

  function stempelZuruecksetzen(k: HTMLElement) {
    for (const s of k.querySelectorAll<HTMLElement>('.stempel')) s.style.opacity = '';
  }

  function zurueckfedern(k: HTMLElement) {
    k.classList.remove('zieht');
    k.style.transition = bewegungArm.matches ? 'none' : 'transform 0.45s cubic-bezier(0.18, 0.89, 0.32, 1.28)';
    k.style.transform = '';
    stempelZuruecksetzen(k);
    const naechste = stapel[1] && karten.get(stapel[1].id);
    if (naechste) {
      naechste.style.transition = '';
      naechste.style.transform = '';
    }
  }

  function zugBeenden(e: PointerEvent, abgebrochen: boolean) {
    const z = zug;
    if (!z || e.pointerId !== z.pid) return;
    zug = null;
    if (rahmen) cancelAnimationFrame(rahmen);
    rahmen = 0;
    try { z.karte.releasePointerCapture(z.pid); } catch { /* schon frei */ }
    if (!z.aktiv) {
      z.karte.classList.remove('zieht');
      if (!abgebrochen) oeffnen(z.karte.dataset.id!);
      return;
    }
    // Karte wurde inzwischen anderswo bewertet (z. B. auf einem anderen Gerät)
    if (!stapel[0] || karten.get(stapel[0].id) !== z.karte) {
      zurueckfedern(z.karte);
      zeichnen();
      return;
    }
    if (abgebrochen) return zurueckfedern(z.karte);
    // Tempo aus den letzten ~100 ms
    const jetzt = e.timeStamp;
    const proben = z.proben.filter((p) => jetzt - p.t <= 100);
    let vx = 0;
    let vy = 0;
    if (proben.length >= 2) {
      const a = proben[0];
      const b = proben[proben.length - 1];
      const dt = Math.max(1, b.t - a.t);
      vx = (b.x - a.x) / dt;
      vy = (b.y - a.y) / dt;
    }
    const richtung = wurfRichtung(z.dx, vx, z.breite);
    if (richtung) {
      // Nachrückende Karte darf jetzt per CSS an ihren Platz gleiten
      const naechste = stapel[1] && karten.get(stapel[1].id);
      if (naechste) naechste.style.transition = '';
      wegwerfen(richtung, { dx: z.dx, dy: z.dy, vx, vy });
    } else {
      zurueckfedern(z.karte);
    }
  }

  stapelEl.addEventListener('pointerdown', (e) => {
    if (zug || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const k = (e.target as Element).closest<HTMLElement>('.swipe-karte.oben');
    if (!k) return;
    const rect = k.getBoundingClientRect();
    zug = {
      karte: k, pid: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, aktiv: false,
      untenGegriffen: e.clientY > rect.top + rect.height * 0.6, breite: rect.width,
      proben: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
    };
    try { k.setPointerCapture(e.pointerId); } catch { /* egal */ }
  });
  stapelEl.addEventListener('pointermove', (e) => {
    const z = zug;
    if (!z || e.pointerId !== z.pid) return;
    z.dx = e.clientX - z.x0;
    z.dy = e.clientY - z.y0;
    if (!z.aktiv) {
      if (Math.hypot(z.dx, z.dy) < 8) return;
      z.aktiv = true;
      z.karte.classList.add('zieht');
      z.karte.style.transition = 'none';
    }
    z.proben.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (z.proben.length > 12) z.proben.shift();
    if (!rahmen) rahmen = requestAnimationFrame(malen);
  });
  stapelEl.addEventListener('pointerup', (e) => zugBeenden(e, false));
  stapelEl.addEventListener('pointercancel', (e) => zugBeenden(e, true));
  stapelEl.addEventListener('lostpointercapture', (e) => zugBeenden(e, true));
  stapelEl.addEventListener('dragstart', (e) => e.preventDefault());
  stapelEl.addEventListener('contextmenu', (e) => { if (zug?.aktiv) e.preventDefault(); });

  // ---------- Tastatur ----------
  document.addEventListener('keydown', (e) => {
    if (!el.isConnected || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.documentElement.classList.contains('modal-aktiv') || document.querySelector('.match-huelle')) return;
    const ziel = e.target as HTMLElement | null;
    if (ziel?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (zug?.aktiv) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      wegwerfen(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      wegwerfen(1);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      rueckgaengig();
    }
  });

  // ---------- Live-Aktualisierung ----------
  swipesBeobachten(() => { if (el.isConnected) zeichnen(); });
  haushaltBeobachten(() => { if (el.isConnected) hinweisZeichnen(); });
  beobachten(() => { if (el.isConnected && !zug) zeichnen(); }); // eigene Rezepte können dazukommen

  return {
    el,
    titel: 'Swipen',
    anzeigen() {
      alles();
    },
    verlassen() {
      if (zug) {
        const k = zug.karte;
        zug = null;
        zurueckfedern(k);
      }
    },
  };
}
