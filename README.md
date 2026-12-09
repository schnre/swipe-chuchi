# Chuchi

Rezept-Web-App für Schweizer Hausmannskost, Thai- und italienische Küche. Aufgebaut wie
[Schnittpunkt](https://github.com/schnre/schnittpunkt): Vite + TypeScript ohne UI-Framework,
GitHub Pages, installierbare PWA, Daten im localStorage. Design nach den Apple Human Interface Guidelines
(Systemschrift, grosse Titel, Glas-Leisten, gruppierte Listen, Hell-/Dunkelmodus, iPad-Seitenleiste).

## Funktionen

- **Rezepte:** 320 eigene Rezepte (170 Schweiz, 15 Thai, 135 Italien), Suche nach Gericht oder Zutat,
  Schnellfilter und Filterblatt (Küche, Zeit, Schwierigkeit, Gang, Anlass, Hauptzutat, Saison,
  vegetarisch, Favoriten), Sortierung, «Was koche ich heute?» mit Würfel.
- **Rezeptdetail:** Portionen umrechnen, Zutaten und Schritte abhaken, Kochmodus (Bildschirm bleibt an),
  Notizen, eigenes Foto, Teilen, Link zur Suche bei Betty Bossi, ähnliche Rezepte.
- **Zu Hause:** Zutaten antippen, die man hat → passende Rezepte, sortiert nach fehlenden Zutaten
  («Es fehlt: Rahm»). Grundvorrat (Salz, Öl, Mehl …) zählt automatisch, ist anpassbar.
- **Woche:** Montag–Sonntag planen, leere Tage mit Vorschlägen füllen, Einkaufsliste für die ganze Woche.
- **Einkauf:** nach Abteilungen gruppiert, gleiche Zutaten zusammengefasst (g/kg, dl/l), eigene Artikel,
  teilen (z. B. per WhatsApp), Rückgängig.
- **Meine:** Favoriten, zuletzt angesehen, eigene Rezepte erfassen/kopieren, Darstellung, Export/Import.
- **Haushalt (optional):** Zwei Personen mit eigenem Login teilen Vorrat, Wochenplan, Einkaufsliste,
  eigene Rezepte, Notizen und Fotos live über Supabase. Funktioniert weiter offline (lokal zuerst,
  Abgleich pro Eintrag). Einrichtung: [`supabase/README.md`](supabase/README.md). Ohne Einrichtung
  läuft alles wie bisher nur auf dem Gerät.

## Bilder und Rezepte

- Die Rezepte sind eigene Texte im klassischen Stil; Betty-Bossi- und Tiptopf-Rezepte sind urheberrechtlich
  geschützt und deshalb nicht enthalten. Pro Rezept gibt es einen Link zur Suche bei bettybossi.ch.
- Bilder, in dieser Reihenfolge:
  1. **Eigenes Foto** (IndexedDB, bei Haushalt-Sync auch geteilt).
  2. **Kuratiertes Foto von Wikimedia Commons** aus `src/daten/bild-katalog.ts` – pro Rezept von Hand
     ausgewählt, damit wirklich das Gericht zu sehen ist. Nur freie Lizenzen (CC0, Public Domain,
     CC BY, CC BY-SA); NC/ND, «Fair Use» und unklare Lizenzen sind ausgeschlossen. Urheber, Lizenz und
     Link zur Commons-Dateiseite stehen in der Detailansicht unter dem Bild (ohne Abfrage zur Laufzeit).
  3. **Wikipedia-Artikelbild** zur Laufzeit (Feld `wiki` im Rezept, nur freie Lizenzen) – Rückfall z. B.
     für eigene Rezepte.
  4. Sonst oder offline ohne zwischengespeichertes Bild: eine Illustration.

  Der Service Worker speichert gesehene Bilder von `upload.wikimedia.org` (mit Obergrenze), damit sie
  auch offline erscheinen.
- Katalog neu erzeugen: Auswahl (Rezept-ID → Commons-Dateiname) in `scripts/bilder-suchen.mjs` pflegen,
  dann `node scripts/bilder-suchen.mjs` ausführen. Das Skript holt Vorschau-URL, Urheber und Lizenz
  über die Commons-API, lässt unfreie Lizenzen weg und meldet sie als Fehler. Kandidaten suchen:
  `node scripts/bilder-suchen.mjs --suchen "capuns" "pizokel"`. `npm run validate` warnt bei Rezepten
  ohne Katalogbild.

## Entwicklung

```bash
npm install
npm run dev        # lokal starten
npm test           # Tests (Vitest)
npm run validate   # Rezeptdaten prüfen
npm run build      # validieren, Typen prüfen, bauen → dist/
```

Rezepte liegen in `src/daten/rezepte-*.ts`, Zutaten in `src/daten/zutaten.ts`.

Synchronisierung: `src/daten/haushalt.ts` (Status, lädt den Rest nach), `src/daten/sync.ts`
(Supabase, Realtime, Warteschlange), `src/daten/mischen.ts` (reine Mischlogik, getestet),
`src/daten/swipes.ts` (Swipes und gemeinsame Rezepte). Für die lokale Entwicklung mit Sync
`.env.example` nach `.env.local` kopieren.

## Veröffentlichen (GitHub Pages)

1. Repo `schnre/swipe-chuchi` anlegen und diesen Ordner pushen (Branch `main`).
2. Unter *Settings → Pages* als Quelle **GitHub Actions** wählen.
3. Jeder Push auf `main` läuft durch *Validate* und wird danach von *Deploy* veröffentlicht:
   `https://schnre.github.io/swipe-chuchi/`
