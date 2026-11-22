// Synchronisierung mit Supabase. Wird erst nachgeladen (siehe haushalt.ts), damit die App ohne
// Konto klein und schnell bleibt.
//
// Ablauf: Jede lokale Änderung landet sofort im localStorage (zustand.ts). Dieses Modul vergleicht
// danach den Zustand mit dem zuletzt bekannten «Stand» und legt jede abweichende Zeile als Eintrag
// mit Zeitstempel in die Warteschlange (überlebt Neuladen). Die Warteschlange wird gebündelt
// hochgeladen; der Server übernimmt einen Eintrag nur, wenn er neuer ist. Änderungen der anderen
// kommen per Realtime (und beim Wiederverbinden per Abfrage) und werden pro Eintrag gemischt.
// Eigene Echos sind harmlos: ein Eintrag mit gleicher Zeit und gleichem Gerät gewinnt nie.
import { createClient, type RealtimeChannel, type User } from '@supabase/supabase-js';
import { fotoBlob, fotoIds, fotoSyncHaken, fotoVomServer } from './fotos';
import { haushaltLesen, haushaltSetzen, type HaushaltInfo, type Konto } from './haushalt';
import {
  aenderungenErkennen, codeNormalisieren, eintraegeMischen, ersteVerbindungMischen, FOTO_TEIL, gewinnt,
  GETEILTE_TEILE, PERSOENLICHE_TEILE, werteAusZustand, zustandAusStand,
  type Aenderung, type Eintrag, type Teile, type ZustandTeil,
} from './mischen';
import { andereSwipesVergessen, eigeneSwipeIds, eigenerSwipe, swipeSyncHaken, swipesEmpfangen, type SwipeZeile } from './swipes';
import { beobachten, ersetzen, normalisieren, zustand } from './zustand';

// Toleriert eine aus dem Dashboard kopierte REST-URL («…supabase.co/rest/v1/»).
const PROJEKT_URL = import.meta.env.VITE_SUPABASE_URL!.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');

const sb = createClient(PROJEKT_URL, import.meta.env.VITE_SUPABASE_ANON_KEY!.trim(), {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'chuchi-auth' },
});

const BUCKET = 'fotos';
const SPEICHER = 'chuchi:sync';
const SEITE = 1000;
const PAKET = 200;

type Art = 'geteilt' | 'persoenlich';

interface SyncDaten {
  uid: string | null; // für wen «persoenlich» gilt
  haushalt: string | null; // für welchen Haushalt «geteilt» gilt
  seit: { geteilt?: string; persoenlich?: string; swipes?: string }; // letzter gesehener Server-Zeitpunkt
  stand: Record<Art, Teile>;
  aus: { geteilt: Record<string, Aenderung>; persoenlich: Record<string, Aenderung>; swipes: string[]; fotos: string[] };
  fotos: Record<string, string>; // Foto-ID → lokal vorhandene Server-Version (Pfad)
}

interface EintragZeile {
  teil: string; schluessel: string; wert: unknown; geloescht: boolean; zeit: number; geraet: string;
  aktualisiert: string; autor?: string | null;
}

function leer(): SyncDaten {
  return {
    uid: null, haushalt: null, seit: {}, stand: { geteilt: {}, persoenlich: {} },
    aus: { geteilt: {}, persoenlich: {}, swipes: [], fotos: [] }, fotos: {},
  };
}

function datenLaden(): SyncDaten {
  try {
    const roh = JSON.parse(localStorage.getItem(SPEICHER) ?? 'null');
    if (roh && typeof roh === 'object') {
      const d = leer();
      return {
        ...d, ...roh,
        seit: { ...roh.seit }, stand: { ...d.stand, ...roh.stand }, aus: { ...d.aus, ...roh.aus }, fotos: { ...roh.fotos },
      };
    }
  } catch { /* neu beginnen */ }
  return leer();
}

const daten = datenLaden();
const geraet = geraetId();

function geraetId(): string {
  try {
    let id = localStorage.getItem('chuchi:geraet');
    if (!id) {
      id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      localStorage.setItem('chuchi:geraet', id);
    }
    return id;
  } catch {
    return `g${Math.random().toString(36).slice(2)}`;
  }
}

let speicherTimer: ReturnType<typeof setTimeout> | undefined;
function datenSpeichern(): void {
  clearTimeout(speicherTimer);
  try {
    localStorage.setItem(SPEICHER, JSON.stringify(daten));
  } catch { /* Speicher voll: Warteschlange bleibt im Arbeitsspeicher */ }
}
function speichernBald(): void {
  clearTimeout(speicherTimer);
  speicherTimer = setTimeout(datenSpeichern, 250);
}

const schluessel = (a: { teil: string; schluessel: string }) => `${a.teil}\u0001${a.schluessel}`;

// ---------- Status und Fehler ----------

let letzterFehler: unknown = null;

function ausstehend(): boolean {
  const a = daten.aus;
  return Object.keys(a.geteilt).length + Object.keys(a.persoenlich).length + a.swipes.length + a.fotos.length > 0;
}

function statusSetzen(): void {
  if (!haushaltLesen().konto) return haushaltSetzen({ status: 'aus', fehler: null });
  if (letzterFehler) {
    const offline = istOffline(letzterFehler);
    return haushaltSetzen({ status: offline ? 'offline' : 'fehler', fehler: offline ? null : fehlerText(letzterFehler) });
  }
  haushaltSetzen({ status: ausstehend() ? 'ausstehend' : 'synchronisiert', fehler: null });
}

function istOffline(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const t = String((e as { message?: string })?.message ?? e);
  return /fetch|network|load failed|netzwerk|timeout|abort/i.test(t);
}

/** Fehler mit fertigem deutschem Text für die Oberfläche. */
function hinweis(text: string): Error {
  return Object.assign(new Error(text), { name: 'Hinweis' });
}

/** Verständliche Fehlermeldung auf Deutsch. */
export function fehlerText(e: unknown): string {
  if (e instanceof Error && e.name === 'Hinweis') return e.message;
  const t = String((e as { message?: string })?.message ?? e ?? '');
  if (istOffline(e)) return 'Keine Verbindung. Bitte später nochmals versuchen.';
  if (/rate limit|too many|security purposes/i.test(t)) return 'Zu viele Versuche. Bitte warte ein paar Minuten.';
  if (/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(t)) return 'Der Code ist falsch oder abgelaufen.';
  if (/email.*invalid|invalid.*email|validate email/i.test(t)) return 'Diese E-Mail-Adresse ist ungültig.';
  if (/row-level security|permission|not authorized|jwt/i.test(t)) return 'Keine Berechtigung. Bitte neu anmelden.';
  return t ? `Fehler: ${t}` : 'Unbekannter Fehler';
}

let wiederTimer: ReturnType<typeof setTimeout> | undefined;
let wiederVersuche = 0;

function fehlerBehandeln(e: unknown): void {
  letzterFehler = e;
  statusSetzen();
  // Später nochmals versuchen (5 s, 10 s, 20 s … max. 2 min)
  clearTimeout(wiederTimer);
  const warten = Math.min(120_000, 5000 * 2 ** Math.min(wiederVersuche++, 5));
  wiederTimer = setTimeout(() => { void verbinden(); }, warten);
}

function erfolg(): void {
  letzterFehler = null;
  wiederVersuche = 0;
  statusSetzen();
}

// ---------- Lokale Änderungen erkennen ----------

function lokalErkennen(): void {
  if (!aktiv) return;
  const z = zustand();
  const jetzt = Date.now();
  let neu = false;
  const erfassen = (art: Art, teile: readonly ZustandTeil[]) => {
    for (const a of aenderungenErkennen(daten.stand[art], werteAusZustand(z, teile), jetzt, geraet)) {
      daten.aus[art][schluessel(a)] = a;
      neu = true;
    }
  };
  if (daten.uid) erfassen('persoenlich', PERSOENLICHE_TEILE);
  if (daten.haushalt) erfassen('geteilt', GETEILTE_TEILE);
  if (neu) {
    speichernBald();
    hochladenBald();
    if (!letzterFehler) statusSetzen();
  }
}

// ---------- Eingehende Einträge ----------

function zeileZuAenderung(z: EintragZeile): Aenderung {
  const eintrag: Eintrag = z.geloescht
    ? { t: Number(z.zeit) || 0, g: String(z.geraet ?? ''), d: 1 }
    : { w: z.wert, t: Number(z.zeit) || 0, g: String(z.geraet ?? '') };
  return { teil: z.teil, schluessel: z.schluessel, eintrag };
}

function eingang(art: Art, zeilen: EintragZeile[]): void {
  if (!zeilen.length) return;
  lokalErkennen(); // zuerst eigene, noch nicht erfasste Änderungen festhalten
  const neu = eintraegeMischen(daten.stand[art], zeilen.filter((z) => z && typeof z.teil === 'string').map(zeileZuAenderung));
  if (!neu.length) return;
  for (const a of neu) {
    const k = schluessel(a);
    const wartend = daten.aus[art][k];
    if (wartend && gewinnt(a.eintrag, wartend.eintrag)) delete daten.aus[art][k];
  }
  anwenden(art, neu.map((a) => a.teil));
  speichernBald();
}

function anwenden(art: Art, teile: string[]): void {
  const erlaubt: readonly string[] = art === 'geteilt' ? GETEILTE_TEILE : PERSOENLICHE_TEILE;
  const zt = [...new Set(teile)].filter((t): t is ZustandTeil => erlaubt.includes(t));
  if (zt.length) ersetzen(normalisieren(zustandAusStand(zustand(), daten.stand[art], zt)));
  if (art === 'geteilt' && teile.includes(FOTO_TEIL)) void fotosAbgleichen();
}

function maxZeit(zeilen: { aktualisiert?: string }[], alt?: string): string | undefined {
  let m = alt;
  for (const z of zeilen) if (z.aktualisiert && (!m || z.aktualisiert > m)) m = z.aktualisiert;
  return m;
}

/** Zwei Minuten Sicherheitsabstand, falls Transaktionen in anderer Reihenfolge fertig wurden. */
function mitAbstand(seit: string): string {
  const ms = Date.parse(seit.replace(/(\.\d{3})\d+/, '$1'));
  return Number.isFinite(ms) ? new Date(ms - 120_000).toISOString() : seit;
}

async function zeilenHolen<T>(tabelle: string, spalte: string, wert: string, seit: string | undefined, ordnung: string[]): Promise<T[]> {
  const alle: T[] = [];
  for (let von = 0; ; von += SEITE) {
    let q = sb.from(tabelle).select('*').eq(spalte, wert);
    if (seit) q = q.gt('aktualisiert', mitAbstand(seit));
    q = q.order('aktualisiert');
    for (const o of ordnung) q = q.order(o);
    const { data, error } = await q.range(von, von + SEITE - 1);
    if (error) throw error;
    alle.push(...((data ?? []) as T[]));
    if (!data || data.length < SEITE) return alle;
  }
}

function alsTeile(zeilen: EintragZeile[]): Teile {
  const t: Teile = {};
  for (const z of zeilen) {
    const a = zeileZuAenderung(z);
    (t[a.teil] ??= {})[a.schluessel] = a.eintrag;
  }
  return t;
}

// ---------- Erste Verbindung ----------

/** Lokale Werte mit den Daten auf dem Server zusammenführen, ohne dort etwas zu überschreiben. */
function ersteVerbindung(art: Art, zeilen: EintragZeile[], teile: readonly ZustandTeil[]): void {
  const jetzt = Date.now();
  const lokal: Teile = {};
  aenderungenErkennen(lokal, werteAusZustand(zustand(), teile), jetzt, geraet);
  const { stand, hochladen } = ersteVerbindungMischen(lokal, alsTeile(zeilen), jetzt, geraet);
  daten.stand[art] = stand;
  daten.aus[art] = {};
  for (const a of hochladen) daten.aus[art][schluessel(a)] = a;
  daten.seit[art] = maxZeit(zeilen);
  ersetzen(normalisieren(zustandAusStand(zustand(), stand, teile)));
}

async function persoenlichAnbinden(uid: string): Promise<void> {
  if (daten.uid === uid) return;
  const zeilen = await zeilenHolen<EintragZeile>('persoenliche_eintraege', 'user_id', uid, undefined, ['teil', 'schluessel']);
  daten.uid = uid;
  ersteVerbindung('persoenlich', zeilen, PERSOENLICHE_TEILE);
  datenSpeichern();
}

async function haushaltAnbinden(info: HaushaltInfo): Promise<void> {
  if (daten.haushalt && daten.haushalt !== info.id) lokalVerlassen();
  if (daten.haushalt !== info.id) {
    const [zeilen, swipes] = await Promise.all([
      zeilenHolen<EintragZeile>('geteilte_eintraege', 'haushalt_id', info.id, undefined, ['teil', 'schluessel']),
      zeilenHolen<SwipeZeile & { aktualisiert: string }>('swipes', 'haushalt_id', info.id, undefined, ['user_id', 'rezept_id']),
    ]);
    const lokaleFotos = await fotoIds().catch(() => [] as string[]);
    daten.haushalt = info.id;
    daten.fotos = {};
    ersteVerbindung('geteilt', zeilen, GETEILTE_TEILE);
    const serverFotos = daten.stand.geteilt[FOTO_TEIL] ?? {};
    daten.aus.fotos = lokaleFotos.filter((id) => !serverFotos[id] || serverFotos[id].d);
    daten.aus.swipes = eigeneSwipeIds();
    daten.seit.swipes = maxZeit(swipes);
    datenSpeichern();
    haushaltSetzen({ haushalt: info });
    swipesEmpfangen(swipes, daten.uid ?? '', true);
  } else {
    haushaltSetzen({ haushalt: info });
  }
  kanalHaushalt(info.id);
  void fotosAbgleichen();
}

/** Haushalt lokal verlassen: Daten bleiben auf dem Gerät, werden aber nicht mehr synchronisiert. */
function lokalVerlassen(): void {
  if (kanalH) void sb.removeChannel(kanalH);
  kanalH = null;
  kanalHId = null;
  daten.haushalt = null;
  daten.stand.geteilt = {};
  daten.aus.geteilt = {};
  daten.aus.swipes = [];
  daten.aus.fotos = [];
  daten.seit.geteilt = undefined;
  daten.seit.swipes = undefined;
  daten.fotos = {};
  datenSpeichern();
  andereSwipesVergessen();
  haushaltSetzen({ haushalt: null });
}

// ---------- Realtime ----------

let kanalP: RealtimeChannel | null = null;
let kanalPId: string | null = null;
let kanalH: RealtimeChannel | null = null;
let kanalHId: string | null = null;

function kanalPersoenlich(uid: string): void {
  if (kanalP && kanalPId === uid) return;
  if (kanalP) void sb.removeChannel(kanalP);
  kanalPId = uid;
  kanalP = sb.channel(`person-${uid}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'persoenliche_eintraege', filter: `user_id=eq.${uid}` },
      (p) => { if (daten.uid === uid && p.new && 'teil' in p.new) eingang('persoenlich', [p.new as EintragZeile]); })
    .subscribe((s) => { if (s === 'SUBSCRIBED') nachholenBald(); });
}

function kanalHaushalt(hid: string): void {
  if (kanalH && kanalHId === hid) return;
  if (kanalH) void sb.removeChannel(kanalH);
  kanalHId = hid;
  const filter = `haushalt_id=eq.${hid}`;
  kanalH = sb.channel(`haushalt-${hid}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'geteilte_eintraege', filter }, (p) => {
      if (daten.haushalt !== hid || !p.new || !('teil' in p.new)) return;
      const z = p.new as EintragZeile;
      if (z.autor && !bekanntesMitglied(z.autor)) mitgliederBald();
      eingang('geteilt', [z]);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'swipes', filter }, (p) => {
      if (daten.haushalt !== hid || !p.new || !('rezept_id' in p.new)) return;
      const z = p.new as SwipeZeile;
      if (!bekanntesMitglied(z.user_id)) mitgliederBald();
      swipesEmpfangen([z], daten.uid ?? '');
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'haushalte', filter: `id=eq.${hid}` }, () => mitgliederBald())
    .subscribe((s) => { if (s === 'SUBSCRIBED') nachholenBald(); });
}

function bekanntesMitglied(id: string): boolean {
  return !!haushaltLesen().haushalt?.mitglieder.some((m) => m.id === id);
}

// ---------- Nachholen (nach Verbindungsunterbruch) ----------

let nachholTimer: ReturnType<typeof setTimeout> | undefined;
function nachholenBald(): void {
  clearTimeout(nachholTimer);
  nachholTimer = setTimeout(() => { void nachholen().then(erfolg, fehlerBehandeln); }, 300);
}

async function nachholen(): Promise<void> {
  const uid = daten.uid;
  if (uid) {
    const z = await zeilenHolen<EintragZeile>('persoenliche_eintraege', 'user_id', uid, daten.seit.persoenlich, ['teil', 'schluessel']);
    if (daten.uid !== uid) return;
    eingang('persoenlich', z);
    daten.seit.persoenlich = maxZeit(z, daten.seit.persoenlich);
  }
  const hid = daten.haushalt;
  if (hid) {
    const [z, s] = await Promise.all([
      zeilenHolen<EintragZeile>('geteilte_eintraege', 'haushalt_id', hid, daten.seit.geteilt, ['teil', 'schluessel']),
      zeilenHolen<SwipeZeile & { aktualisiert: string }>('swipes', 'haushalt_id', hid, daten.seit.swipes, ['user_id', 'rezept_id']),
    ]);
    if (daten.haushalt !== hid) return;
    eingang('geteilt', z);
    swipesEmpfangen(s, daten.uid ?? '');
    daten.seit.geteilt = maxZeit(z, daten.seit.geteilt);
    daten.seit.swipes = maxZeit(s, daten.seit.swipes);
  }
  speichernBald();
}

// ---------- Hochladen ----------

let hochladenTimer: ReturnType<typeof setTimeout> | undefined;
let laedtHoch = false;
let nochmals = false;

function hochladenBald(ms = 800): void {
  clearTimeout(hochladenTimer);
  hochladenTimer = setTimeout(() => { void hochladen().then(erfolg, fehlerBehandeln); }, ms);
}

async function hochladen(): Promise<void> {
  if (laedtHoch) {
    nochmals = true;
    return;
  }
  laedtHoch = true;
  try {
    await fotosHochladen();
    await eintraegeHochladen('persoenlich');
    await eintraegeHochladen('geteilt');
    await swipesHochladen();
  } finally {
    laedtHoch = false;
    datenSpeichern();
    if (nochmals) {
      nochmals = false;
      hochladenBald(100);
    }
  }
}

async function eintraegeHochladen(art: Art): Promise<void> {
  const hid = daten.haushalt;
  if (art === 'geteilt' && !hid) return;
  if (art === 'persoenlich' && !daten.uid) return;
  const liste = Object.values(daten.aus[art]);
  for (let i = 0; i < liste.length; i += PAKET) {
    const paket = liste.slice(i, i + PAKET);
    const zeilen = paket.map((a) => ({
      teil: a.teil, schluessel: a.schluessel, wert: a.eintrag.d ? null : (a.eintrag.w ?? null),
      geloescht: !!a.eintrag.d, zeit: a.eintrag.t, geraet: a.eintrag.g,
    }));
    const { error } = art === 'geteilt'
      ? await sb.rpc('eintraege_schreiben', { p_haushalt: hid, p_eintraege: zeilen })
      : await sb.rpc('persoenliche_schreiben', { p_eintraege: zeilen });
    if (error) throw error;
    if (art === 'geteilt' && daten.haushalt !== hid) return;
    for (const a of paket) {
      const k = schluessel(a);
      const jetzt = daten.aus[art][k]?.eintrag;
      if (jetzt && jetzt.t === a.eintrag.t && jetzt.g === a.eintrag.g) delete daten.aus[art][k];
    }
  }
}

async function swipesHochladen(): Promise<void> {
  const hid = daten.haushalt;
  if (!hid || !daten.aus.swipes.length) return;
  const ids = [...new Set(daten.aus.swipes)];
  for (let i = 0; i < ids.length; i += PAKET) {
    const gesendet = ids.slice(i, i + PAKET).map((id) => ({ id, s: eigenerSwipe(id) }));
    const zeilen = gesendet.filter((x) => x.s).map(({ id, s }) => ({ rezept_id: id, gefaellt: s!.g, geloescht: !!s!.d, zeit: s!.t }));
    if (zeilen.length) {
      const { error } = await sb.rpc('swipes_schreiben', { p_haushalt: hid, p_swipes: zeilen });
      if (error) throw error;
    }
    if (daten.haushalt !== hid) return;
    const erledigt = new Set(gesendet.filter((x) => eigenerSwipe(x.id)?.t === x.s?.t).map((x) => x.id));
    daten.aus.swipes = daten.aus.swipes.filter((id) => !erledigt.has(id));
  }
}

// ---------- Fotos (Supabase Storage, privat, Pfad «<haushalt>/<foto>-<version>.jpg») ----------

function pfadVon(e: Eintrag | undefined): string | undefined {
  const p = e && !e.d ? (e.w as { pfad?: unknown } | undefined)?.pfad : undefined;
  return typeof p === 'string' ? p : undefined;
}

async function fotosHochladen(): Promise<void> {
  const hid = daten.haushalt;
  if (!hid) return;
  for (const id of [...new Set(daten.aus.fotos)]) {
    const blob = await fotoBlob(id).catch(() => undefined);
    const karte = (daten.stand.geteilt[FOTO_TEIL] ??= {});
    const alt = karte[id];
    const altPfad = pfadVon(alt);
    const t = Math.max(Date.now(), (alt?.t ?? 0) + 1);
    let eintrag: Eintrag;
    if (blob) {
      const pfad = `${hid}/${id.replace(/[^a-zA-Z0-9_-]/g, '_')}-${t.toString(36)}.jpg`;
      const { error } = await sb.storage.from(BUCKET).upload(pfad, blob, { contentType: blob.type || 'image/jpeg', upsert: true });
      if (error) throw error;
      eintrag = { w: { pfad }, t, g: geraet };
      daten.fotos[id] = pfad;
    } else {
      eintrag = { t, g: geraet, d: 1 };
      delete daten.fotos[id];
    }
    if (daten.haushalt !== hid) return;
    karte[id] = eintrag;
    const a: Aenderung = { teil: FOTO_TEIL, schluessel: id, eintrag };
    daten.aus.geteilt[schluessel(a)] = a;
    daten.aus.fotos = daten.aus.fotos.filter((x) => x !== id);
    if (altPfad && altPfad !== pfadVon(eintrag)) void sb.storage.from(BUCKET).remove([altPfad]);
    speichernBald();
  }
}

/** Foto-Änderungen finden, die passiert sind, bevor dieses Modul geladen war. */
async function fotosPruefen(): Promise<void> {
  if (!daten.haushalt) return;
  const ids = await fotoIds().catch(() => null);
  if (!ids) return;
  const lokal = new Set(ids);
  const karte = daten.stand.geteilt[FOTO_TEIL] ?? {};
  for (const id of lokal) {
    if (!pfadVon(karte[id]) && !daten.aus.fotos.includes(id)) daten.aus.fotos.push(id); // neu, nie hochgeladen
  }
  for (const [id, e] of Object.entries(karte)) {
    const pfad = pfadVon(e);
    // war lokal vorhanden (gleiche Version), ist es nicht mehr → hier gelöscht
    if (pfad && daten.fotos[id] === pfad && !lokal.has(id) && !daten.aus.fotos.includes(id)) daten.aus.fotos.push(id);
  }
}

let gleichtFotosAb = false;
async function fotosAbgleichen(): Promise<void> {
  if (gleichtFotosAb) return;
  gleichtFotosAb = true;
  try {
    const hid = daten.haushalt;
    for (const [id, e] of Object.entries(daten.stand.geteilt[FOTO_TEIL] ?? {})) {
      if (daten.haushalt !== hid) return;
      if (daten.aus.fotos.includes(id)) continue; // eigene, noch nicht hochgeladene Änderung gewinnt
      if (e.d) {
        if (daten.fotos[id] !== undefined) {
          delete daten.fotos[id];
          await fotoVomServer(id, null);
        }
        continue;
      }
      const pfad = pfadVon(e);
      if (!pfad || daten.fotos[id] === pfad) continue;
      const { data, error } = await sb.storage.from(BUCKET).download(pfad);
      if (error || !data) continue;
      if (daten.haushalt !== hid || pfadVon(daten.stand.geteilt[FOTO_TEIL]?.[id]) !== pfad) continue;
      await fotoVomServer(id, data);
      daten.fotos[id] = pfad;
      speichernBald();
    }
  } catch {
    /* nächster Abgleich holt es nach */
  } finally {
    gleichtFotosAb = false;
  }
}

// ---------- Konto und Haushalt ----------

let aktiv = false;
let eingerichtet = false;

function einrichten(): void {
  if (eingerichtet) return;
  eingerichtet = true;
  beobachten(lokalErkennen);
  fotoSyncHaken((id) => {
    if (!aktiv || !daten.haushalt) return;
    if (!daten.aus.fotos.includes(id)) daten.aus.fotos.push(id);
    speichernBald();
    hochladenBald(200);
    statusSetzen();
  });
  swipeSyncHaken((id) => {
    if (!aktiv || !daten.haushalt) return;
    if (!daten.aus.swipes.includes(id)) daten.aus.swipes.push(id);
    speichernBald();
    hochladenBald(400);
    statusSetzen();
  });
  window.addEventListener('online', () => { void verbinden(); });
  window.addEventListener('offline', () => { if (aktiv) haushaltSetzen({ status: 'offline', fehler: null }); });
  let zuletztSichtbar = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      datenSpeichern();
      return;
    }
    if (aktiv && Date.now() - zuletztSichtbar > 5000) {
      zuletztSichtbar = Date.now();
      void verbinden();
    }
  });
  window.addEventListener('pagehide', datenSpeichern);
  sb.auth.onAuthStateChange((ereignis) => {
    if (ereignis === 'SIGNED_OUT' && aktiv) abmeldenLokal();
  });
}

function kontoAus(user: User): Konto {
  const meta = (user.user_metadata ?? {}) as { anzeigename?: unknown };
  const alt = haushaltLesen().konto;
  const name = typeof meta.anzeigename === 'string' && meta.anzeigename ? meta.anzeigename : (alt?.id === user.id ? alt.name : '');
  return { id: user.id, email: user.email ?? '', name };
}

async function angemeldet(user: User): Promise<void> {
  einrichten();
  if (daten.uid && daten.uid !== user.id) {
    // Anderes Konto als zuletzt: alte Synchronisierung vergessen (lokale Daten bleiben)
    lokalVerlassen();
    Object.assign(daten, leer());
    datenSpeichern();
  }
  aktiv = true;
  haushaltSetzen({ konto: kontoAus(user), status: 'verbinde', fehler: null });
  lokalErkennen();
  await verbinden();
}

let verbindung: Promise<void> | null = null;

/** Verbindet (wieder): persönliche Daten, Haushalt, Nachholen, Hochladen. Mehrfachaufrufe teilen sich einen Lauf. */
function verbinden(): Promise<void> {
  if (!aktiv) return Promise.resolve();
  verbindung ??= (async () => {
    const konto = haushaltLesen().konto;
    if (!konto) return;
    try {
      const { data: s, error: se } = await sb.auth.getSession();
      if (!s.session) {
        if (se || navigator.onLine === false) throw se ?? new Error('offline');
        abmeldenLokal(); // Sitzung abgelaufen oder widerrufen
        return;
      }
      await persoenlichAnbinden(konto.id);
      kanalPersoenlich(konto.id);
      let info: HaushaltInfo | null;
      try {
        info = await haushaltLaden(konto.id);
      } catch (e) {
        // Offline: mit dem bekannten Haushalt weiterarbeiten
        const bekannt = haushaltLesen().haushalt;
        if (bekannt && daten.haushalt === bekannt.id) kanalHaushalt(bekannt.id);
        throw e;
      }
      if (info) {
        await haushaltAnbinden(info);
        await fotosPruefen();
      } else if (daten.haushalt || haushaltLesen().haushalt) lokalVerlassen();
      await nachholen();
      await hochladen();
      erfolg();
    } catch (e) {
      fehlerBehandeln(e);
    }
  })().finally(() => { verbindung = null; });
  return verbindung;
}

async function haushaltLaden(uid: string): Promise<HaushaltInfo | null> {
  const { data: m, error } = await sb.from('haushalt_mitglieder').select('haushalt_id').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  if (!m) return null;
  const hid = m.haushalt_id as string;
  const [h, ms] = await Promise.all([
    sb.from('haushalte').select('id, code').eq('id', hid).single(),
    sb.from('haushalt_mitglieder').select('user_id, anzeigename, beigetreten').eq('haushalt_id', hid).order('beigetreten'),
  ]);
  if (h.error) throw h.error;
  if (ms.error) throw ms.error;
  return {
    id: hid,
    code: String(h.data.code),
    mitglieder: (ms.data ?? []).map((x) => ({ id: String(x.user_id), name: String(x.anzeigename ?? '') })),
  };
}

let mitgliederTimer: ReturnType<typeof setTimeout> | undefined;
function mitgliederBald(): void {
  clearTimeout(mitgliederTimer);
  mitgliederTimer = setTimeout(() => { void verbinden(); }, 500);
}

function abmeldenLokal(): void {
  aktiv = false;
  lokalVerlassen();
  if (kanalP) void sb.removeChannel(kanalP);
  kanalP = null;
  kanalPId = null;
  Object.assign(daten, leer());
  datenSpeichern();
  clearTimeout(wiederTimer);
  letzterFehler = null;
  haushaltSetzen({ konto: null, haushalt: null, status: 'aus', fehler: null });
}

// ---------- Öffentliche Funktionen (für die Oberfläche) ----------

/** Beim App-Start: gespeicherte Sitzung übernehmen. */
export async function starten(): Promise<void> {
  if (aktiv) return;
  const { data, error } = await sb.auth.getSession().catch((e: unknown) => ({ data: { session: null }, error: e }));
  if (data.session) return angemeldet(data.session.user);
  if (error || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    // Sitzung gerade nicht prüfbar (z. B. offline beim Token-Erneuern): nicht abmelden,
    // sondern Änderungen weiter sammeln und später erneut versuchen.
    einrichten();
    aktiv = true;
    lokalErkennen();
    fehlerBehandeln(error ?? new Error('offline'));
    return;
  }
  abmeldenLokal();
}

/** Schickt einen Anmeldecode per E-Mail (kein Magic Link: der bricht in der installierten iOS-App). */
export async function codeSenden(email: string): Promise<void> {
  const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function codePruefen(email: string, code: string): Promise<void> {
  const { data, error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.replace(/\D/g, ''), type: 'email' });
  if (error) throw error;
  if (!data.user) throw new Error('Anmeldung fehlgeschlagen');
  await angemeldet(data.user);
}

export async function anzeigenameSetzen(name: string): Promise<void> {
  const n = name.trim().slice(0, 40);
  const { error } = await sb.auth.updateUser({ data: { anzeigename: n } });
  if (error) throw error;
  const konto = haushaltLesen().konto;
  if (konto) haushaltSetzen({ konto: { ...konto, name: n } });
  const h = haushaltLesen().haushalt;
  if (h) {
    const r = await sb.rpc('anzeigename_setzen', { p_anzeigename: n });
    if (r.error) throw r.error;
    haushaltSetzen({ haushalt: { ...h, mitglieder: h.mitglieder.map((m) => (m.id === konto?.id ? { ...m, name: n } : m)) } });
  }
}

export async function haushaltGruenden(): Promise<void> {
  const { error } = await sb.rpc('haushalt_erstellen', { p_anzeigename: haushaltLesen().konto?.name ?? '' });
  if (error) throw error;
  await nachBeitritt();
}

export async function haushaltBeitreten(code: string): Promise<void> {
  const { data, error } = await sb.rpc('haushalt_beitreten', { p_code: codeNormalisieren(code), p_anzeigename: haushaltLesen().konto?.name ?? '' });
  if (error) throw error;
  const r = (data ?? {}) as { ok?: boolean; fehler?: string };
  if (!r.ok) {
    const texte: Record<string, string> = {
      code_unbekannt: 'Diesen Code gibt es nicht. Bitte prüfe die Eingabe.',
      zu_viele_versuche: 'Zu viele falsche Codes. Bitte warte eine Stunde.',
      voll: 'Dieser Haushalt hat schon die maximale Anzahl Mitglieder.',
      schon_mitglied: 'Du bist bereits in einem Haushalt. Verlasse ihn zuerst.',
    };
    throw hinweis(texte[r.fehler ?? ''] ?? 'Beitritt nicht möglich.');
  }
  await nachBeitritt();
}

async function nachBeitritt(): Promise<void> {
  const konto = haushaltLesen().konto;
  if (!konto) return;
  const info = await haushaltLaden(konto.id);
  if (!info) throw hinweis('Haushalt nicht gefunden.');
  await haushaltAnbinden(info);
  await hochladen().then(erfolg, fehlerBehandeln);
}

export async function haushaltVerlassen(): Promise<void> {
  try { await hochladen(); } catch { /* trotzdem verlassen */ }
  const konto = haushaltLesen().konto;
  const info = konto ? await haushaltLaden(konto.id) : null;
  // Letztes Mitglied: Der Server löscht den Haushalt samt Daten. Fotos in Storage vorher selbst
  // löschen (danach fehlt die Berechtigung; übrig Gebliebenes wäre aber für niemanden mehr lesbar).
  if (info && info.mitglieder.every((m) => m.id === konto?.id)) await fotosAufServerLoeschen(info.id);
  const { error } = await sb.rpc('haushalt_verlassen');
  if (error) throw error;
  lokalVerlassen();
  statusSetzen();
}

/** Alle Fotos des Haushalts in Storage löschen (best effort). */
async function fotosAufServerLoeschen(hid: string): Promise<void> {
  try {
    for (let runde = 0; runde < 50; runde++) {
      const { data, error } = await sb.storage.from(BUCKET).list(hid, { limit: 1000 });
      if (error || !data?.length) return;
      const { error: e } = await sb.storage.from(BUCKET).remove(data.map((o) => `${hid}/${o.name}`));
      if (e) return;
    }
  } catch { /* nicht schlimm: ohne Mitglieder sind die Dateien unzugänglich */ }
}

export async function abmelden(): Promise<void> {
  try { await hochladen(); } catch { /* lokal bleibt alles erhalten */ }
  abmeldenLokal();
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
}

/** Sofort nochmals verbinden (z. B. Knopf «Erneut versuchen»). */
export function jetztSynchronisieren(): Promise<void> {
  return verbinden();
}
