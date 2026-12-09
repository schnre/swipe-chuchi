// Anzeigenamen für Filterwerte.
import type { Anlass, Gang, Hauptzutat, Kueche, Saison } from '../typen';

export const KUECHEN: Record<Kueche, { name: string; emoji: string; farbe: [string, string] }> = {
  schweiz: { name: 'Schweiz', emoji: '🇨🇭', farbe: ['#ffd9cc', '#ff8a65'] },
  thai: { name: 'Thai', emoji: '🇹🇭', farbe: ['#d7f5e3', '#4cc38a'] },
  italien: { name: 'Italien', emoji: '🇮🇹', farbe: ['#fff1c7', '#f5b83d'] },
  andere: { name: 'Andere', emoji: '🌍', farbe: ['#dfe7ff', '#7c9cff'] },
};

export const GAENGE: Record<Gang, string> = {
  hauptgang: 'Hauptgang', vorspeise: 'Vorspeise', suppe: 'Suppe', beilage: 'Beilage', dessert: 'Dessert', zmorge: 'Zmorge',
};

export const ANLAESSE: Record<Anlass, string> = {
  alltag: 'Alltag', schnell: 'Schnell', gaeste: 'Für Gäste', festlich: 'Festlich', resten: 'Resten verwerten', kinder: 'Kinderliebling',
};

export const SAISONS: Record<Saison, string> = {
  fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter',
};

export const HAUPTZUTATEN: Record<Hauptzutat, string> = {
  kartoffeln: 'Kartoffeln', teigwaren: 'Teigwaren', reis: 'Reis', getreide: 'Mehl & Getreide', kaese: 'Käse', eier: 'Eier',
  gemuese: 'Gemüse', poulet: 'Poulet', rind: 'Rind', kalb: 'Kalb', schwein: 'Schwein', lamm: 'Lamm', wild: 'Wild & Kaninchen', wurst: 'Wurst',
  fisch: 'Fisch', crevetten: 'Crevetten', suess: 'Süsses',
};

export const SCHWIERIGKEITEN: Record<number, string> = { 1: 'Einfach', 2: 'Mittel', 3: 'Anspruchsvoll' };

export const ZEITEN: { wert: number | null; name: string }[] = [
  { wert: null, name: 'Alle' }, { wert: 20, name: '≤ 20 Min.' }, { wert: 30, name: '≤ 30 Min.' },
  { wert: 45, name: '≤ 45 Min.' }, { wert: 60, name: '≤ 1 Std.' },
];

export function zeitText(min: number): string {
  if (min < 60) return `${min} Min.`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} Std. ${m} Min.` : `${h} Std.`;
}
