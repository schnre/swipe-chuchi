// Rezeptbild (eigenes Foto → Wikipedia → Illustration) und Rezeptkarten.
import { bekanntesBild, wikiBild } from '../daten/bilder';
import { fotoBekannt, fotoUrl } from '../daten/fotos';
import { KUECHEN, SCHWIERIGKEITEN, zeitText } from '../daten/texte';
import { favoriten, favoritUmschalten } from '../daten/zustand';
import type { Rezept } from '../typen';
import { h, type Kind } from './dom';
import { icon } from './icons';

export function rezeptBild(r: Rezept, klasse = '', gross = false): HTMLElement {
  const [hell, kraeftig] = KUECHEN[r.kueche].farbe;
  const el = h('div', { class: `bild ${klasse}`, style: `--bild-a:${hell};--bild-b:${kraeftig}` },
    h('span', { class: 'bild-emoji', 'aria-hidden': 'true' }, r.emoji));
  bildLaden(el, r, gross);
  return el;
}

function zeigen(el: HTMLElement, src: string, alt: string) {
  if (el.querySelector('img')?.getAttribute('src') === src) return;
  el.querySelector('img')?.remove();
  const img = h('img', { src, alt, loading: 'lazy', decoding: 'async' }) as HTMLImageElement;
  const fertig = () => el.classList.add('hat-bild');
  img.addEventListener('load', fertig);
  img.addEventListener('error', () => { img.remove(); el.classList.remove('hat-bild'); });
  el.append(img);
  if (img.complete && img.naturalWidth) fertig();
}

export function bildLaden(el: HTMLElement, r: Rezept, gross = false) {
  const eigenes = fotoBekannt(r.id);
  if (eigenes) return zeigen(el, eigenes, r.titel);
  const groesse = (src: string) => (gross ? src : src.replace(/\/(\d+)px-/, '/480px-'));
  const sofort = r.wiki ? bekanntesBild(r.wiki) : null;
  if (sofort && eigenes === undefined) zeigen(el, groesse(sofort.src), r.titel);
  void (async () => {
    const foto = await fotoUrl(r.id);
    if (foto) return zeigen(el, foto, r.titel);
    if (eigenes === null) el.querySelector('img')?.remove();
    if (!r.wiki) return;
    const b = await wikiBild(r.wiki);
    if (b) zeigen(el, groesse(b.src), r.titel);
  })();
}

export function metaText(r: Rezept): string {
  return `${zeitText(r.zeit)} · ${SCHWIERIGKEITEN[r.schwierigkeit]}`;
}

export function herzKnopf(r: Rezept, klasse = 'herz-knopf'): HTMLElement {
  const istFav = () => favoriten().has(r.id);
  const b = h('button', { class: klasse, 'aria-label': 'Favorit', 'aria-pressed': String(istFav()) });
  const malen = () => {
    b.replaceChildren(icon(istFav() ? 'herzVoll' : 'herz'));
    b.classList.toggle('aktiv', istFav());
    b.setAttribute('aria-pressed', String(istFav()));
  };
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    favoritUmschalten(r.id);
    malen();
    b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  });
  malen();
  return b;
}

export function rezeptKarte(r: Rezept, zusatz?: Kind): HTMLElement {
  return h('a', { class: 'karte', href: `#/rezept/${r.id}` },
    h('div', { class: 'karte-bild' }, rezeptBild(r), herzKnopf(r),
      h('span', { class: 'karte-flagge', title: KUECHEN[r.kueche].name }, KUECHEN[r.kueche].emoji)),
    h('div', { class: 'karte-text' },
      h('h3', { class: 'karte-titel' }, r.titel),
      h('p', { class: 'karte-meta' }, metaText(r)),
      zusatz ?? null),
  );
}

/** Kompakte Listenzeile mit Vorschaubild. */
export function rezeptZeile(r: Rezept, opt: { rechts?: Kind; unter?: Kind; href?: string; onClick?: () => void } = {}): HTMLElement {
  const inhalt = [
    rezeptBild(r, 'bild-klein'),
    h('div', { class: 'zeile-text' },
      h('div', { class: 'zeile-titel' }, r.titel),
      h('div', { class: 'zeile-unter' }, opt.unter ?? metaText(r))),
    opt.rechts ?? icon('weiter', 'zeile-pfeil'),
  ];
  if (opt.onClick) return h('button', { class: 'zeile zeile-rezept', onClick: opt.onClick }, inhalt);
  return h('a', { class: 'zeile zeile-rezept', href: opt.href ?? `#/rezept/${r.id}` }, inhalt);
}
