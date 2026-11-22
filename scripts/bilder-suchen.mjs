// Rezeptbilder von Wikimedia Commons: sucht Kandidaten und erzeugt src/daten/bild-katalog.ts.
//
// Die Auswahl pro Rezept ist von Hand kuratiert (AUSWAHL unten): Das Skript holt nur die
// Metadaten (Vorschau-URL, Urheber, Lizenz) und prüft, dass die Lizenz frei ist.
//
//   node scripts/bilder-suchen.mjs                     Katalog neu erzeugen
//   node scripts/bilder-suchen.mjs --suchen "capuns" "pizokel"   Kandidaten anzeigen
//
// Erlaubt: CC0, Public Domain, CC BY, CC BY-SA. Abgelehnt: NC/ND, Fair Use, unbekannt.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'ChuchiRecipeApp/1.0 (image curation script; https://commons.wikimedia.org)';
const BREITE = 960; // Standard-Vorschaugrösse von Wikimedia
const ZIEL = fileURLToPath(new URL('../src/daten/bild-katalog.ts', import.meta.url));

/** Rezept-ID → Commons-Dateiname (ohne «File:»). Von Hand ausgewählt. */
export const AUSWAHL = {
  // Schweiz
  'aelplermagronen': 'Älplermagronen, 2010.jpg',
  'zuercher-geschnetzeltes': 'Zürcher Geschnetzeltes at Zur rote Buech.jpg',
  'roesti': 'Roesti.jpg',
  'kaesefondue': 'Cheese fondue-01-a.jpg',
  'raclette': 'Raclette 007.jpg',
  'capuns': 'Capuns Schweizerhof Lenzerheide.jpg',
  'pizokel': 'Pizokel.jpg',
  'hackbraten': 'Hackbraten Gürtler Friedrichroda.jpg',
  'ghackets-hoernli': 'Nudeln mit Hackfleisch 01.jpg', // Penne mit Hackfleisch – nah dran
  'cordon-bleu': 'Cordon Bleu Mit Kroketten.jpg',
  'fleischvoegel': 'Rinderroulade gefüllt Anschnitt 01.jpg',
  'suure-mocke': '2021-10-01 Sauerbraten beim Brückenbaron, Am Mühläcker, 97255 Sonderhofen.jpg',
  'berner-platte': 'Berner Platte, 2010.jpg',
  'bratwurst-zwiebelsauce': 'Rösti mit Bratwurst.jpg',
  'riz-casimir': 'Riz Casimir (4247740294).jpg',
  'rahmschnitzel': 'Kaiserschnitzel Waldviertlerhof 2020 (Wien).jpg', // Schnitzel an Rahmsauce
  'ofenpoulet': 'Roasted chicken with vegetables.jpg',
  'polenta-pilzragout': 'Polenta con i funghi (49653224713).jpg',
  'risotto-luganighe': 'Risotto with grilled bratwurst.jpg',
  'gschwellti': 'Pellkartoffeln mit Quark 2.JPG', // Gschwellti, hier mit Quark statt Käse
  'eglifilets': 'Spargel Zander Kartoffeln.JPG', // gebratene Barschfilets mit Salzkartoffeln
  'gefuellte-peperoni': 'Stuffed peppers (15441051855).jpg',
  'fleischkaese': 'Leberkäse mit Kartoffelsalat und Ei Brückkanal Feucht.jpg',
  'fondue-chinoise': 'Hot pot with meat.jpg', // Brühe mit dünn geschnittenem Fleisch
  'papet-vaudois': 'Papet vaudois.jpg',
  'gerstensuppe': 'Bündner Gerstensuppe Schweizerhof Lenzerheide.jpg',
  'mehlsuppe': 'DSC 0082 (40455606571).jpg', // gebrannte Mehlsuppe
  'kuerbissuppe': 'Autumn Soup (Unsplash) cropped.jpg',
  'kartoffel-lauch-suppe': 'Potato Leek Soup (4258747258).jpg',
  'kaesewaehe': 'Käsefladen.jpg',
  'zwiebelwaehe': 'Zwiebelkuchen 1.JPG',
  'kartoffelgratin': 'Gratin dauphinois.jpg',
  'spaetzli-rahmpilze': 'Gli Spätzli di Grano Saraceno con Funghi Finferli.jpg',
  'kartoffelsalat': 'Schwäbischer Kartoffelsalat 2.JPG',
  'wurstkaesesalat': 'Wurstsalat-1.jpg',
  'kaeseschnitte': 'Croute au fromage.jpg',
  'rahmspinat-spiegelei': 'Spinat mit Spiegelei (51667939418).jpg',
  'pastetli': 'Bouchée à la Reine.JPG',
  'omeletten': 'Crepes dsc07085.jpg',
  'birchermueesli': 'Birchermuesli TLodico.jpg',
  'fotzelschnitten': 'FrenchToast.JPG',
  'apfelwaehe': 'Apfelwähe mit Amarettini.jpg',
  'apfelchuechli': 'Apfelküchle mit Beilagen, 2013 (01).jpg',
  'schoggimousse': 'Chocolate coffee mousse.jpg',
  'meringues': 'Meringues à la crème de Gruyère.jpg',
  'vermicelles': 'VermicellesDessert.jpg',
  'caramelkoepfli': 'Italian Creme Caramel.JPG',
  'griesskoepfli': 'Griessbrei.jpg',
  'nusstorte': 'Engadiner Nusstorte2.jpg',
  'rueblitorte': '02024 0889 Rüeblitorte.jpg',
  'maluns': 'Maluns mit Apfelmus.jpg',
  'cholera': 'Cholera valaisan.jpg',
  'hacktaetschli': '020230716 Frikadelle mit Gemüse und Kartoffeln.jpg',
  'chaesspaetzli': 'Käsespätzle Zellbergstüberl.jpg',
  'brasato-polenta': 'Polenta con carne.JPG',
  'felchen-zuger-art': 'Felchen Saibling Kretzer Filet.JPG',
  'forelle-blau': 'Forelle blau Presseck.JPG',
  'saucisse-aux-choux': 'Papet vaudois et saucisse aux choux.jpg',
  'zuercher-leberli': 'Geschnetzelte Kalbsleber Zeughauskeller Zürich.jpg',
  'gefuellte-kalbsbrust': 'GefüllteKalbsbrust.jpg',
  'chicoree-gratin': 'Jielbeaumadier chicon au jambon maroilles 2010.jpg',
  'fischknusperli': 'Backfisch 150924 AW.jpg',
  'schinkenhoernli': 'P20181130 Schinkennudeln.jpg',
  'gefuellte-zucchetti': 'Gefüllte Zucchini 1.jpg',
  'schweinsfilet-im-teig': 'Pork Tenderloin Wellington.jpg',
  'kalbsvoressen': 'Blanquette de veau, Paris.jpg',
  'spinatchnoepfli': 'Spinatspatzeln.jpg',
  'zibelesuppe': 'Mmm...onion soup (5344349906).jpg',
  'baerlauchsuppe': 'Bärlauchsuppe.jpg',
  'flaedlisuppe': 'Frittatensuppe 1.JPG',
  'busecca': 'Trippa alla milanese.JPG',
  'nuesslisalat': 'Feldsalat.JPG',
  'malakoff': 'Malakoff.jpeg',
  'kartoffelstock': 'MashedPotatoes.jpg',
  'rotkraut': 'Red cabbage PL.jpg',
  'speckbohnen': 'Speckbohnen 1.jpg',
  'zuger-kirschtorte': 'Zuger-Kirschtorte-Stueck-2013.jpg',
  'basler-laeckerli': 'Leckerli.jpg',
  'zwetschgenwaehe': 'Zwetschgenwähe.jpg',
  'schoggicreme': 'Chocolate pudding in glasses.jpg',
  'ofechuechli': 'Cream puff (cropped and edited).jpg',
  'zopf': 'Butterzopf.jpg',
  'birnbrot': 'Bündner Birnbrot.jpg',
  // Nichts Passendes auf Commons gefunden (Stand 2026-11), daher Illustration:
  // plain-in-pigna, haefelichabis, stunggis, zigerhoernli, chaeschuechli, totenbeinli, schuefeli

  // Thailand
  'rotes-curry': 'Red chicken curry, Aiyara Thai restaurant, Paris 001.jpg',
  'gruenes-curry': 'Shrimp Green Curry.JPG',
  'massaman-curry': 'Beef Massaman curry with brown rice.jpg',
  'panang-curry': 'Phanaeng kai.jpg',
  'gelbes-curry': 'Thai yellow curry with jasmine rice.jpg',
  'pad-thai': 'Pad Thai with Shrimp (3262640010).jpg',
  'tom-kha-gai': 'Chiang Mai, Thailand, Tom Kha, Thai coconut soup.jpg',
  'tom-yum': 'Tom yam kung 1.jpg',
  'khao-pad': 'Khao Phat Mu.jpg',
  'pad-kra-pao': 'Ka-phrao mu (basil fried pork) with rice & egg, Bangkok, 2019-03-31 (1).jpg',
  'larb': 'Larb Gai with Rice - Mint Thai AUD12 (5799807438).jpg',
  'pad-see-ew': 'Pad See Ew - Bangkok.jpg',
  'satay': 'Thai chicken satay.jpg',
  'cashew-poulet': 'Cashewchickenphoto.jpg',
  'mango-sticky-rice': 'Mango sticy rice (3859549574).jpg',

  // Italien
  'bolognese': 'Spaghetti Bolognese Lokal K.jpg',
  'carbonara': 'Espaguetis carbonara.jpg',
  'lasagne': 'Lasagne - stonesoup.jpg',
  'risotto-funghi': 'Steinpilzrisotto.jpg',
  'pizza-margherita': 'Eq it-na pizza-margherita sep2005 sml.jpg',
  'saltimbocca': 'Saltimbocca cooked (3).jpg',
  'ossobuco': 'Ossobuco - stu spivack.jpg',
  'minestrone': 'Minestrone soup.jpg',
  'arrabbiata': 'Penne Arrabbiata.jpg',
  'aglio-olio': 'Spaghetti aglio e olio KB.jpg',
  'gnocchi-salbei': 'Gnocchi di ricotta burro e salvia.jpg',
  'parmigiana': 'Parmigiana di melanzane.jpg',
  'vitello-tonnato': 'Vitello tonnato (6977537544).jpg',
  'tiramisu': 'Tiramisu dessert.jpg',
  'panna-cotta': 'Panna Cotta with fresh berries.jpg',
  'cacio-e-pepe': 'Spaghetti cacio e pepe (creamy as it should be).jpg',
  'amatriciana': 'Bucatini amatriciana Roma 2019.jpg',
  'gricia': 'Pasta alla Gricia.jpg',
  'pasta-alla-norma': 'Pasta alla Norma - Wiki Loves Sicilia.jpg',
  'trofie-al-pesto': 'Trofie al pesto.jpg',
  'puttanesca': 'Spaghetti alla Puttanesca.jpg',
  'spaghetti-vongole': 'Spaghetti alle vongole napolitano.JPG',
  'orecchiette-cime-di-rapa': 'Lyon 7e - Restaurant Veronatuti - Orecchiette con le cime di rapa (plat originaire des Pouilles).jpg',
  'pasta-e-fagioli': 'Pasta e fagioli cannellini.jpg',
  'gnocchi-sorrentina': 'Gnocchi alla sorrentina.jpg',
  'ravioli-zucca': 'Tortelli.jpg', // Tortelli di zucca al burro e salvia
  'tortellini-in-brodo': 'Tortellini In Brodo.jpg',
  'risotto-milanese': 'Risotto alla Milanese.JPG',
  'risotto-frutti-di-mare': 'San Benedetto del Tronto Risotto ai frutti di mare.jpg',
  'spaghetti-pomodoro': 'Spaghettata.JPG',
  'ribollita': 'Ribollita toscana.JPG',
  'pappa-al-pomodoro': 'Pappa al pomodoro 01.jpg',
  'stracciatella-suppe': 'Straciatella - bowl.JPG',
  'risi-e-bisi': 'Risi e Bisi.jpg',
  'cannelloni': 'Spinach and ricotta cannelloni.jpg',
  'scaloppine-limone': 'Scaloppine al limone.jpg',
  'pollo-cacciatora': 'Chicken cacciatore (cropped).jpg',
  'polpette-al-sugo': 'Polpette Al Sugo - Nanninella.jpg',
  'involtini': 'Brasciole.jpg',
  'branzino-al-forno': 'Sea bass as served (1526986100).jpg',
  'cotoletta-milanese': 'Cotoletta alla milanese.jpg',
  'fegato-veneziana': 'Fegato alla veneziana.jpg',
  'bruschetta': 'Bruschetta with Tomatoes-01.jpg',
  'caprese': 'Caprese-1.jpg',
  'arancini': 'Arancini 002.jpg',
  'caponata': 'Sicilian caponata.jpg',
  'peperonata': 'Peperonata22.jpg',
  'rucola-parmigiano': '20240510 Arugula parmesan salad Restaurant MeGusto anagoria.jpg',
  'focaccia': 'Focaccia Genovese 02.jpg',
  'frittata-zucchine': "Frittata - Bam's Kitchen 2024-04-02.jpg",
  'cantucci': 'I cantuccini.jpg',
  'zabaione': 'Marsala sabayon with cookie and local stone fruit.jpg',
  'affogato': 'Vinoteca, Smithfield, London (4485849609).jpg',
  'torta-della-nonna': 'Torta della nonna.jpg',
  'semifreddo-amaretti': 'Semifreddo nocciola.jpg',
};

const warte = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(params, versuch = 0) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
  if (res.status === 429 || res.status >= 500) {
    if (versuch >= 6) throw new Error(`HTTP ${res.status} nach ${versuch} Versuchen`);
    const nach = Number(res.headers.get('retry-after')) || 2 ** versuch;
    await warte(nach * 1000);
    return api(params, versuch + 1);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.error?.code === 'maxlag' || json.error?.code === 'ratelimited') {
    await warte(2 ** versuch * 1000);
    return api(params, versuch + 1);
  }
  return json;
}

const ohneHtml = (s = '') =>
  s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export function lizenzFrei(kurz) {
  const l = (kurz ?? '').toLowerCase();
  if (!l || /\bnc\b|\bnd\b|non-?commercial|no-?deriv|fair use|unknown/.test(l)) return false;
  return /^cc0|public domain|^pd\b|^pd-|^cc by(-sa)?( |$)|^cc-by(-sa)?/.test(l);
}

const IIPROPS = {
  prop: 'imageinfo',
  iiprop: 'url|size|extmetadata',
  iiurlwidth: String(BREITE),
  iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ImageDescription|Categories',
};

async function suchen(anfragen) {
  for (const q of anfragen) {
    const json = await api({ action: 'query', generator: 'search', gsrsearch: `${q} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '8', ...IIPROPS });
    const seiten = (json.query?.pages ?? []).sort((a, b) => a.index - b.index);
    console.log(`### ${q}`);
    for (const s of seiten) {
      const ii = s.imageinfo?.[0];
      if (!ii) continue;
      const m = ii.extmetadata ?? {};
      const lz = ohneHtml(m.LicenseShortName?.value);
      if (!lizenzFrei(lz)) continue;
      const besch = ohneHtml(m.ImageDescription?.value).slice(0, 50);
      console.log(`- ${s.title.replace(/^File:/, '')} | ${ii.width}x${ii.height} | ${lz} | ${besch}`);
    }
    await warte(250);
  }
}

async function katalog() {
  const eintraege = Object.entries(AUSWAHL);
  const dateien = [...new Set(eintraege.map(([, d]) => d))];
  const info = new Map();
  for (let i = 0; i < dateien.length; i += 50) {
    const teil = dateien.slice(i, i + 50);
    const json = await api({ action: 'query', titles: teil.map((d) => `File:${d}`).join('|'), ...IIPROPS });
    const namen = new Map(teil.map((d) => [`File:${d}`, d]));
    for (const n of json.query?.normalized ?? []) namen.set(n.to, namen.get(n.from));
    for (const s of json.query?.pages ?? []) {
      const d = namen.get(s.title) ?? s.title.replace(/^File:/, '');
      info.set(d, s);
    }
    await warte(500);
  }
  const zeilen = [];
  const fehler = [];
  for (const [id, datei] of eintraege) {
    const s = info.get(datei);
    const ii = s?.imageinfo?.[0];
    if (!ii) { fehler.push(`${id}: Datei nicht gefunden: ${datei}`); continue; }
    const m = ii.extmetadata ?? {};
    const lizenz = ohneHtml(m.LicenseShortName?.value);
    if (!lizenzFrei(lizenz)) { fehler.push(`${id}: Lizenz nicht frei: ${lizenz || '?'} (${datei})`); continue; }
    const urheber = ohneHtml(m.Artist?.value)
      .replace(/^No machine-readable author provided\. (.+?) assumed.*$/, '$1') || 'Unbekannt';
    const lizenzUrl = m.LicenseUrl?.value;
    // Die API liefert teils thumb.wikimedia.org mit Tracking-Parametern; die App (und der
    // Service Worker) erwarten upload.wikimedia.org. Breite 960 ist eine Standardgrösse
    // (nicht standardisierte Breiten lehnt Wikimedia mit HTTP 400 ab).
    const src = (ii.thumburl ?? ii.url).split('?')[0].replace('://thumb.wikimedia.org/', '://upload.wikimedia.org/');
    const e = { datei: s.title.replace(/^File:/, ''), src, urheber: urheber.slice(0, 120), lizenz };
    if (lizenzUrl) e.lizenzUrl = lizenzUrl.replace(/^\/\//, 'https://');
    zeilen.push(`  ${JSON.stringify(id)}: ${JSON.stringify(e)},`);
  }
  const text = `// Automatisch erzeugt von scripts/bilder-suchen.mjs – nicht von Hand bearbeiten.
// Kuratierte, frei lizenzierte Rezeptfotos von Wikimedia Commons (Auswahl im Skript).

export interface KatalogBild {
  datei: string; // Commons-Dateiname ohne «File:»
  src: string; // Vorschaubild (upload.wikimedia.org, ~${BREITE}px breit)
  urheber: string;
  lizenz: string;
  lizenzUrl?: string;
}

export const BILD_KATALOG: Record<string, KatalogBild> = {
${zeilen.join('\n')}
};
`;
  writeFileSync(ZIEL, text);
  console.log(`${zeilen.length} Bilder geschrieben nach ${ZIEL}`);
  if (fehler.length) {
    console.error(fehler.join('\n'));
    process.exitCode = 1;
  }
}

const args = process.argv.slice(2);
if (args[0] === '--suchen') await suchen(args.slice(1));
else await katalog();
