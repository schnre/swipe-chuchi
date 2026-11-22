import type { Rezept } from '../typen';
import { ITALIEN } from './rezepte-italien';
import { SCHWEIZ_1 } from './rezepte-schweiz-1';
import { SCHWEIZ_2 } from './rezepte-schweiz-2';
import { THAI } from './rezepte-thai';

export const REZEPTE: Rezept[] = [...SCHWEIZ_1, ...SCHWEIZ_2, ...THAI, ...ITALIEN];
