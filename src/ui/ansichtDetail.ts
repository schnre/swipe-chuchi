// Rezeptdetail: Bild, Portionen umrechnen, Zutaten abhaken, Schritte, Notizen, Bildquelle.
import { BILD_KATALOG } from '../daten/bild-katalog';
import { commonsSeite, dateiSeite, lizenz, wikiBild, type Lizenz } from '../daten/bilder';
import { fotoLoeschen, fotoSpeichern, fotoUrl } from '../daten/fotos';
import { GAENGE, KUECHEN, SAISONS, SCHWIERIGKEITEN, zeitText } from '../daten/texte';
import { istGemeinsam } from '../daten/swipes';
import { aendern, alleRezepte, rezeptNachId, zustand } from '../daten/zustand';
import { istVegetarisch } from '../logik/filter';
import { zeileAnzeigen } from '../logik/menge';
import type { Rezept } from '../typen';
import { aufEinkaufsliste, zumPlan } from './aktionen';
import { aktionen } from './blatt';
import { h, leeren } from './dom';
import { icon } from './icons';
import { herzKnopf, rezeptBild, rezeptKarte } from './karte';
import type { Ansicht } from './router';
import { leer, stepper } from './seite';
import { toast } from './toast';

let wachhalten: { release(): Promise<void> } | null = null;

export function ansichtDetail(): Ansicht {
  const el = h('section', { class: 'seite detail' });
  let aktuelleId = '';

  function quelleZeigen(ziel: HTMLElement, seite: string, l: Lizenz | null, via: string) {
    ziel.append('Bild: ',
      h('a', { href: seite, target: '_blank', rel: 'noopener' }, l?.urheber || 'Wikimedia Commons'),
      l?.lizenz ? ', ' : '',
      l?.lizenz ? (l.lizenzUrl ? h('a', { href: l.lizenzUrl, target: '_blank', rel: 'noopener' }, l.lizenz) : l.lizenz) : '',
      ` · via ${via}`);
  }

  async function bildquelle(r: Rezept, ziel: HTMLElement) {
    leeren(ziel);
    if (await fotoUrl(r.id)) {
      ziel.append('Eigenes Foto');
      return;
    }
    // Kuratiertes Commons-Bild: Angaben liegen im Katalog, keine Abfrage nötig.
    const k = BILD_KATALOG[r.id];
    if (k) return quelleZeigen(ziel, commonsSeite(k.datei), k, 'Wikimedia Commons');
    if (!r.wiki) return;
    const b = await wikiBild(r.wiki);
    if (!b) return;
    quelleZeigen(ziel, dateiSeite(b.datei), await lizenz(b.datei), 'Wikipedia');
  }

  function fotoMenue(r: Rezept, neuZeichnen: () => void) {
    const input = h('input', { type: 'file', accept: 'image/*', class: 'versteckt' }) as HTMLInputElement;
    input.addEventListener('change', async () => {
      const datei = input.files?.[0];
      if (!datei) return;
      try {
        await fotoSpeichern(r.id, datei);
        toast('Foto gespeichert');
        neuZeichnen();
      } catch {
        toast('Foto konnte nicht gespeichert werden');
      }
    });
    document.body.append(input);
    void fotoUrl(r.id).then((vorhanden) => {
      const liste = [{ text: vorhanden ? 'Anderes Foto wählen' : 'Eigenes Foto hinzufügen', fn: () => input.click() }];
      if (vorhanden) liste.push({ text: 'Eigenes Foto entfernen', fn: async () => { await fotoLoeschen(r.id); neuZeichnen(); }, gefahr: true } as never);
      aktionen('Foto', liste);
    });
  }

  function zeichnen(r: Rezept) {
    leeren(el);
    let portionen = r.portionen;
    const faktor = () => portionen / r.portionen;

    // Navigationsleiste über dem Bild
    const zurueck = h('button', { class: 'nav-zurueck', 'aria-label': 'Zurück', onClick: () => (history.length > 1 ? history.back() : (location.hash = '#/rezepte')) }, icon('zurueck'), h('span', {}, 'Zurück'));
    const mehr = h('button', {
      class: 'nav-icon rund', 'aria-label': 'Weitere Aktionen', onClick: () => {
        const liste: { text: string; fn: () => void; gefahr?: boolean }[] = [
          { text: 'Teilen', fn: () => teilen(r) },
          { text: 'Foto …', fn: () => fotoMenue(r, () => zeichnen(r)) },
        ];
        if (r.eigenes) {
          liste.push({ text: 'Bearbeiten', fn: () => { location.hash = `#/bearbeiten/${r.id}`; } });
          liste.push({ text: 'Rezept löschen', gefahr: true, fn: () => {
            if (!confirm(`«${r.titel}» wirklich löschen?`)) return;
            aendern((z) => { z.eigeneRezepte = z.eigeneRezepte.filter((x) => x.id !== r.id); z.favoriten = z.favoriten.filter((x) => x !== r.id); });
            location.hash = '#/meine';
          } });
        } else {
          liste.push({ text: 'Als eigenes Rezept kopieren', fn: () => { location.hash = `#/neu?von=${r.id}`; } });
        }
        aktionen(r.titel, liste);
      },
    }, icon('ellipse'));
    const navbar = h('header', { class: 'navbar navbar-detail' },
      h('div', { class: 'navbar-links' }, zurueck),
      h('div', { class: 'navbar-titel' }, r.titel),
      h('div', { class: 'navbar-rechts' }, herzKnopf(r, 'nav-icon rund herz'), mehr));

    const held = h('div', { class: 'held' }, rezeptBild(r, 'held-bild', true));
    const io = new IntersectionObserver(([e]) => navbar.classList.toggle('kompakt', !e.isIntersecting), { rootMargin: '-60px 0px 0px 0px' });

    const quelle = h('p', { class: 'bildquelle' });
    void bildquelle(r, quelle);

    const k = KUECHEN[r.kueche];
    const pillen = h('div', { class: 'pillen' },
      h('span', { class: 'pille' }, `${k.emoji} ${k.name}`),
      h('span', { class: 'pille' }, GAENGE[r.gang]),
      istVegetarisch(r) ? h('span', { class: 'pille gruen' }, '🌿 Vegetarisch') : null,
      istGemeinsam(r.id) ? h('span', { class: 'pille gemeinsam' }, '💞 Gemeinsam') : null,
      ...r.saison.map((s) => h('span', { class: 'pille' }, SAISONS[s])));

    const titel = h('h1', { class: 'detail-titel' }, r.titel);
    io.observe(titel);

    const kennzahlen = h('div', { class: 'kennzahlen' },
      h('div', { class: 'kennzahl' }, icon('uhr'), h('strong', {}, zeitText(r.zeit)),
        h('span', {}, r.aktiv && r.aktiv < r.zeit ? `${zeitText(r.aktiv)} aktiv` : 'Gesamtzeit')),
      h('div', { class: 'kennzahl' }, icon('flamme'), h('strong', {}, SCHWIERIGKEITEN[r.schwierigkeit]),
        h('span', { class: 'punkte', 'aria-hidden': 'true' }, '●'.repeat(r.schwierigkeit) + '○'.repeat(3 - r.schwierigkeit))),
      h('div', { class: 'kennzahl' }, icon('personen'), h('strong', {}, 'Portionen'),
        stepper(portionen, 1, 24, (n) => { portionen = n; zutatenZeichnen(); })));

    const knoepfe = h('div', { class: 'knopf-reihe' },
      h('button', { class: 'knopf-primaer', onClick: () => zumPlan(r, portionen) }, icon('kalender'), 'Einplanen'),
      h('button', { class: 'knopf-sekundaer', onClick: () => aufEinkaufsliste(r, portionen) }, icon('korb'), 'Einkaufsliste'));

    // Zutaten (antippen zum Abhaken)
    const abgehakt = new Set<number>();
    const zutatenBox = h('div', {});
    function zutatenZeichnen() {
      leeren(zutatenBox);
      let gruppeName: string | undefined = '\u0000';
      let liste: HTMLElement | null = null;
      r.zutaten.forEach((zl, i) => {
        if (zl.gruppe !== gruppeName) {
          gruppeName = zl.gruppe;
          if (gruppeName) zutatenBox.append(h('h3', { class: 'gruppe-titel' }, gruppeName));
          liste = h('ul', { class: 'gruppe zutaten' });
          zutatenBox.append(liste);
        }
        const a = zeileAnzeigen(zl, faktor());
        const li = h('li', {
          class: `zutat${abgehakt.has(i) ? ' erledigt' : ''}`, role: 'checkbox', tabindex: '0', 'aria-checked': String(abgehakt.has(i)),
        },
        h('span', { class: 'zutat-haken' }, icon('haken')),
        h('span', { class: 'zutat-name' }, a.name, a.notiz ? h('span', { class: 'zutat-notiz' }, a.notiz) : null),
        h('span', { class: 'zutat-menge' }, a.menge));
        const toggle = () => {
          if (abgehakt.has(i)) abgehakt.delete(i); else abgehakt.add(i);
          li.classList.toggle('erledigt');
          li.setAttribute('aria-checked', String(abgehakt.has(i)));
        };
        li.addEventListener('click', toggle);
        li.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
        liste!.append(li);
      });
    }
    zutatenZeichnen();

    const schritte = h('ol', { class: 'schritte' }, r.schritte.map((t, i) => {
      const li = h('li', { class: 'schritt', tabindex: '0' }, h('span', { class: 'schritt-nr' }, String(i + 1)), h('p', {}, t));
      li.addEventListener('click', () => li.classList.toggle('erledigt'));
      return li;
    }));

    // Kochmodus: Bildschirm bleibt an
    const kochmodus = h('label', { class: 'zeile' }, icon('funken', 'zeile-icon'),
      h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, 'Kochmodus'), h('span', { class: 'zeile-unter' }, 'Bildschirm bleibt an')));
    const wl = (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
    const sch = h('input', { type: 'checkbox', role: 'switch', class: 'schalter', 'aria-label': 'Kochmodus' }) as HTMLInputElement;
    sch.checked = !!wachhalten;
    sch.addEventListener('change', async () => {
      try {
        if (sch.checked && wl) wachhalten = await wl.request('screen');
        else { await wachhalten?.release(); wachhalten = null; }
      } catch {
        sch.checked = false;
        toast('Kochmodus wird von diesem Browser nicht unterstützt');
      }
    });
    kochmodus.append(sch);

    const notiz = h('textarea', { class: 'notiz', rows: '3', placeholder: 'Eigene Notizen, z. B. «weniger Salz» oder «mit Gruyère statt Appenzeller»' }) as HTMLTextAreaElement;
    notiz.value = zustand().notizen[r.id] ?? '';
    notiz.addEventListener('input', () => aendern((z) => {
      if (notiz.value.trim()) z.notizen[r.id] = notiz.value;
      else delete z.notizen[r.id];
    }));

    const suchbegriff = encodeURIComponent(`site:bettybossi.ch ${r.titel}`);
    const links = h('div', { class: 'gruppe' },
      h('a', { class: 'zeile zeile-knopf', href: `https://www.google.com/search?q=${suchbegriff}`, target: '_blank', rel: 'noopener' },
        h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, 'Original bei Betty Bossi suchen'), h('span', { class: 'zeile-unter' }, 'Öffnet die Suche auf bettybossi.ch')),
        icon('link', 'zeile-pfeil')),
      r.wiki ? h('a', { class: 'zeile zeile-knopf', href: `https://de.wikipedia.org/wiki/${encodeURIComponent(r.wiki.replace(/ /g, '_'))}`, target: '_blank', rel: 'noopener' },
        h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, 'Mehr über das Gericht'), h('span', { class: 'zeile-unter' }, 'Wikipedia')),
        icon('link', 'zeile-pfeil')) : null);

    const aehnlich = alleRezepte()
      .filter((x) => x.id !== r.id && x.gang === r.gang && (x.hauptzutat === r.hauptzutat || x.kueche === r.kueche))
      .sort((a, b) => Number(b.hauptzutat === r.hauptzutat) - Number(a.hauptzutat === r.hauptzutat))
      .slice(0, 8);

    el.append(navbar, held,
      h('div', { class: 'detail-koerper' },
        quelle, pillen, titel,
        r.untertitel ? h('p', { class: 'detail-untertitel' }, r.untertitel) : null,
        kennzahlen, knoepfe,
        h('div', { class: 'detail-spalten' },
          h('div', { class: 'detail-zutaten' }, h('h2', { class: 'abschnitt' }, 'Zutaten'), zutatenBox),
          h('div', { class: 'detail-schritte' }, h('h2', { class: 'abschnitt' }, 'Zubereitung'), schritte,
            r.tipp ? h('aside', { class: 'tipp' }, h('strong', {}, '💡 Tipp'), h('p', {}, r.tipp)) : null,
            h('div', { class: 'gruppe' }, kochmodus))),
        h('h2', { class: 'abschnitt' }, 'Meine Notizen'), notiz,
        h('h2', { class: 'abschnitt' }, 'Mehr'), links,
        aehnlich.length ? h('h2', { class: 'abschnitt' }, 'Passt auch') : null,
        aehnlich.length ? h('div', { class: 'karussell' }, aehnlich.map((x) => rezeptKarte(x))) : null,
      ));
  }

  function teilen(r: Rezept) {
    const text = `${r.titel}\n\nZutaten (${r.portionen} Pers.):\n${r.zutaten.map((zl) => {
      const a = zeileAnzeigen(zl);
      return `• ${a.menge ? `${a.menge} ` : ''}${a.name}${a.notiz ? `, ${a.notiz}` : ''}`;
    }).join('\n')}\n\nZubereitung:\n${r.schritte.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
    if (navigator.share) {
      navigator.share({ title: r.titel, text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).then(() => toast('Rezept kopiert'), () => toast('Kopieren nicht möglich'));
    }
  }

  return {
    el,
    titel: 'Rezept',
    anzeigen(params) {
      const id = params.get('id') ?? '';
      const r = rezeptNachId(id);
      if (!r) {
        leeren(el);
        el.append(leer('🍽️', 'Rezept nicht gefunden', 'Vielleicht wurde es gelöscht.', h('a', { class: 'knopf-sekundaer', href: '#/rezepte' }, 'Zu den Rezepten')));
        return;
      }
      if (id !== aktuelleId) {
        aktuelleId = id;
        zeichnen(r);
        window.scrollTo(0, 0);
        aendern((z) => { z.zuletzt = [id, ...z.zuletzt.filter((x) => x !== id)].slice(0, 12); });
      }
    },
    verlassen() {
      aktuelleId = '';
      void wachhalten?.release();
      wachhalten = null;
    },
  };
}
