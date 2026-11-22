// Datumshilfen für den Wochenplan (lokale Zeit, ISO-Datum YYYY-MM-DD).

export function iso(d: Date): string {
  const j = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const t = String(d.getDate()).padStart(2, '0');
  return `${j}-${m}-${t}`;
}

export function ausIso(s: string): Date {
  const [j, m, t] = s.split('-').map(Number);
  return new Date(j, m - 1, t);
}

export function plusTage(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Montag der Woche von d. */
export function montag(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const tag = (x.getDay() + 6) % 7;
  return plusTage(x, -tag);
}

/** ISO-Kalenderwoche. */
export function kalenderwoche(d: Date): number {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const tag = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - tag);
  const jahrStart = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((x.getTime() - jahrStart.getTime()) / 86400000 + 1) / 7);
}

export const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const WOCHENTAGE_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const MONATE = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];

export function kurzDatum(d: Date): string {
  return `${d.getDate()}. ${MONATE[d.getMonth()]}`;
}
