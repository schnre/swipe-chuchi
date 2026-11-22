import './styles.css';
import { haushaltStarten } from './daten/haushalt';
import { beobachten, zustand } from './daten/zustand';
import { ansichtDetail } from './ui/ansichtDetail';
import { ansichtEditor } from './ui/ansichtEditor';
import { ansichtEinkauf } from './ui/ansichtEinkauf';
import { ansichtMeine, themaAnwenden } from './ui/ansichtMeine';
import { ansichtRezepte } from './ui/ansichtRezepte';
import { ansichtSwipe } from './ui/ansichtSwipe';
import { ansichtWoche } from './ui/ansichtWoche';
import { ansichtZuhause } from './ui/ansichtZuhause';
import { h } from './ui/dom';
import { icon, type IconName } from './ui/icons';
import { matchMeldungenStarten } from './ui/match';
import { routeLesen, type Ansicht } from './ui/router';

themaAnwenden();

const TABS: { name: string; titel: string; icon: IconName; bauen: () => Ansicht }[] = [
  { name: 'rezepte', titel: 'Rezepte', icon: 'buch', bauen: ansichtRezepte },
  { name: 'zuhause', titel: 'Zu Hause', icon: 'kuehlschrank', bauen: ansichtZuhause },
  { name: 'woche', titel: 'Woche', icon: 'kalender', bauen: ansichtWoche },
  { name: 'einkauf', titel: 'Einkauf', icon: 'korb', bauen: ansichtEinkauf },
  { name: 'meine', titel: 'Meine', icon: 'person', bauen: ansichtMeine },
];

const app = document.getElementById('app')!;
const buehne = h('main', { class: 'buehne', id: 'inhalt' });
const einkaufBadge = h('span', { class: 'tab-badge' });
const tabKnoepfe = TABS.map((t) =>
  h('a', { class: 'tab', href: `#/${t.name}`, 'data-tab': t.name }, h('span', { class: 'tab-icon' }, icon(t.icon), t.name === 'einkauf' ? einkaufBadge : null), h('span', { class: 'tab-text' }, t.titel)));
const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Hauptnavigation' },
  h('div', { class: 'tabbar-marke' }, h('span', { class: 'marke-logo' }, '🍲'), h('span', {}, 'Chuchi')),
  tabKnoepfe);
app.replaceChildren(h('a', { class: 'skip', href: '#inhalt' }, 'Zum Inhalt springen'), buehne, tabbar);

const ansichten = new Map<string, Ansicht>();
let aktiv: { key: string; ansicht: Ansicht } | undefined;
let letzterTab = 'rezepte';
const scrollPos = new Map<string, number>();

function ansichtHolen(key: string, bauen: () => Ansicht): Ansicht {
  let a = ansichten.get(key);
  if (!a) {
    a = bauen();
    ansichten.set(key, a);
  }
  return a;
}

function navigieren() {
  const { name, arg, params } = routeLesen();
  let key = name;
  let ansicht: Ansicht;
  const tab = TABS.find((t) => t.name === name);
  if (tab) {
    ansicht = ansichtHolen(name, tab.bauen);
    letzterTab = name;
  } else if (name === 'rezept') {
    ansicht = ansichtHolen('rezept', ansichtDetail);
    params.set('id', arg);
  } else if (name === 'swipe') {
    ansicht = ansichtHolen('swipe', ansichtSwipe);
  } else if (name === 'neu' || name === 'bearbeiten') {
    key = 'editor';
    ansicht = ansichtHolen('editor', ansichtEditor);
    if (arg) params.set('id', arg);
  } else {
    location.replace('#/rezepte');
    return;
  }

  if (aktiv && aktiv.key !== key) {
    scrollPos.set(aktiv.key, window.scrollY);
    aktiv.ansicht.verlassen?.();
    aktiv.ansicht.el.remove();
  }
  const neu = aktiv?.ansicht !== ansicht;
  if (neu) {
    buehne.append(ansicht.el);
    ansicht.el.classList.remove('eintritt', 'eintritt-push');
    void ansicht.el.offsetWidth;
    ansicht.el.classList.add(tab ? 'eintritt' : 'eintritt-push');
  }
  aktiv = { key, ansicht };
  ansicht.anzeigen(params);
  if (neu) window.scrollTo(0, tab ? (scrollPos.get(key) ?? 0) : 0);
  document.title = tab ? `${tab.titel} · Chuchi` : name === 'swipe' ? 'Swipen · Chuchi' : 'Chuchi';
  const aktiverTab = tab ? name : name === 'swipe' ? 'rezepte' : letzterTab;
  for (const k of tabKnoepfe) {
    const an = k.dataset.tab === aktiverTab;
    k.classList.toggle('aktiv', an);
    if (an) k.setAttribute('aria-current', 'page');
    else k.removeAttribute('aria-current');
  }
  document.body.dataset.route = name;
}

function badgeAktualisieren() {
  const n = zustand().einkauf.filter((p) => !p.erledigt).length;
  einkaufBadge.textContent = n ? String(n > 99 ? '99+' : n) : '';
  einkaufBadge.classList.toggle('sichtbar', n > 0);
}

// Tab erneut antippen → nach oben scrollen
for (const k of tabKnoepfe) {
  k.addEventListener('click', () => {
    if (location.hash === k.getAttribute('href')) window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

window.addEventListener('hashchange', navigieren);
beobachten(badgeAktualisieren);
beobachten(themaAnwenden); // Darstellung kann auch von einem anderen Gerät kommen
badgeAktualisieren();
matchMeldungenStarten();
navigieren();
haushaltStarten();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
