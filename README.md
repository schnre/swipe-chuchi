# Chuchi

Rezept-Web-App für Schweizer Hausmannskost, Thai- und italienische Küche. Aufgebaut wie
[Schnittpunkt](https://github.com/schnre/schnittpunkt): Vite + TypeScript ohne UI-Framework,
GitHub Pages, installierbare PWA, Daten im localStorage. Design nach den Apple Human Interface Guidelines
(Systemschrift, grosse Titel, Glas-Leisten, gruppierte Listen, Hell-/Dunkelmodus, iPad-Seitenleiste).

## Funktionen

- **Rezepte:** 80 eigene Rezepte (50 Schweiz, 15 Thai, 15 Italien), Suche nach Gericht oder Zutat,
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

## Bilder und Rezepte

- Die Rezepte sind eigene Texte im klassischen Stil; Betty-Bossi- und Tiptopf-Rezepte sind urheberrechtlich
  geschützt und deshalb nicht enthalten. Pro Rezept gibt es einen Link zur Suche bei bettybossi.ch.
- Fotos werden zur Laufzeit aus der deutschsprachigen Wikipedia geladen (nur freie Lizenzen, Feld `wiki`
  im Rezept). Urheber und Lizenz stehen unter dem Bild. Ohne Bild oder offline erscheint eine Illustration.
  Eigene Fotos werden in IndexedDB gespeichert.

## Entwicklung

```bash
npm install
npm run dev        # lokal starten
npm test           # Tests (Vitest)
npm run validate   # Rezeptdaten prüfen
npm run build      # validieren, Typen prüfen, bauen → dist/
```

Rezepte liegen in `src/daten/rezepte-*.ts`, Zutaten in `src/daten/zutaten.ts`.

## Veröffentlichen (GitHub Pages)

1. Repo `schnre/chuchi` anlegen und diesen Ordner pushen (Branch `main`).
2. Unter *Settings → Pages* als Quelle **GitHub Actions** wählen.
3. Jeder Push auf `main` läuft durch *Validate* und wird danach von *Deploy* veröffentlicht:
   `https://schnre.github.io/chuchi/`
