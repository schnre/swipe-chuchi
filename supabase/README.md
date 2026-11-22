# Haushalt-Synchronisierung einrichten (Supabase)

Mit dieser Einrichtung können zwei Personen – jede mit eigenem Login – einen gemeinsamen
**Haushalt** bilden. Vorrat, Grundvorrat, Wochenplan, Einkaufsliste, eigene Rezepte, Notizen und
eigene Fotos erscheinen dann live auf beiden Handys. Favoriten, «zuletzt angesehen», Portionen und
Darstellung bleiben persönlich, werden aber über alle eigenen Geräte synchronisiert.

Ohne diese Einrichtung funktioniert Chuchi wie bisher, nur auf dem Gerät.

Zeitaufwand: etwa 20 Minuten. Kosten: der Gratis-Plan von Supabase reicht.

---

## 1. Projekt erstellen

1. Auf <https://supabase.com> ein Konto eröffnen und **New project** wählen.
2. Name z. B. `chuchi`, ein sicheres Datenbank-Passwort setzen (wird später nicht gebraucht,
   aber gut aufbewahren) und eine Region in der Nähe wählen (z. B. *Central EU (Zurich)* oder
   *Frankfurt*).
3. Warten, bis das Projekt bereit ist (1–2 Minuten).

## 2. Datenbank anlegen

1. Links **SQL Editor** öffnen → **New query**.
2. Den ganzen Inhalt der Datei [`schema.sql`](schema.sql) hineinkopieren.
3. **Run** klicken. Es sollte «Success. No rows returned» erscheinen.

Das Skript legt die Tabellen, die Zugriffsregeln (Row Level Security), die Funktionen zum
Gründen/Beitreten, den privaten Speicher-Bucket `fotos` für eigene Fotos und die Realtime-Freigabe an.
Man kann es gefahrlos nochmals ausführen (z. B. nach einem Update von Chuchi).

## 3. Anmeldung mit E-Mail-Code einrichten

Chuchi meldet mit einem **6-stelligen Code** an, nicht mit einem Link – Links öffnen sich auf dem
iPhone im Safari statt in der installierten App.

1. **Authentication → Sign In / Providers → Email**: muss aktiviert sein (Standard).
   *Email OTP Length* auf **6** lassen, *Email OTP Expiration* z. B. 3600 Sekunden.
2. **Authentication → Emails → Templates**: In den Vorlagen **Magic Link** *und*
   **Confirm signup** den Text so ändern, dass der Code drinsteht. Beispiel für beide:

   Betreff: `Dein Chuchi-Code`

   ```html
   <h2>Dein Code für Chuchi</h2>
   <p>Gib diesen Code in der App ein:</p>
   <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
   <p>Der Code ist eine Stunde gültig. Wenn du dich nicht angemeldet hast, kannst du diese E-Mail ignorieren.</p>
   ```

   Wichtig ist nur `{{ .Token }}`. Den Link (`{{ .ConfirmationURL }}`) bitte entfernen.
3. **E-Mail-Versand:** Der eingebaute Versand von Supabase schickt nur an Adressen von
   Mitgliedern des Supabase-Teams und nur wenige E-Mails pro Stunde. Zwei Möglichkeiten:
   - Einfach: Die zweite Person unter **Organization → Team** einladen (dann bekommt sie Codes).
   - Besser: Unter **Project Settings → Authentication → SMTP Settings** einen eigenen
     E-Mail-Dienst eintragen (z. B. Resend, Brevo oder das SMTP des eigenen Mail-Anbieters).

## 4. Adressen eintragen

**Authentication → URL Configuration**:

- **Site URL:** `https://schnre.github.io/swipe-chuchi/`
- **Redirect URLs:** zusätzlich `http://localhost:5173` (für die Entwicklung)

## 5. Schlüssel kopieren

**Project Settings → API** (bzw. *Data API* und *API Keys*):

- **Project URL**, z. B. `https://abcd1234.supabase.co`
- **anon public** Key (ein langer Text, beginnt mit `eyJ…`; alternativ der neue
  *publishable key* `sb_publishable_…`)

Dieser Schlüssel ist öffentlich und darf in der App stehen – die Daten schützt die Row Level
Security. Den **service_role**-Schlüssel dagegen nie weitergeben oder eintragen.

### Für die Entwicklung am eigenen Computer

Im Projektordner die Datei `.env.example` nach `.env.local` kopieren und ausfüllen:

```
VITE_SUPABASE_URL=https://abcd1234.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

`.env.local` wird nicht ins Git übernommen. Danach `npm run dev` neu starten.

### Für die veröffentlichte App (GitHub Pages)

1. Auf GitHub im Repo **Settings → Secrets and variables → Actions → Variables** öffnen.
2. **New repository variable**:
   - Name `VITE_SUPABASE_URL`, Wert: die Project URL
   - Name `VITE_SUPABASE_ANON_KEY`, Wert: der anon-Key
3. Unter **Actions → Deploy → Run workflow** neu veröffentlichen (oder einfach etwas pushen).

Fehlen die Variablen, wird die App ohne Synchronisierung gebaut – es gibt keinen Fehler.

## 6. Ausprobieren

1. Chuchi öffnen → **Meine → Haushalt → Anmelden**, E-Mail eingeben, Code aus der E-Mail eintippen.
2. Anzeigenamen festlegen und **Haushalt gründen**. Der Einladungscode (6 Zeichen) erscheint.
3. Auf dem zweiten Handy mit der *eigenen* E-Mail-Adresse anmelden → **Haushalt beitreten** →
   Code eingeben. Die Daten beider Geräte werden zusammengeführt, es wird nichts gelöscht.
4. Etwas auf die Einkaufsliste setzen – es erscheint nach etwa einer Sekunde auf dem anderen Handy.

## Gut zu wissen

- **Offline:** Alles funktioniert weiter. Änderungen werden gesammelt und beim nächsten Kontakt
  übertragen. Der Status steht unter *Meine → Haushalt*.
- **Gleichzeitige Änderungen:** Jeder Artikel, jeder Tag im Wochenplan, jede Notiz und jedes Rezept
  wird einzeln abgeglichen. Haken zwei Personen gleichzeitig verschiedene Artikel ab, bleibt beides.
  Nur wenn beide *denselben* Eintrag ändern, gilt die spätere Änderung.
- **Haushalt verlassen:** Die eigenen Daten bleiben auf dem Gerät. Bleibt jemand im Haushalt,
  bleiben die geteilten Daten für diese Person erhalten. Geht das **letzte Mitglied**, wird der
  Haushalt auf dem Server endgültig gelöscht – mit allen geteilten Daten, Swipes und Fotos –, und der
  Einladungscode ist ungültig. (Sollte das Löschen eines Fotos scheitern, ist es trotzdem für
  niemanden mehr lesbar; es kann unter **Storage → fotos** von Hand entfernt werden.)
- **Sicherheit:** Jede Person sieht nur die Daten ihres Haushalts. Codes lassen sich nicht
  durchprobieren: nach 10 falschen Codes pro Stunde ist Schluss. Ein Haushalt hat höchstens 6 Mitglieder.
- **Daten anschauen:** Im Dashboard unter **Table Editor** (Tabellen `geteilte_eintraege`,
  `persoenliche_eintraege`, `swipes`) und **Storage → fotos**.
