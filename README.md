# 🎯 Zahlen-Ratespiel

Ein browserbasiertes Zahlen-Ratespiel auf Deutsch, mit modernem, responsivem Design.
Das Spiel läuft komplett lokal im Browser. Du brauchst keinen Server, keine Datenbank und keine Installation.

## Spielregeln

- Das Spiel denkt sich eine zufällige Zahl zwischen **1 und 100** aus.
- Gib deinen Tipp ein und bestätige mit **Enter** oder dem Button **„Raten“**.
- Nach jedem Tipp siehst du, ob die Zahl **zu klein**, **zu groß** oder **richtig** ist.
- Alle Tipps der aktuellen Runde stehen in der Historie, und der noch mögliche Zahlenbereich wird live eingegrenzt.
- Ungültige Eingaben (leer, Buchstaben, Zahlen außerhalb von 1–100) und doppelte Tipps werden mit einem Hinweis abgefangen und **nicht** als Versuch gezählt.
- Mit **„Neustart / Abbrechen“** startest du jederzeit eine neue Runde mit einer neuen Zahl.

## Bestenliste

- Nach dem Erraten kannst du deinen Namen eintragen.
- Angezeigt werden die **Top 10** mit den wenigsten Versuchen.
- **Gleichstand:** Bei gleicher Anzahl an Versuchen gewinnt die **schnellere Zeit** (die Zeitmessung beginnt mit dem ersten Tipp). Ist auch die Zeit gleich, steht der **neuere** Eintrag vorne.
- Die Bestenliste wird im `localStorage` deines Browsers gespeichert und bleibt auch nach dem Schließen erhalten. Über **„Zurücksetzen“** kannst du sie löschen.

> Hinweis: `localStorage` gilt pro Browser und pro Herkunft (Origin). Wenn du das Spiel in einem anderen Browser oder über eine andere Adresse öffnest, siehst du dort eine eigene Bestenliste.

## Lokal starten

### Variante 1: Datei direkt öffnen

1. Repository klonen oder als ZIP herunterladen:
   ```bash
   git clone https://github.com/reneaholzer123/Zahlenratespiel.git
   cd Zahlenratespiel
   ```
2. `index.html` per Doppelklick im Browser öffnen. Fertig!

### Variante 2: Mit einem kleinen lokalen Webserver (optional)

Manche Browser schränken `localStorage` für Dateien ein, die über `file://` geöffnet werden. Falls die Bestenliste nicht gespeichert wird, starte einen einfachen lokalen Server:

```bash
# mit Python 3
python3 -m http.server 8000

# oder mit Node.js
npx serve .
```

Danach im Browser `http://localhost:8000` öffnen (bei `npx serve` die angezeigte Adresse).

### Variante 3: GitHub Pages

Unter **Settings → Pages** als Quelle den Branch mit diesen Dateien und den Ordner `/ (root)` auswählen. Das Spiel ist dann online unter `https://<benutzername>.github.io/Zahlenratespiel/` erreichbar.

## Projektstruktur

```
├── index.html   # Aufbau der Seite
├── style.css    # Design, Layout und Animationen
├── script.js    # Spiellogik, Validierung und Bestenliste
└── README.md    # Diese Datei
```

## Technik

- Reines HTML, CSS und JavaScript, ohne Frameworks oder Abhängigkeiten
- Responsives Card-Layout mit CSS Grid
- CSS-Animationen für Feedback, Fehleingaben und Gewinn (inkl. Konfetti)
- Berücksichtigt `prefers-reduced-motion` für Nutzer, die weniger Animationen wünschen
- Barrierearm: Live-Regionen für Feedback, Tastaturbedienung, sichtbare Fokuszustände
