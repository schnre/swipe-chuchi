// Prüft die Rezeptdaten: eindeutige IDs, bekannte Zutaten, Pflichtfelder, Bildkatalog.
declare const process: { exit(code: number): never };
import { BILD_KATALOG } from '../src/daten/bild-katalog';
import { REZEPTE } from '../src/daten/rezepte';
import { ZUTATEN } from '../src/daten/zutaten';

const fehler: string[] = [];
const ids = new Set<string>();
for (const r of REZEPTE) {
  if (ids.has(r.id)) fehler.push(`Doppelte ID: ${r.id}`);
  ids.add(r.id);
  if (!r.titel || r.schritte.length < 2 || r.zutaten.length < 2) fehler.push(`${r.id}: unvollständig`);
  if (r.zeit <= 0) fehler.push(`${r.id}: Zeit fehlt`);
  for (const zl of r.zutaten) {
    if (!ZUTATEN[zl.zutat]) fehler.push(`${r.id}: unbekannte Zutat «${zl.zutat}»`);
  }
}
for (const [id, z] of Object.entries(ZUTATEN)) {
  if (z.v && !ZUTATEN[z.v]) fehler.push(`Zutat ${id}: Variante von unbekannter Zutat ${z.v}`);
}
// Bildkatalog: Schlüssel müssen existierende Rezepte sein; fehlende Bilder sind nur eine Warnung.
for (const [id, b] of Object.entries(BILD_KATALOG)) {
  if (!ids.has(id)) fehler.push(`Bildkatalog: unbekannte Rezept-ID «${id}»`);
  if (!b.src.startsWith('https://upload.wikimedia.org/') || !b.datei || !b.lizenz) fehler.push(`Bildkatalog ${id}: unvollständig`);
}
const ohneBild = REZEPTE.filter((r) => !BILD_KATALOG[r.id]).map((r) => r.id);
if (ohneBild.length) console.warn(`⚠ ${ohneBild.length} Rezepte ohne Katalogbild (Illustration/Wikipedia): ${ohneBild.join(', ')}`);
const proKueche: Record<string, number> = {};
for (const r of REZEPTE) proKueche[r.kueche] = (proKueche[r.kueche] ?? 0) + 1;
if (fehler.length) {
  console.error(fehler.join('\n'));
  process.exit(1);
}
console.log(`✓ ${REZEPTE.length} Rezepte gültig`, proKueche);
