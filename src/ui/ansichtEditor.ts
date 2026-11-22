// Eigenes Rezept erfassen oder bearbeiten (auch als Kopie eines bestehenden Rezepts).
import { fotoSpeichern } from '../daten/fotos';
import { ANLAESSE, GAENGE, HAUPTZUTATEN, KUECHEN, SAISONS, SCHWIERIGKEITEN } from '../daten/texte';
import { aendern, rezeptNachId } from '../daten/zustand';
import { zeileLesen, zeileSchreiben } from '../logik/parser';
import type { Anlass, Gang, Hauptzutat, Kueche, Rezept, Saison, Zeile } from '../typen';
import { h, leeren } from './dom';
import { icon } from './icons';
import type { Ansicht } from './router';
import { segmente, stepper } from './seite';
import { toast } from './toast';

function leeresRezept(): Rezept {
  return {
    id: `eigen-${Date.now().toString(36)}`, titel: '', untertitel: '', kueche: 'schweiz', gang: 'hauptgang', zeit: 30,
    schwierigkeit: 1, anlaesse: ['alltag'], saison: [], hauptzutat: 'gemuese', portionen: 4, zutaten: [], schritte: [],
    emoji: '🍽️', eigenes: true,
  };
}

export function ansichtEditor(): Ansicht {
  const el = h('section', { class: 'seite editor' });

  function zeichnen(r: Rezept, neu: boolean) {
    leeren(el);
    let foto: File | null = null;
    const feld = (label: string, input: HTMLElement) => h('label', { class: 'feld' }, h('span', { class: 'feld-label' }, label), input);
    const titel = h('input', { class: 'eingabe', value: r.titel, placeholder: 'z. B. Grosis Hackbraten', required: true }) as HTMLInputElement;
    const untertitel = h('input', { class: 'eingabe', value: r.untertitel ?? '', placeholder: 'z. B. mit Kartoffelstock' }) as HTMLInputElement;
    const emoji = h('input', { class: 'eingabe emoji-eingabe', value: r.emoji, maxlength: '4', 'aria-label': 'Symbol' }) as HTMLInputElement;
    const zeit = h('input', { class: 'eingabe', type: 'number', min: '5', step: '5', value: String(r.zeit), inputmode: 'numeric' }) as HTMLInputElement;
    const zutaten = h('textarea', { class: 'eingabe', rows: '8', placeholder: '500 g Kartoffeln, festkochend\n1 Zwiebel, gehackt\n2 dl Rahm\nSalz, Pfeffer' }) as HTMLTextAreaElement;
    zutaten.value = r.zutaten.map(zeileSchreiben).join('\n');
    const schritte = h('textarea', { class: 'eingabe', rows: '8', placeholder: 'Ein Schritt pro Zeile' }) as HTMLTextAreaElement;
    schritte.value = r.schritte.join('\n');
    const tipp = h('textarea', { class: 'eingabe', rows: '2', placeholder: 'Optional' }) as HTMLTextAreaElement;
    tipp.value = r.tipp ?? '';

    let kueche = r.kueche;
    let gang = r.gang;
    let schwierigkeit = r.schwierigkeit;
    let hauptzutat = r.hauptzutat;
    let portionen = r.portionen;
    const anlaesse = new Set(r.anlaesse);
    const saison = new Set(r.saison);

    const auswahlChips = <T extends string>(werte: Record<string, string>, menge: Set<T>) =>
      h('div', { class: 'chip-wolke' }, Object.entries(werte).map(([k, name]) => {
        const b = h('button', { type: 'button', class: `chip${menge.has(k as T) ? ' aktiv' : ''}` }, name);
        b.addEventListener('click', () => { if (menge.has(k as T)) menge.delete(k as T); else menge.add(k as T); b.classList.toggle('aktiv'); });
        return b;
      }));
    const einzelChips = <T extends string>(werte: Record<string, string>, aktiv: T, setzen: (w: T) => void) => {
      const box = h('div', { class: 'chip-wolke' });
      for (const [k, name] of Object.entries(werte)) {
        const b = h('button', { type: 'button', class: `chip${k === aktiv ? ' aktiv' : ''}` }, name);
        b.addEventListener('click', () => { box.querySelectorAll('.chip').forEach((c) => c.classList.remove('aktiv')); b.classList.add('aktiv'); setzen(k as T); });
        box.append(b);
      }
      return box;
    };

    const fotoInput = h('input', { type: 'file', accept: 'image/*', class: 'versteckt' }) as HTMLInputElement;
    const fotoText = h('span', { class: 'zeile-text' }, 'Foto hinzufügen');
    fotoInput.addEventListener('change', () => { foto = fotoInput.files?.[0] ?? null; if (foto) fotoText.textContent = `Foto: ${foto.name}`; });

    const sichern = h('button', { class: 'nav-knopf fett', type: 'submit', form: 'rezept-form' }, 'Sichern');
    const navbar = h('header', { class: 'navbar kompakt' },
      h('div', { class: 'navbar-links' }, h('button', { class: 'nav-knopf', type: 'button', onClick: () => history.back() }, 'Abbrechen')),
      h('div', { class: 'navbar-titel' }, neu ? 'Neues Rezept' : 'Bearbeiten'),
      h('div', { class: 'navbar-rechts' }, sichern));

    const form = h('form', { id: 'rezept-form', class: 'seite-inhalt editor-form' },
      h('div', { class: 'gruppe formular' }, h('div', { class: 'feld-reihe' }, feld('Symbol', emoji), feld('Titel', titel)), feld('Untertitel', untertitel)),
      h('h3', { class: 'gruppe-titel' }, 'Küche'),
      h('div', { class: 'block' }, segmente((Object.keys(KUECHEN) as Kueche[]).map((k) => ({ wert: k, name: KUECHEN[k].name })), kueche, (k) => { kueche = k; }, 'Küche')),
      h('h3', { class: 'gruppe-titel' }, 'Gang'), einzelChips<Gang>(GAENGE, gang, (g) => { gang = g; }),
      h('div', { class: 'gruppe' },
        h('label', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Zeit in Minuten'), zeit),
        h('div', { class: 'zeile' }, h('span', { class: 'zeile-text' }, 'Portionen'), stepper(portionen, 1, 24, (n) => { portionen = n; }))),
      h('h3', { class: 'gruppe-titel' }, 'Schwierigkeit'),
      h('div', { class: 'block' }, segmente([1, 2, 3].map((n) => ({ wert: n, name: SCHWIERIGKEITEN[n] })), schwierigkeit as number, (n) => { schwierigkeit = n as 1 | 2 | 3; }, 'Schwierigkeit')),
      h('h3', { class: 'gruppe-titel' }, 'Hauptzutat'), einzelChips<Hauptzutat>(HAUPTZUTATEN, hauptzutat, (x) => { hauptzutat = x; }),
      h('h3', { class: 'gruppe-titel' }, 'Anlass'), auswahlChips<Anlass>(ANLAESSE, anlaesse),
      h('h3', { class: 'gruppe-titel' }, 'Saison (leer = ganzjährig)'), auswahlChips<Saison>(SAISONS, saison),
      h('h3', { class: 'gruppe-titel' }, 'Zutaten'), zutaten,
      h('p', { class: 'gruppe-fuss' }, 'Eine Zutat pro Zeile: Menge, Einheit, Name, nach einem Komma eine Notiz. Bekannte Zutaten werden für «Zu Hause» und die Einkaufsliste erkannt.'),
      h('h3', { class: 'gruppe-titel' }, 'Zubereitung'), schritte,
      h('h3', { class: 'gruppe-titel' }, 'Tipp'), tipp,
      h('div', { class: 'gruppe' }, h('button', { type: 'button', class: 'zeile zeile-knopf akzent', onClick: () => fotoInput.click() }, icon('kamera', 'zeile-icon'), fotoText)),
      fotoInput,
    );

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = titel.value.trim();
      if (!t) {
        titel.focus();
        toast('Bitte einen Titel eingeben');
        return;
      }
      const zeilen = zutaten.value.split('\n').map(zeileLesen).filter((x): x is Zeile => !!x);
      const fertig: Rezept = {
        ...r, titel: t, untertitel: untertitel.value.trim() || undefined, emoji: emoji.value.trim() || '🍽️',
        kueche, gang, schwierigkeit, hauptzutat, portionen, zeit: Math.max(5, Number(zeit.value) || 30),
        anlaesse: [...anlaesse], saison: [...saison], zutaten: zeilen,
        schritte: schritte.value.split('\n').map((x) => x.trim()).filter(Boolean),
        tipp: tipp.value.trim() || undefined, eigenes: true, wiki: r.wiki,
      };
      aendern((z) => {
        const i = z.eigeneRezepte.findIndex((x) => x.id === fertig.id);
        if (i >= 0) z.eigeneRezepte[i] = fertig;
        else z.eigeneRezepte.unshift(fertig);
      });
      if (foto) {
        try { await fotoSpeichern(fertig.id, foto); } catch { toast('Foto konnte nicht gespeichert werden'); }
      }
      toast('Rezept gesichert');
      location.replace(`#/rezept/${fertig.id}`);
    });

    el.append(navbar, h('h1', { class: 'grosstitel editor-titel' }, neu ? 'Neues Rezept' : 'Rezept bearbeiten'), form);
  }

  return {
    el,
    titel: 'Rezept',
    anzeigen(params) {
      const id = params.get('id');
      const von = params.get('von');
      if (id) {
        const r = rezeptNachId(id);
        if (r?.eigenes) return zeichnen(r, false);
      }
      if (von) {
        const vorlage = rezeptNachId(von);
        if (vorlage) return zeichnen({ ...structuredClone(vorlage), id: leeresRezept().id, titel: `${vorlage.titel} (meine Version)`, eigenes: true }, true);
      }
      zeichnen(leeresRezept(), true);
      window.scrollTo(0, 0);
    },
  };
}
