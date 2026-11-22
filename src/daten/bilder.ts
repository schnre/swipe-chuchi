// Rezeptbilder: eigene Fotos (IndexedDB), kuratierte Commons-Bilder (bild-katalog.ts) oder – als
// Rückfall, z. B. für eigene Rezepte – frei lizenzierte Bilder aus der deutschsprachigen Wikipedia.
// Die de.wikipedia verwendet nur frei lizenzierte Bilder (kein «Fair Use»).
// Abgefragt wird zur Laufzeit im Browser (CORS via origin=*), das Ergebnis wird im localStorage
// zwischengespeichert. Ohne Netz oder ohne Bild zeigt die App eine Illustration.

export interface WikiBild {
  src: string; // Vorschaubild-URL (upload.wikimedia.org)
  datei: string; // Dateiname ohne «Datei:»
}

export interface Lizenz {
  urheber: string;
  lizenz: string;
  lizenzUrl?: string;
}

const API = 'https://de.wikipedia.org/w/api.php';
const CACHE_SCHLUESSEL = 'chuchi:bilder:v1';
const MAX_ALTER = 1000 * 60 * 60 * 24 * 30; // 30 Tage

type CacheEintrag = { b: WikiBild | null; t: number };
let cache: Record<string, CacheEintrag> | null = null;

function ladeCache(): Record<string, CacheEintrag> {
  if (!cache) {
    try {
      cache = JSON.parse(localStorage.getItem(CACHE_SCHLUESSEL) ?? '{}');
    } catch {
      cache = {};
    }
  }
  return cache!;
}

let speicherTimer: ReturnType<typeof setTimeout> | undefined;
function speichereCache(): void {
  clearTimeout(speicherTimer);
  speicherTimer = setTimeout(() => {
    try {
      localStorage.setItem(CACHE_SCHLUESSEL, JSON.stringify(ladeCache()));
    } catch {
      /* egal */
    }
  }, 300);
}

const offen = new Map<string, Promise<WikiBild | null>>();
let warteschlange: { titel: string; aufloesen: (b: WikiBild | null) => void }[] = [];
let batchTimer: ReturnType<typeof setTimeout> | undefined;

export function bekanntesBild(titel: string): WikiBild | null | undefined {
  const e = ladeCache()[titel];
  if (!e || Date.now() - e.t > MAX_ALTER) return undefined;
  return e.b;
}

/** Holt das Hauptbild eines Wikipedia-Artikels. Anfragen werden gebündelt (bis 40 Titel). */
export function wikiBild(titel: string): Promise<WikiBild | null> {
  const bekannt = bekanntesBild(titel);
  if (bekannt !== undefined) return Promise.resolve(bekannt);
  const laufend = offen.get(titel);
  if (laufend) return laufend;
  const p = new Promise<WikiBild | null>((aufloesen) => {
    warteschlange.push({ titel, aufloesen });
    clearTimeout(batchTimer);
    batchTimer = setTimeout(abschicken, 40);
  });
  offen.set(titel, p);
  return p;
}

async function abschicken(): Promise<void> {
  const alle = warteschlange;
  warteschlange = [];
  for (let i = 0; i < alle.length; i += 40) {
    const teil = alle.slice(i, i + 40);
    const ergebnis = await abfragen(teil.map((x) => x.titel));
    for (const x of teil) {
      const b = ergebnis ? (ergebnis.get(x.titel) ?? null) : null;
      if (ergebnis) ladeCache()[x.titel] = { b, t: Date.now() };
      offen.delete(x.titel);
      x.aufloesen(b);
    }
    if (ergebnis) speichereCache();
  }
}

/** null = Netzwerkfehler (nicht cachen). */
async function abfragen(titel: string[]): Promise<Map<string, WikiBild> | null> {
  const url = `${API}?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages` +
    `&piprop=thumbnail|name&pithumbsize=900&pilicense=free&titles=${encodeURIComponent(titel.join('|'))}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const q = json.query ?? {};
    // Titel → endgültiger Titel (Normalisierung und Weiterleitungen)
    const ziel = new Map<string, string>(titel.map((t) => [t, t]));
    for (const n of q.normalized ?? []) for (const [k, v] of ziel) if (v === n.from) ziel.set(k, n.to);
    for (const r of q.redirects ?? []) for (const [k, v] of ziel) if (v === r.from) ziel.set(k, r.to);
    const proSeite = new Map<string, WikiBild>();
    for (const s of q.pages ?? []) {
      if (s.thumbnail?.source && s.pageimage) proSeite.set(s.title, { src: s.thumbnail.source, datei: s.pageimage });
    }
    const aus = new Map<string, WikiBild>();
    for (const [t, z] of ziel) {
      const b = proSeite.get(z);
      if (b) aus.set(t, b);
    }
    return aus;
  } catch {
    return null;
  }
}

function ohneHtml(s: string): string {
  const d = document.createElement('div');
  d.innerHTML = s;
  return (d.textContent ?? '').trim();
}

const lizenzCache = new Map<string, Promise<Lizenz | null>>();

/** Urheber und Lizenz für die Bildquelle (für die Angabe in der Detailansicht). */
export function lizenz(datei: string): Promise<Lizenz | null> {
  let p = lizenzCache.get(datei);
  if (!p) {
    p = (async () => {
      try {
        const url = `${API}?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=extmetadata` +
          `&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl&titles=${encodeURIComponent('Datei:' + datei)}`;
        const res = await fetch(url);
        const json = await res.json();
        const meta = json.query?.pages?.[0]?.imageinfo?.[0]?.extmetadata;
        if (!meta) return null;
        return {
          urheber: ohneHtml(meta.Artist?.value ?? 'Unbekannt'),
          lizenz: ohneHtml(meta.LicenseShortName?.value ?? ''),
          lizenzUrl: meta.LicenseUrl?.value,
        };
      } catch {
        return null;
      }
    })();
    lizenzCache.set(datei, p);
  }
  return p;
}

/** Beschreibungsseite einer Datei auf Wikimedia Commons (Urheber, Lizenz). */
export function commonsSeite(datei: string): string {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(datei.replace(/ /g, '_'))}`;
}

export function dateiSeite(datei: string): string {
  return `https://de.wikipedia.org/wiki/Datei:${encodeURIComponent(datei.replace(/ /g, '_'))}`;
}
