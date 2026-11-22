// Abschnitt «Haushalt» unter Meine: Anmelden mit E-Mail-Code, Haushalt gründen/beitreten,
// Mitglieder, Einladungscode, Sync-Status, Verlassen, Abmelden.
import { haushaltBeobachten, haushaltLesen, KONFIGURIERT, syncModul, type SyncStatus } from '../daten/haushalt';
import { blattOeffnen } from './blatt';
import { h, leeren } from './dom';
import { icon } from './icons';
import { gruppe } from './seite';
import { toast } from './toast';

type SyncModul = Awaited<ReturnType<typeof syncModul>>;

const STATUS_TEXT: Record<SyncStatus, string> = {
  aus: 'Nicht verbunden',
  verbinde: 'Verbinde …',
  synchronisiert: 'Synchronisiert',
  ausstehend: 'Änderungen werden übertragen …',
  offline: 'Offline – Änderungen werden später übertragen',
  fehler: 'Fehler bei der Synchronisierung',
};

const GETEILT_TEXT = 'Geteilt im Haushalt: Vorrat, Grundvorrat, Wochenplan, Einkaufsliste, eigene Rezepte, Notizen und eigene Fotos. '
  + 'Nur für dich (auf all deinen Geräten): Favoriten, zuletzt angesehen, Portionen und Darstellung.';

async function modul(): Promise<SyncModul> {
  try {
    return await syncModul();
  } catch {
    throw Object.assign(new Error('Keine Verbindung. Bitte später nochmals versuchen.'), { name: 'Hinweis' });
  }
}

function meldung(e: unknown, m?: SyncModul): string {
  if (e instanceof Error && e.name === 'Hinweis') return e.message;
  return m ? m.fehlerText(e) : 'Keine Verbindung. Bitte später nochmals versuchen.';
}

/** Führt eine Aktion mit dem Sync-Modul aus; Fehler erscheinen als Toast. */
async function mitModul(fn: (m: SyncModul) => Promise<void>, erfolg?: string): Promise<boolean> {
  let m: SyncModul | undefined;
  try {
    m = await modul();
    await fn(m);
    if (erfolg) toast(erfolg);
    return true;
  } catch (e) {
    toast(meldung(e, m));
    return false;
  }
}

function codeFormat(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

function knopfZeile(text: string, ic: Parameters<typeof icon>[0] | null, fn: () => void, klasse = 'akzent'): HTMLElement {
  return h('button', { class: `zeile zeile-knopf ${klasse}`, onClick: fn }, ic ? icon(ic, 'zeile-icon') : null, h('span', { class: 'zeile-text' }, text));
}

/** Formular im Blatt mit Eingabe, Hauptknopf und Fehlermeldung. */
function formular(opt: {
  info: string; input: HTMLInputElement; knopf: string; absenden: (wert: string) => Promise<void>; zusatz?: HTMLElement;
}): { el: HTMLElement; fehler: HTMLElement } {
  const fehler = h('p', { class: 'formular-fehler', role: 'alert' });
  const knopf = h('button', { class: 'knopf-primaer', type: 'submit' }, opt.knopf) as HTMLButtonElement;
  const el = h('form', { class: 'blatt-formular' }, h('p', { class: 'blatt-info' }, opt.info), opt.input,
    h('div', { class: 'knopf-reihe' }, knopf), fehler, opt.zusatz ?? null);
  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const wert = opt.input.value.trim();
    if (!wert || knopf.disabled) return;
    knopf.disabled = true;
    knopf.textContent = 'Bitte warten …';
    fehler.textContent = '';
    let m: SyncModul | undefined;
    try {
      m = await modul();
      await opt.absenden(wert);
    } catch (err) {
      fehler.textContent = meldung(err, m);
    } finally {
      knopf.disabled = false;
      knopf.textContent = opt.knopf;
    }
  });
  return { el, fehler };
}

function anmelden(): void {
  const koerper = h('div', {});
  const b = blattOeffnen({ titel: 'Anmelden', inhalt: koerper, links: { text: 'Abbrechen' }, rechts: null });

  function schrittEmail(vorher = '') {
    const input = h('input', {
      class: 'eingabe', type: 'email', autocomplete: 'email', inputmode: 'email', autocapitalize: 'off',
      placeholder: 'name@beispiel.ch', 'aria-label': 'E-Mail-Adresse', required: true,
    }) as HTMLInputElement;
    input.value = vorher;
    const f = formular({
      info: 'Gib deine E-Mail-Adresse ein. Du bekommst einen Code, mit dem du dich anmeldest – ganz ohne Passwort.',
      input, knopf: 'Code senden',
      absenden: async (email) => {
        await (await modul()).codeSenden(email);
        schrittCode(email);
      },
    });
    leeren(koerper);
    koerper.append(f.el);
    setTimeout(() => input.focus(), 50);
  }

  function schrittCode(email: string) {
    const input = h('input', {
      class: 'eingabe code-eingabe', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code',
      pattern: '[0-9]*', maxlength: '10', placeholder: '123456', 'aria-label': 'Code aus der E-Mail',
    }) as HTMLInputElement;
    const zusatz = h('div', { class: 'blatt-links' },
      h('button', { type: 'button', class: 'text-knopf', onClick: () => {
        void mitModul((m) => m.codeSenden(email), 'Neuer Code gesendet');
      } }, 'Code erneut senden'),
      h('button', { type: 'button', class: 'text-knopf', onClick: () => schrittEmail(email) }, 'Andere E-Mail-Adresse'));
    const f = formular({
      info: `Wir haben einen Code an ${email} geschickt. Gib ihn hier ein. (Die E-Mail kann eine Minute dauern; schau auch im Spam-Ordner nach.)`,
      input, knopf: 'Anmelden', zusatz,
      absenden: async (code) => {
        await (await modul()).codePruefen(email, code);
        b.schliessen();
        toast('Angemeldet');
        if (!haushaltLesen().konto?.name) setTimeout(namenBearbeiten, 400);
      },
    });
    leeren(koerper);
    koerper.append(f.el);
    setTimeout(() => input.focus(), 50);
  }

  schrittEmail();
}

function namenBearbeiten(danach?: () => void): void {
  const input = h('input', {
    class: 'eingabe', maxlength: '40', autocomplete: 'given-name', placeholder: 'z. B. Anna', 'aria-label': 'Anzeigename',
  }) as HTMLInputElement;
  input.value = haushaltLesen().konto?.name ?? '';
  const koerper = h('div', {});
  const b = blattOeffnen({ titel: 'Anzeigename', inhalt: koerper, links: { text: 'Abbrechen' }, rechts: null });
  koerper.append(formular({
    info: 'So siehst du für die anderen im Haushalt aus.',
    input, knopf: 'Sichern',
    absenden: async (name) => {
      await (await modul()).anzeigenameSetzen(name);
      b.schliessen();
      danach?.();
    },
  }).el);
  setTimeout(() => input.focus(), 350);
}

function gruenden(): void {
  const los = () => void mitModul((m) => m.haushaltGruenden(), 'Haushalt gegründet');
  if (!haushaltLesen().konto?.name) namenBearbeiten(los);
  else los();
}

function beitreten(): void {
  const weiter = () => {
    const input = h('input', {
      class: 'eingabe code-eingabe', type: 'text', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false',
      maxlength: '9', placeholder: 'ABC DEF', 'aria-label': 'Einladungscode',
    }) as HTMLInputElement;
    const koerper = h('div', {});
    const b = blattOeffnen({ titel: 'Haushalt beitreten', inhalt: koerper, links: { text: 'Abbrechen' }, rechts: null });
    koerper.append(formular({
      info: 'Gib den Einladungscode ein, den du bekommen hast. Deine Daten auf diesem Gerät werden mit denen des Haushalts zusammengeführt – es wird nichts gelöscht.',
      input, knopf: 'Beitreten',
      absenden: async (code) => {
        await (await modul()).haushaltBeitreten(code);
        b.schliessen();
        toast('Willkommen im Haushalt');
      },
    }).el);
    setTimeout(() => input.focus(), 350);
  };
  if (!haushaltLesen().konto?.name) namenBearbeiten(weiter);
  else weiter();
}

function einladen(code: string): void {
  const text = `Tritt meinem Haushalt in Chuchi bei. Code: ${codeFormat(code)}\n${new URL('./', location.href).href}`;
  if (typeof navigator.share === 'function') {
    navigator.share({ title: 'Chuchi', text }).catch(() => {});
  } else {
    kopieren(code);
  }
}

function kopieren(code: string): void {
  navigator.clipboard?.writeText(code).then(() => toast('Code kopiert'), () => toast(`Code: ${codeFormat(code)}`))
    ?? toast(`Code: ${codeFormat(code)}`);
}

function statusZeile(): HTMLElement {
  const { status, fehler } = haushaltLesen();
  const erneut = status === 'fehler' || status === 'offline';
  return h('div', { class: 'zeile', 'aria-live': 'polite' },
    h('span', { class: `sync-punkt ${status}`, 'aria-hidden': 'true' }),
    h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, STATUS_TEXT[status]), fehler ? h('span', { class: 'zeile-unter' }, fehler) : null),
    erneut ? h('button', { class: 'text-knopf', onClick: () => void mitModul((m) => m.jetztSynchronisieren()) }, 'Erneut') : null);
}

/** Der ganze Abschnitt; zeichnet sich bei jeder Statusänderung neu. */
export function haushaltBereich(): HTMLElement {
  const el = h('div', { class: 'haushalt-bereich' });

  function zeichnen() {
    leeren(el);
    if (!KONFIGURIERT) {
      el.append(gruppe('Haushalt', [
        h('div', { class: 'zeile' }, icon('personen', 'zeile-icon'), h('span', { class: 'zeile-text' },
          h('span', { class: 'zeile-titel' }, 'Synchronisierung nicht eingerichtet'),
          h('span', { class: 'zeile-unter' }, 'Alle Daten bleiben auf diesem Gerät.'))),
      ], 'Mit einem Haushalt teilen zwei Personen Vorrat, Wochenplan und Einkaufsliste live auf beiden Handys. Dafür muss Chuchi mit Supabase verbunden werden (Anleitung in supabase/README.md).'));
      return;
    }
    const { konto, haushalt } = haushaltLesen();
    if (!konto) {
      el.append(gruppe('Haushalt', [knopfZeile('Anmelden', 'personen', anmelden)],
        'Melde dich mit deiner E-Mail-Adresse an, um Vorrat, Wochenplan, Einkaufsliste, eigene Rezepte, Notizen und Fotos mit deinem Haushalt zu teilen. Alles bleibt auch offline auf diesem Gerät.'));
      return;
    }

    const kontoZeilen = [
      h('button', { class: 'zeile zeile-knopf', onClick: () => namenBearbeiten() },
        h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, konto.name || 'Anzeigename festlegen'), h('span', { class: 'zeile-unter' }, konto.email)),
        icon('stift', 'zeile-pfeil')),
    ];

    if (!haushalt) {
      el.append(
        gruppe('Haushalt', [
          statusZeile(),
          knopfZeile('Haushalt gründen', 'plus', gruenden),
          knopfZeile('Haushalt beitreten', 'personen', beitreten),
        ], 'Gründe einen Haushalt und lade deinen Partner oder deine Partnerin mit dem Code ein – oder tritt mit einem Code bei. ' + GETEILT_TEXT),
        gruppe('Konto', kontoZeilen),
        gruppe(null, [knopfZeile('Abmelden', null, abmeldenFragen, 'gefahr')]),
      );
      return;
    }

    const mitglieder = haushalt.mitglieder.map((m) => {
      const ich = m.id === konto.id;
      const name = (ich ? konto.name : m.name) || 'Ohne Namen';
      return h('div', { class: 'zeile' },
        h('span', { class: 'mitglied-avatar', 'aria-hidden': 'true' }, name.slice(0, 1).toUpperCase()),
        h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-titel' }, ich ? `${name} (du)` : name)));
    });
    const allein = haushalt.mitglieder.length < 2;
    el.append(
      gruppe('Haushalt', [statusZeile(), ...mitglieder], allein ? 'Noch niemand dabei. Teile den Einladungscode unten.' : null),
      gruppe('Einladen', [
        h('div', { class: 'zeile' },
          h('span', { class: 'zeile-text' }, h('span', { class: 'zeile-unter' }, 'Einladungscode'), h('span', { class: 'einladung-code' }, codeFormat(haushalt.code))),
          h('button', { class: 'zeile-aktion', 'aria-label': 'Code kopieren', onClick: () => kopieren(haushalt.code) }, icon('liste')),
          h('button', { class: 'zeile-aktion', 'aria-label': 'Code teilen', onClick: () => einladen(haushalt.code) }, icon('teilen'))),
      ], GETEILT_TEXT),
      gruppe('Konto', kontoZeilen),
      gruppe(null, [
        knopfZeile('Haushalt verlassen', null, verlassenFragen, 'gefahr'),
        knopfZeile('Abmelden', null, abmeldenFragen, 'gefahr'),
      ]),
    );
  }

  function verlassenFragen() {
    const { konto, haushalt } = haushaltLesen();
    const letztes = !!haushalt && haushalt.mitglieder.every((m) => m.id === konto?.id);
    if (!confirm(letztes
      ? 'Haushalt verlassen? Du bist das letzte Mitglied: Der Haushalt und alle geteilten Daten und Fotos auf dem Server werden gelöscht, der Einladungscode wird ungültig. Auf diesem Gerät bleibt alles erhalten.'
      : 'Haushalt verlassen? Deine Daten bleiben auf diesem Gerät, werden aber nicht mehr geteilt.')) return;
    void mitModul((m) => m.haushaltVerlassen(), 'Haushalt verlassen');
  }

  function abmeldenFragen() {
    if (!confirm('Abmelden? Deine Daten bleiben auf diesem Gerät, werden aber nicht mehr synchronisiert.')) return;
    void mitModul((m) => m.abmelden(), 'Abgemeldet');
  }

  zeichnen();
  haushaltBeobachten(zeichnen);
  return el;
}
