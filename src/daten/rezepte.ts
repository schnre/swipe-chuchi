import type { Rezept } from '../typen';
import { ITALIEN } from './rezepte-italien';
import { ITALIEN_2 } from './rezepte-italien-2';
import { ITALIEN_3 } from './rezepte-italien-3';
import { SCHWEIZ_1 } from './rezepte-schweiz-1';
import { SCHWEIZ_2 } from './rezepte-schweiz-2';
import { SCHWEIZ_3 } from './rezepte-schweiz-3';
import { SCHWEIZ_4 } from './rezepte-schweiz-4';
import { THAI } from './rezepte-thai';

export const REZEPTE: Rezept[] = [
  ...SCHWEIZ_1, ...SCHWEIZ_2, ...SCHWEIZ_3, ...SCHWEIZ_4, ...THAI, ...ITALIEN, ...ITALIEN_2, ...ITALIEN_3,
];
