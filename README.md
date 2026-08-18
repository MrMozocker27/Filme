# Meine Film-Bibliothek – Installationsanleitung (ohne Mac)

Diese App ist eine **Progressive Web App (PWA)**. Sie läuft komplett offline,
speichert alle Daten (inkl. Filmcover) nur lokal in deinem iPhone-Browser und
lässt sich wie eine echte App über "Zum Home-Bildschirm" installieren –
mit eigenem Icon, Vollbildmodus, ohne Safari-Adressleiste.

Du brauchst dafür **keinen Mac** – nur einen kostenlosen GitHub-Account.

---

## Schritt 1: Kostenlosen GitHub-Account erstellen

Falls du noch keinen hast: Gehe auf **github.com**, klicke auf "Sign up" und
erstelle einen kostenlosen Account (per Handy, Tablet oder PC möglich).

## Schritt 2: Neues Repository erstellen

1. Klicke oben rechts auf **"+"** → **"New repository"**
2. Repository-Name: z.B. `filmbibliothek`
3. Stelle sicher, dass **"Public"** ausgewählt ist (nötig für kostenloses GitHub Pages)
4. Klicke auf **"Create repository"**

## Schritt 3: Dateien hochladen

1. Öffne dein neues Repository, klicke auf **"Add file" → "Upload files"**
2. Ziehe **alle Dateien und Ordner** aus dem `MovieLibraryWeb`-Ordner, den ich
   dir bereitgestellt habe, in das Upload-Fenster (also `index.html`,
   `manifest.json`, `service-worker.js`, den `css`-Ordner, den `js`-Ordner
   und den `icons`-Ordner – die komplette Struktur muss erhalten bleiben)
3. Scrolle runter, klicke auf **"Commit changes"**

> Tipp: Das geht auch bequem am PC/Laptop eines Freundes, in einem Internetcafé
> oder sogar über die GitHub-App auf dem Handy – du brauchst dafür keinen Mac
> und keine spezielle Software.

## Schritt 4: GitHub Pages aktivieren

1. Gehe im Repository auf **"Settings"** (oben im Menü)
2. Im linken Menü auf **"Pages"**
3. Unter "Build and deployment" → "Branch": wähle **"main"** und Ordner **"/ (root)"**
4. Klicke **"Save"**
5. Warte ca. 1–2 Minuten. GitHub zeigt dir dann oben eine URL an, etwa:
   `https://DEINNAME.github.io/filmbibliothek/`

## Schritt 5: App auf dem iPhone installieren

1. Öffne die URL aus Schritt 4 in **Safari** auf deinem iPhone (wichtig: es
   muss Safari sein, nicht Chrome – nur Safari kann Web-Apps auf iOS installieren)
2. Tippe auf das **Teilen-Symbol** (Quadrat mit Pfeil nach oben) unten in der Leiste
3. Scrolle in der Liste nach unten und tippe auf **"Zum Home-Bildschirm"**
4. Vergib einen Namen (z.B. "Filme") und tippe auf **"Hinzufügen"**

Fertig! Auf deinem Home-Bildschirm erscheint jetzt ein eigenes App-Icon.
Öffnest du es, läuft die App im Vollbildmodus wie eine echte native App –
ganz ohne Safari-Leiste.

## Offline-Nutzung

Beim ersten Öffnen lädt die App einmal alle Dateien und speichert sie über
einen sogenannten Service Worker lokal auf deinem iPhone. Danach funktioniert
die App auch **komplett ohne Internetverbindung** – Flugmodus inklusive.

## Wichtig: Regelmäßig Backups erstellen

Alle deine Filme, Bewertungen, Notizen und Listen werden nur im lokalen
Speicher deines iPhones (im Browser) abgelegt. Das ist sehr zuverlässig,
aber falls du z.B. Safari-Daten komplett löschst oder ein neues iPhone
bekommst, gehen die Daten sonst verloren. Nutze deshalb regelmäßig:

**Einstellungen → Daten exportieren**

Das erstellt eine einzelne Backup-Datei (inkl. aller Cover-Bilder), die du
z.B. per AirDrop, in der Dateien-App oder per E-Mail an dich selbst sichern
kannst. Über **"Daten importieren"** lässt sie sich jederzeit wiederherstellen
– auch nach einem neuen Installieren der App oder auf einem neuen iPhone.

## App später aktualisieren

Wenn du später Änderungen am Code vornehmen möchtest: Lade einfach die
geänderten Dateien im GitHub-Repository erneut hoch ("Add file" → "Upload
files", vorhandene Dateien werden automatisch ersetzt). Öffne die App danach
einmal mit Internetverbindung, damit der Service Worker die neuen Dateien lädt.
