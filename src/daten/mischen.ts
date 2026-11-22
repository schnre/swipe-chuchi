// Reine Mischlogik für die Synchronisierung (ohne Netz, ohne DOM, getestet in tests/mischen.test.ts).
//
// Jeder synchronisierte Teil des Zustands (Vorrat, Wochenplan, Einkauf …) wird als Karte
// «Schlüssel → Eintrag» abgelegt. Ein Eintrag trägt Wert, Zeitstempel und Gerät; gelöschte
// Einträge bleiben als Grabstein (d = 1) stehen. Gemischt wird pro Eintrag: der neuere gewinnt
// (bei gleicher Zeit entscheidet die Geräte-ID). So gehen gleichzeitige Änderungen an
// verschiedenen Einträgen (z. B. zwei Personen haken im Laden verschiedene Artikel ab) nie verloren.
import type { AppZustand, EinkaufPosten, PlanEintrag, Rezept } from '../typen';

export interface Eintrag {
  w?: unknown; // Wert (fehlt bei Grabsteinen)
  t: number; // Zeit in ms
  g: string; // Geräte-ID (Gleichstand-Entscheid)
  d?: 1; // gelöscht
}
export type Karte = Record<string, Eintrag>;
export type Teile = Record<string, Karte>;
export interface Aenderung { teil: string; schluessel: string; eintrag: Eintrag }

/** Teile, die im Haushalt geteilt werden (zusätzlich «fotos», das nicht im AppZustand liegt). */
export const GETEILTE_TEILE = ['vorrat', 'grundvorrat', 'plan', 'einkauf', 'rezepte', 'notizen'] as const;
/** Teile, die nur der Person gehören (über ihre Geräte synchronisiert). */
export const PERSOENLICHE_TEILE = ['favoriten', 'zuletzt', 'portionen', 'thema'] as const;
export const FOTO_TEIL = 'fotos';
export type ZustandTeil = (typeof GETEILTE_TEILE)[number] | (typeof PERSOENLICHE_TEILE)[number];

const EINZEL = '_'; // Schlüssel für Teile mit nur einem Wert

/** JSON mit sortierten Schlüsseln (jsonb in Postgres ändert die Reihenfolge). */
export function stabil(v: unknown): string {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stabil).join(',')}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stabil(o[k])}`).join(',')}}`;
}

function kopie<T>(v: T): T {
  return v === undefined ? v : JSON.parse(JSON.stringify(v));
}

/** Liefert pro Teil die aktuellen (lebenden) Werte des Zustands. */
export function werteAusZustand(z: AppZustand, teile: readonly ZustandTeil[]): Record<string, Record<string, unknown>> {
  const aus: Record<string, Record<string, unknown>> = {};
  for (const teil of teile) {
    const k: Record<string, unknown> = {};
    switch (teil) {
      case 'vorrat': for (const id of z.vorrat) k[id] = 1; break;
      case 'favoriten': for (const id of z.favoriten) k[id] = 1; break;
      case 'grundvorrat': if (z.grundvorrat) k[EINZEL] = z.grundvorrat; break;
      case 'plan': for (const [d, e] of Object.entries(z.plan)) if (e?.length) k[d] = e; break;
      case 'einkauf': for (const p of z.einkauf) k[p.id] = p; break;
      case 'rezepte': for (const r of z.eigeneRezepte) k[r.id] = r; break;
      case 'notizen': for (const [id, n] of Object.entries(z.notizen)) if (typeof n === 'string' && n.trim()) k[id] = n; break;
      case 'zuletzt': if (z.zuletzt.length) k[EINZEL] = z.zuletzt; break;
      case 'portionen': k[EINZEL] = z.standardPortionen; break;
      case 'thema': k[EINZEL] = z.thema; break;
    }
    aus[teil] = k;
  }
  return aus;
}

/** Gewinnt «neu» gegen «alt»? (letzter Schreiber gewinnt, pro Eintrag) */
export function gewinnt(neu: Eintrag, alt: Eintrag | undefined): boolean {
  if (!alt) return true;
  if (neu.t !== alt.t) return neu.t > alt.t;
  return neu.g > alt.g;
}

/**
 * Vergleicht den Stand mit den aktuellen Werten und trägt jede Abweichung als neuen Eintrag ein.
 * Verändert «stand» und gibt die Änderungen zurück (zum Hochladen).
 */
export function aenderungenErkennen(
  stand: Teile, werte: Record<string, Record<string, unknown>>, zeit: number, geraet: string,
): Aenderung[] {
  const aus: Aenderung[] = [];
  for (const [teil, neu] of Object.entries(werte)) {
    const karte = (stand[teil] ??= {});
    for (const [schluessel, w] of Object.entries(neu)) {
      const alt = karte[schluessel];
      if (alt && !alt.d && stabil(alt.w) === stabil(w)) continue;
      const eintrag: Eintrag = { w: kopie(w), t: Math.max(zeit, (alt?.t ?? 0) + 1), g: geraet };
      karte[schluessel] = eintrag;
      aus.push({ teil, schluessel, eintrag });
    }
    for (const [schluessel, alt] of Object.entries(karte)) {
      if (alt.d || schluessel in neu) continue;
      const eintrag: Eintrag = { t: Math.max(zeit, alt.t + 1), g: geraet, d: 1 };
      karte[schluessel] = eintrag;
      aus.push({ teil, schluessel, eintrag });
    }
  }
  return aus;
}

/** Mischt eingehende Einträge (letzter Schreiber gewinnt pro Eintrag). Gibt die übernommenen zurück. */
export function eintraegeMischen(stand: Teile, eingehend: Aenderung[]): Aenderung[] {
  const uebernommen: Aenderung[] = [];
  for (const a of eingehend) {
    const karte = (stand[a.teil] ??= {});
    if (!gewinnt(a.eintrag, karte[a.schluessel])) continue;
    karte[a.schluessel] = a.eintrag;
    uebernommen.push(a);
  }
  return uebernommen;
}

/**
 * Erste Verbindung (Haushalt gründen/beitreten oder Anmeldung auf neuem Gerät): Die Daten auf
 * dem Server bleiben unangetastet; lokale Einträge kommen nur dazu, wo es den Schlüssel dort
 * noch nicht (oder nur gelöscht) gibt. Lokale Grabsteine werden verworfen.
 */
export function ersteVerbindungMischen(
  lokal: Teile, entfernt: Teile, zeit: number, geraet: string,
): { stand: Teile; hochladen: Aenderung[] } {
  const stand: Teile = {};
  for (const [teil, karte] of Object.entries(entfernt)) stand[teil] = { ...karte };
  const hochladen: Aenderung[] = [];
  for (const [teil, karte] of Object.entries(lokal)) {
    const ziel = (stand[teil] ??= {});
    for (const [schluessel, e] of Object.entries(karte)) {
      if (e.d) continue;
      const da = ziel[schluessel];
      if (da && !da.d) continue;
      const eintrag: Eintrag = { w: e.w, t: Math.max(zeit, (da?.t ?? 0) + 1), g: geraet };
      ziel[schluessel] = eintrag;
      hochladen.push({ teil, schluessel, eintrag });
    }
  }
  return { stand, hochladen };
}

function lebend(karte: Karte | undefined): [string, Eintrag][] {
  return Object.entries(karte ?? {}).filter(([, e]) => !e.d);
}

/** Reihenfolge erhalten: bekannte IDs in alter Reihenfolge, neue (neueste zuerst) vorne oder hinten. */
export function reihenfolge(alt: string[], karte: Karte | undefined, neueVorne: boolean): string[] {
  const live = new Map(lebend(karte));
  const bekannt = alt.filter((id, i) => live.has(id) && alt.indexOf(id) === i);
  const gesehen = new Set(bekannt);
  const neu = [...live.entries()].filter(([id]) => !gesehen.has(id)).sort((a, b) => b[1].t - a[1].t).map(([id]) => id);
  return neueVorne ? [...neu, ...bekannt] : [...bekannt, ...neu];
}

/** Baut die angegebenen Teile des Zustands aus dem Stand neu auf (übrige Teile bleiben). */
export function zustandAusStand(basis: AppZustand, stand: Teile, teile: readonly ZustandTeil[]): AppZustand {
  const z: AppZustand = { ...basis };
  const wert = <T>(teil: string, id: string): T => kopie(stand[teil]?.[id]?.w) as T;
  const einzel = (teil: string): unknown => {
    const e = stand[teil]?.[EINZEL];
    return e && !e.d ? kopie(e.w) : undefined;
  };
  for (const teil of teile) {
    switch (teil) {
      case 'vorrat': z.vorrat = reihenfolge(basis.vorrat, stand.vorrat, false); break;
      case 'favoriten': z.favoriten = reihenfolge(basis.favoriten, stand.favoriten, true); break;
      case 'grundvorrat': {
        const g = einzel('grundvorrat');
        z.grundvorrat = Array.isArray(g) ? g.filter((x) => typeof x === 'string') : null;
        break;
      }
      case 'plan': {
        const plan: Record<string, PlanEintrag[]> = {};
        for (const [d, e] of lebend(stand.plan)) if (Array.isArray(e.w) && e.w.length) plan[d] = kopie(e.w as PlanEintrag[]);
        z.plan = plan;
        break;
      }
      case 'einkauf':
        z.einkauf = reihenfolge(basis.einkauf.map((p) => p.id), stand.einkauf, true)
          .map((id) => wert<EinkaufPosten>('einkauf', id))
          .filter((p) => p && typeof p === 'object' && typeof p.id === 'string');
        break;
      case 'rezepte':
        z.eigeneRezepte = reihenfolge(basis.eigeneRezepte.map((r) => r.id), stand.rezepte, true)
          .map((id) => wert<Rezept>('rezepte', id))
          .filter((r) => r && typeof r === 'object' && typeof r.id === 'string');
        break;
      case 'notizen': {
        const n: Record<string, string> = {};
        for (const [id, e] of lebend(stand.notizen)) if (typeof e.w === 'string') n[id] = e.w;
        z.notizen = n;
        break;
      }
      case 'zuletzt': {
        const l = einzel('zuletzt');
        z.zuletzt = Array.isArray(l) ? l.filter((x) => typeof x === 'string').slice(0, 12) : [];
        break;
      }
      case 'portionen': {
        const p = einzel('portionen');
        if (typeof p === 'number' && p > 0) z.standardPortionen = p;
        break;
      }
      case 'thema': {
        const t = einzel('thema');
        if (t === 'auto' || t === 'hell' || t === 'dunkel') z.thema = t;
        break;
      }
    }
  }
  return z;
}

// Swipes («Matches»)

export interface Swipe { g: boolean; t: number; d?: 1 }
export type SwipeKarte = Record<string, Swipe>;

/** Mischt einen eingehenden Swipe (neuerer gewinnt). true, wenn er übernommen wurde. */
export function swipeMischen(karte: SwipeKarte, rezeptId: string, s: Swipe): boolean {
  const alt = karte[rezeptId];
  if (alt && alt.t >= s.t) return false;
  karte[rezeptId] = s;
  return true;
}

/**
 * Rezepte, die ich und alle anderen Mitglieder mögen («Matches»), neuester Match zuerst.
 * Ohne andere Mitglieder gibt es keine Matches.
 */
export function matchesBerechnen(meine: SwipeKarte, andere: SwipeKarte[]): string[] {
  if (!andere.length) return [];
  const treffer: [string, number][] = [];
  for (const [id, s] of Object.entries(meine)) {
    if (s.d || !s.g) continue;
    let zeit = s.t;
    let alle = true;
    for (const k of andere) {
      const o = k[id];
      if (!o || o.d || !o.g) { alle = false; break; }
      zeit = Math.max(zeit, o.t);
    }
    if (alle) treffer.push([id, zeit]);
  }
  return treffer.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id);
}

// Einladungscode

/** Alphabet ohne verwechselbare Zeichen (kein 0/O, 1/I/L). Gleich wie in supabase/schema.sql. */
export const CODE_ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Code normalisieren: Grossbuchstaben, nur gültige Zeichen (Leerschläge, Bindestriche fallen weg). */
export function codeNormalisieren(roh: string): string {
  return [...roh.toUpperCase()].filter((c) => CODE_ZEICHEN.includes(c)).join('');
}
