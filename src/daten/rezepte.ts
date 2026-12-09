import type { Rezept } from '../typen';
import { ITALIEN } from './rezepte-italien';
import { ITALIEN_2 } from './rezepte-italien-2';
import { ITALIEN_3 } from './rezepte-italien-3';
import { ITALIEN_4 } from './rezepte-italien-4';
import { ITALIEN_5 } from './rezepte-italien-5';
import { ITALIEN_6 } from './rezepte-italien-6';
import { ITALIEN_7 } from './rezepte-italien-7';
import { ITALIEN_8 } from './rezepte-italien-8';
import { SCHWEIZ_1 } from './rezepte-schweiz-1';
import { SCHWEIZ_2 } from './rezepte-schweiz-2';
import { SCHWEIZ_3 } from './rezepte-schweiz-3';
import { SCHWEIZ_4 } from './rezepte-schweiz-4';
import { SCHWEIZ_5 } from './rezepte-schweiz-5';
import { SCHWEIZ_6 } from './rezepte-schweiz-6';
import { SCHWEIZ_7 } from './rezepte-schweiz-7';
import { SCHWEIZ_8 } from './rezepte-schweiz-8';
import { SCHWEIZ_9 } from './rezepte-schweiz-9';
import { THAI } from './rezepte-thai';

export const REZEPTE: Rezept[] = [
  ...SCHWEIZ_1, ...SCHWEIZ_2, ...SCHWEIZ_3, ...SCHWEIZ_4, ...SCHWEIZ_5, ...SCHWEIZ_6, ...SCHWEIZ_7, ...SCHWEIZ_8, ...SCHWEIZ_9,
  ...THAI,
  ...ITALIEN, ...ITALIEN_2, ...ITALIEN_3, ...ITALIEN_4, ...ITALIEN_5, ...ITALIEN_6, ...ITALIEN_7, ...ITALIEN_8,
];
