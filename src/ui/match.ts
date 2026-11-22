// Match-Meldung: Vollbild mit Konfetti in der Swipe-Ansicht, sonst ein Banner.
import { haushaltStatus, matchBeobachten } from '../daten/swipes';
import { rezeptNachId } from '../daten/zustand';
import { h } from './dom';
import { rezeptBild } from './karte';
import { routeLesen } from './router';
import { toast } from './toast';

const warteschlange: string[] = [];
let offen = false;

function vibrieren() {
  try {
    navigator.vibrate?.([30, 50, 70]);
  } catch { /* nicht unterstützt */ }
}

function konfetti(): HTMLElement {
  const farben = ['#ff453a', '#ff9f0a', '#ffd60a', '#30d158', '#64d2ff', '#bf5af2'];
  const teile: HTMLElement[] = [];
  for (let i = 0; i < 28; i++) {
    const herz = i % 4 === 0;
    teile.push(h('span', {
      class: herz ? 'konfetti-herz' : 'konfetti-teil',
      style: `--x:${(Math.random() * 100).toFixed(1)}%;--drift:${(Math.random() * 120 - 60).toFixed(0)}px;` +
        `--dreh:${(Math.random() * 720 - 360).toFixed(0)}deg;--dauer:${(1.8 + Math.random() * 1.4).toFixed(2)}s;` +
        `--verz:${(Math.random() * 0.5).toFixed(2)}s;--farbe:${farben[i % farben.length]}`,
    }, herz ? '♥' : ''));
  }
  return h('div', { class: 'konfetti', 'aria-hidden': 'true' }, teile);
}

/** Zeigt die Vollbild-Meldung für einen Match. */
export function matchZeigen(rezeptId: string): void {
  const r = rezeptNachId(rezeptId);
  if (!r) return;
  if (offen) {
    if (!warteschlange.includes(rezeptId)) warteschlange.push(rezeptId);
    return;
  }
  offen = true;
  vibrieren();
  const vorher = document.activeElement as HTMLElement | null;
  const partner = haushaltStatus().partnerName;

  const schliessen = (dann?: () => void) => {
    document.removeEventListener('keydown', taste, true);
    huelle.classList.remove('offen');
    huelle.classList.add('zu');
    setTimeout(() => {
      huelle.remove();
      offen = false;
      dann?.();
      if (!dann) vorher?.focus?.();
      const naechstes = warteschlange.shift();
      if (naechstes) matchZeigen(naechstes);
    }, 260);
  };
  const taste = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      schliessen();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Backspace') {
      e.stopPropagation(); // nicht an den Stapel dahinter weitergeben
    }
  };

  const zumRezept = h('button', {
    class: 'knopf-primaer',
    onClick: () => schliessen(() => { location.hash = `#/rezept/${r.id}`; }),
  }, 'Zum Rezept');
  const weiter = h('button', { class: 'knopf-sekundaer match-weiter', onClick: () => schliessen() },
    routeLesen().name === 'swipe' ? 'Weiter swipen' : 'Schliessen');

  const huelle = h('div', { class: 'match-huelle', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'match-titel' },
    konfetti(),
    h('div', { class: 'match-inhalt' },
      h('h2', { class: 'match-titel', id: 'match-titel' }, 'Ihr habt ein Match! 🎉'),
      h('p', { class: 'match-text' }, partner ? `Du und ${partner} möchtet beide «${r.titel}» kochen.` : `Ihr möchtet beide «${r.titel}» kochen.`),
      h('div', { class: 'match-bild' }, rezeptBild(r, '', true), h('span', { class: 'match-herz', 'aria-hidden': 'true' }, '♥')),
      h('div', { class: 'match-knoepfe' }, zumRezept, weiter)));
  huelle.addEventListener('click', (e) => { if (e.target === huelle) schliessen(); });
  document.addEventListener('keydown', taste, true);
  document.body.append(huelle);
  requestAnimationFrame(() => requestAnimationFrame(() => huelle.classList.add('offen')));
  setTimeout(() => zumRezept.focus({ preventScroll: true }), 60);
}

/** Einmal beim Start: meldet neue Matches überall in der App. */
export function matchMeldungenStarten(): void {
  matchBeobachten((id) => {
    const r = rezeptNachId(id);
    if (!r) return;
    if (routeLesen().name === 'swipe' || offen) {
      matchZeigen(id);
      return;
    }
    vibrieren();
    toast(`Neues Match: ${r.titel} 🎉`, { text: 'Ansehen', fn: () => matchZeigen(id) });
  });
}
